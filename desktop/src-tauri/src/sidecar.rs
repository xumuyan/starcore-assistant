//! Opt-in development transport and isolated empty service check. No user data/voice or shell API.
use serde::Serialize;
use crate::request_check_trace::Boundary;
use crate::request_protocol::{Request, Reply, identity};
use std::{io::{BufRead, BufReader, Read, Write}, path::PathBuf, sync::{mpsc, Mutex, Arc, atomic::{AtomicBool, Ordering}}, thread, time::{Duration, Instant}};
use tauri::{Manager, WebviewWindow};
#[cfg(target_os = "macos")]
use crate::sidecar_process::Child;
#[cfg(target_os = "macos")]
use std::os::unix::net::UnixStream as ChildStdin;
#[cfg(not(target_os = "macos"))]
use std::process::{Child, ChildStdin, Command, Stdio};
const SCRIPT: &str = include_str!(concat!(env!("OUT_DIR"), "/service-sidecar.cjs"));
const DEADLINE: Duration = Duration::from_secs(3);

struct Session {
    child: Child,
    input: Option<ChildStdin>,
    replies: mpsc::Receiver<String>,
    reader: Option<thread::JoinHandle<()>>,
    seq: u64,
    _lease: Option<crate::isolation::Lease>,
    stopped: Option<StopOutcome>,
    business: Arc<AtomicBool>,
    session_id: Option<String>,
    request_seq: u64,
}
impl Session {
    #[cfg(test)]
    fn launch(node: PathBuf, script: &str) -> Result<Self, String> {
        Self::launch_with_lease(node, script, None)
    }
    fn launch_with_lease(node: PathBuf, script: &str, lease: Option<crate::isolation::Lease>) -> Result<Self, String> {
        if !node.is_absolute() || !node.is_file() { return Err("absolute Node runtime required".into()); }
        #[cfg(target_os = "macos")]
        let mut child = crate::sidecar_process::spawn(&node, script, lease.as_ref()).map_err(|_| "sidecar spawn failed")?;
        #[cfg(not(target_os = "macos"))]
        let mut child = {
            // No production path reaches this until platform isolation exists.
            let mut command = Command::new(node);
            command.args(["--eval", script]).env_clear()
                .stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::null());
            if let Some(lease) = &lease { lease.attach(&mut command); }
            command.spawn().map_err(|_| "sidecar spawn failed")?
        };
        let input = child.stdin.take();
        let output = child.stdout.take().ok_or("sidecar stdout unavailable")?;
        let (tx, replies) = mpsc::sync_channel(2);
        let business = Arc::new(AtomicBool::new(false));
        let reader_business = business.clone();
        let reader = thread::spawn(move || {
            let mut reader = BufReader::new(output);
            loop {
                let mut first = [0];
                if reader.read_exact(&mut first).is_err() { break; }
                // Select after input arrives, not before the blocking read.
                let limit = if reader_business.load(Ordering::SeqCst) { 65_536 } else { 128 };
                let mut line = vec![first[0]];
                if first[0] != b'\n' {
                    if reader.by_ref().take(limit as u64).read_until(b'\n', &mut line).is_err() { break; }
                }
                if line.len() > limit || line.last() != Some(&b'\n') { break; }
                let Ok(line) = String::from_utf8(line) else { break; };
                if tx.try_send(line).is_err() { break; }
            }
        });
        let mut session = Self { child, input, replies, reader: Some(reader), seq: 0, _lease: lease, stopped: None, business, session_id: None, request_seq: 0 };
        session.expect("MOSS_SIDECAR/1 READY\n")?;
        Ok(session)
    }
    fn expect(&mut self, expected: &str) -> Result<(), String> {
        let reply = self.replies.recv_timeout(DEADLINE).map_err(|_| "sidecar response unavailable")?;
        if reply != expected { return Err("sidecar protocol mismatch".into()); }
        Ok(())
    }
    fn ping(&mut self) -> Result<(), String> {
        self.seq = self.seq.checked_add(1).filter(|n| *n <= 9_007_199_254_740_991).ok_or("sequence exhausted")?;
        writeln!(self.input.as_mut().ok_or("sidecar closed")?, "PING {}", self.seq).map_err(|_| "sidecar write failed")?;
        self.expect(&format!("PONG {}\n", self.seq))
    }
    fn service_check(&mut self) -> Result<(), String> {
        self.seq = self.seq.checked_add(1).filter(|n| *n <= 9_007_199_254_740_991).ok_or("sequence exhausted")?;
        writeln!(self.input.as_mut().ok_or("sidecar closed")?, "SERVICE_CHECK {}", self.seq).map_err(|_| "sidecar write failed")?;
        self.expect(&format!("SERVICE_OK {} CLOSED EMPTY OFF\n", self.seq))
    }
    fn open_requests(&mut self) -> Result<String, String> {
        if self.session_id.is_some() { return Err("session already open".into()); }
        self.seq = self.seq.checked_add(1).filter(|n| *n <= 9_007_199_254_740_991).ok_or("sequence exhausted")?;
        writeln!(self.input.as_mut().ok_or("sidecar closed")?, "SESSION_OPEN {}", self.seq).map_err(|_| "sidecar write failed")?;
        let line = self.replies.recv_timeout(DEADLINE).map_err(|_| "session response unavailable")?;
        let prefix = format!("SESSION_READY {} ", self.seq);
        let id = line.strip_prefix(&prefix).and_then(|v| v.strip_suffix('\n')).ok_or("session protocol mismatch")?;
        if !identity(id) { return Err("invalid session identity".into()); }
        self.session_id = Some(id.to_owned()); self.business.store(true, Ordering::SeqCst);
        Ok(id.to_owned())
    }
    #[cfg(test)]
    fn request(&mut self, command: Request) -> Result<Reply, String> { self.request_traced(command, &|_| {}) }
    fn request_traced(&mut self, command: Request, trace: &impl Fn(Boundary)) -> Result<Reply, String> {
        let id = self.session_id.as_ref().ok_or("session not open")?;
        self.request_seq = self.request_seq.checked_add(1).filter(|n| *n <= 9_007_199_254_740_991).ok_or("sequence exhausted")?;
        let mut value = serde_json::to_value(command).map_err(|_| "invalid request")?;
        value["session"] = id.clone().into(); value["sequence"] = self.request_seq.into();
        let line = serde_json::to_string(&value).map_err(|_| "invalid request")?;
        if line.len() + 1 > 65_536 { return Err("request too large".into()); }
        writeln!(self.input.as_mut().ok_or("sidecar closed")?, "{}", line).map_err(|_| "sidecar write failed")?;
        trace(Boundary::Written);
        let line = self.replies.recv_timeout(DEADLINE).map_err(|_| "request response unavailable")?;
        trace(Boundary::Received);
        let reply: Reply = serde_json::from_str(&line).map_err(|_| "invalid response")?;
        if !reply.valid(id, self.request_seq) { return Err("invalid response identity or payload".into()); }
        trace(Boundary::Validated);
        Ok(reply)
    }
    fn stop(&mut self) -> Result<StopOutcome, String> {
        if let Some(outcome) = self.stopped { return Ok(outcome); }
        let already_exited = self.child.try_wait().map_err(|_| "sidecar status unavailable")?.is_some();
        let mut forced = false;
        self.input.take(); // EOF is graceful shutdown; wait for actual process exit.
        let until = Instant::now() + Duration::from_millis(500);
        let status = loop {
            match self.child.try_wait() {
                Ok(Some(status)) => break Ok(status),
                Ok(None) if Instant::now() < until => thread::sleep(Duration::from_millis(10)),
                _ => { forced = true; let _ = self.child.kill(); break self.child.wait(); }
            }
        };
        // The fixed bootstrap creates no descendants holding stdout open.
        if let Some(reader) = self.reader.take() { let _ = reader.join(); }
        let status = status.map_err(|_| "sidecar reap failed")?;
        let outcome = if forced { StopOutcome::Forced } else if already_exited || !status.success() { StopOutcome::Exited } else { StopOutcome::Graceful };
        self.stopped = Some(outcome);
        Ok(outcome)
    }
}
impl Drop for Session { fn drop(&mut self) { let _ = self.stop(); } }

#[derive(Clone, Copy, Debug, PartialEq, Serialize)]
#[serde(rename_all = "kebab-case")]
pub enum StopOutcome { Graceful, Forced, Exited, NotRunning }

#[derive(Default)]
pub struct Bridge(Mutex<Option<Session>>, AtomicBool);
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status { pub phase: &'static str, pub(crate) production_services: bool, pub stop_outcome: Option<StopOutcome> }
impl Bridge {
    pub fn shutdown(&self) -> Result<Status, String> { self.1.store(true, Ordering::SeqCst); self.stop() }
    pub fn stop(&self) -> Result<Status, String> {
        let mut guard = self.0.lock().map_err(|_| "sidecar state unavailable")?;
        let outcome = if let Some(session) = guard.as_mut() { session.stop()? } else { StopOutcome::NotRunning };
        guard.take();
        Ok(Status { phase: "stopped", production_services: false, stop_outcome: Some(outcome) })
    }
    fn start(&self, node: PathBuf, base: PathBuf) -> Result<Status, String> {
        let mut guard = self.0.lock().map_err(|_| "sidecar state unavailable")?;
        if self.1.load(Ordering::SeqCst) { return Err("sidecar retiring".into()); }
        if guard.is_some() { return Err("sidecar already running; stop before restart".into()); }
        let lease = crate::isolation::Lease::acquire(&base)?;
        let mut session = Session::launch_with_lease(node, SCRIPT, Some(lease))?;
        session.ping()?;
        *guard = Some(session);
        Ok(Status { phase: "ready", production_services: false, stop_outcome: None })
    }
    fn service_check(&self) -> Result<Status, String> {
        let mut guard = self.0.lock().map_err(|_| "sidecar state unavailable")?;
        let result = guard.as_mut().ok_or("sidecar disabled")?.service_check();
        if result.is_err() { guard.take(); }
        result.map(|_| Status { phase: "service-checked", production_services: false, stop_outcome: None })
    }
    fn open_requests(&self) -> Result<String, String> {
        let mut guard = self.0.lock().map_err(|_| "sidecar state unavailable")?;
        let result = guard.as_mut().ok_or("sidecar disabled")?.open_requests();
        if result.is_err() { guard.take(); } result
    }
    #[cfg(test)]
    fn request(&self, identity: &str, command: Request) -> Result<Reply, String> { self.request_traced(identity, command, &|_| {}) }
    fn request_traced(&self, identity: &str, command: Request, trace: &impl Fn(Boundary)) -> Result<Reply, String> {
        let mut guard = self.0.lock().map_err(|_| "sidecar state unavailable")?;
        trace(Boundary::Locked);
        let session = guard.as_mut().ok_or("sidecar disabled")?;
        // Stale UI must not kill or send commands to a new session.
        if session.session_id.as_deref() != Some(identity) || !command.valid() { return Err("invalid request identity or payload".into()); }
        let result = session.request_traced(command, trace);
        if result.is_err() { trace(Boundary::Retiring); guard.take(); trace(Boundary::Retired); } result
    }
    #[cfg(target_os="macos")]
    pub fn upload_native(&self,identity:&str,audio:crate::voice_stream::Audio,dictation:bool)->Result<Reply,String>{
        // Hold one session lock across begin/chunks/commit. Renderer cannot insert
        // a cancel/poll/configuration into the middle of this bounded upload.
        let mut guard=self.0.lock().map_err(|_|"sidecar state unavailable")?;
        let session=guard.as_mut().ok_or("sidecar disabled")?;
        if session.session_id.as_deref()!=Some(identity){return Err("invalid upload session".into())}
        let result=crate::voice_upload::upload(audio,dictation,|command|session.request_traced(command,&|_|{}));
        if result.is_err(){guard.take();} // actual Session Drop settles child before releasing
        result
    }
    fn ping(&self) -> Result<Status, String> {
        let mut guard = self.0.lock().map_err(|_| "sidecar state unavailable")?;
        let result = guard.as_mut().ok_or("sidecar disabled")?.ping();
        if result.is_err() { guard.take(); }
        result.map(|_| Status { phase: "ready", production_services: false, stop_outcome: None })
    }
}
fn observed(caller: &WebviewWindow, command: &str, result: Result<Status, String>) -> Result<Status, String> {
    caller.state::<crate::sidecar_check::Check>().record(command, result.as_ref().ok());
    result
}
fn authorize(label: &str) -> Result<(), String> {
    if label != "settings" { return Err("settings window required".into()); }
    Ok(())
}
#[tauri::command]
pub async fn sidecar_start(caller: WebviewWindow) -> Result<Status, String> {
    authorize(caller.label())?;
    // Development-only explicit runtime, never renderer-supplied. Distribution
    // remains blocked until a signed bundled runtime is selected and verified.
    if !cfg!(debug_assertions) { return Err("bundled runtime not available".into()); }
    // MOSS_T1_NODE external development mode or explicit package-relative mode.
    // Resolve/hash on the blocking worker, never the WebView thread.
    let base = if let Some(base) = &caller.state::<crate::sidecar_check::Check>().base {
        base.clone()
    } else { caller.path().data_dir().map_err(|_| "OS app-data parent unavailable")? };
    tauri::async_runtime::spawn_blocking(move || observed(&caller, "start", crate::runtime::development_runtime().and_then(|node| caller.state::<Bridge>().start(node, base))))
        .await.map_err(|_| "sidecar worker failed")?
}
#[tauri::command]
pub async fn sidecar_service_check(caller: WebviewWindow) -> Result<Status, String> {
    authorize(caller.label())?;
    tauri::async_runtime::spawn_blocking(move || observed(&caller, "service", caller.state::<Bridge>().service_check()))
        .await.map_err(|_| "sidecar worker failed")?
}
#[tauri::command]
pub async fn sidecar_ping(caller: WebviewWindow) -> Result<Status, String> {
    authorize(caller.label())?;
    tauri::async_runtime::spawn_blocking(move || observed(&caller, "ping", caller.state::<Bridge>().ping()))
        .await.map_err(|_| "sidecar worker failed")?
}
#[tauri::command]
pub async fn sidecar_stop(caller: WebviewWindow) -> Result<Status, String> {
    authorize(caller.label())?;
    tauri::async_runtime::spawn_blocking(move || observed(&caller, "stop", caller.state::<Bridge>().stop()))
        .await.map_err(|_| "sidecar worker failed")?
}

#[tauri::command]
pub async fn sidecar_session_open(caller: WebviewWindow) -> Result<String, String> {
    authorize(caller.label())?;
    use crate::request_check_trace::{Kind, Boundary};
    caller.state::<crate::sidecar_check::Check>().trace(Kind::Open, Boundary::Enter, None);
    tauri::async_runtime::spawn_blocking(move || {
        let check = caller.state::<crate::sidecar_check::Check>();
        check.trace(Kind::Open, Boundary::Worker, None);
        let result = caller.state::<Bridge>().open_requests();
        check.trace(Kind::Open, if result.is_ok() { Boundary::Returned } else { Boundary::Failed }, None);
        result
    }).await.map_err(|_| "sidecar worker failed")?
}
fn poll_delay(command: &Request) -> Option<Duration> {
    matches!(command, Request::Poll {}).then_some(Duration::from_millis(50))
}
fn pace_request(command: &Request) { if let Some(delay) = poll_delay(command) { thread::sleep(delay); } }
#[tauri::command]
pub async fn sidecar_request(caller: WebviewWindow, session: String, command: Request) -> Result<Reply, String> {
    authorize(caller.label())?;
    use crate::request_check_trace::{Kind, Boundary};
    let kind = Kind::of(&command);
    caller.state::<crate::sidecar_check::Check>().trace(kind, Boundary::Enter, None);
    tauri::async_runtime::spawn_blocking(move || {
        let check = caller.state::<crate::sidecar_check::Check>();
        check.trace(kind, Boundary::Worker, None);
        // Pace only poll on the native worker, before acquiring the bridge lock.
        // The hidden WebView must not supply timer ticks to advance this stream.
        pace_request(&command);
        check.trace(kind, Boundary::Paced, None);
        let result = caller.state::<Bridge>().request_traced(&session, command, &|boundary| check.trace(kind, boundary, None));
        check.trace(kind, if result.is_ok() { Boundary::Returned } else { Boundary::Failed }, result.as_ref().ok());
        result
    }).await.map_err(|_| "sidecar worker failed")?
}

#[cfg(all(test, target_os = "macos"))]
pub mod tests {
    use super::*;
    use std::process::{Child, Command, Stdio};
    fn node() -> PathBuf { std::env::var_os("MOSS_T1_NODE").expect("explicit test runtime required").into() }
    #[test] fn request_trace_marks_actual_lock_write_receive_validate_and_retirement() {
        use crate::request_check_trace::{Trace, Kind};
        use std::cell::RefCell;
        let area = crate::isolation::tests::Area::new(); let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap(); let id = bridge.open_requests().unwrap();
        let trace = RefCell::new(Trace::default());
        let record = |boundary| trace.borrow_mut().record(Kind::Poll, boundary, None);
        bridge.request_traced(&id, Request::Poll {}, &record).unwrap();
        assert_eq!(trace.borrow().markers(), vec!["T1_REQUEST_BOUNDARY poll locked 0000", "T1_REQUEST_BOUNDARY poll written 0000", "T1_REQUEST_BOUNDARY poll received 0000", "T1_REQUEST_BOUNDARY poll validated 0000"]);
        *trace.borrow_mut() = Trace::default();
        assert!(bridge.request_traced("stale", Request::Poll {}, &record).is_err());
        assert_eq!(trace.borrow().markers(), vec!["T1_REQUEST_BOUNDARY poll locked 0000"]);
        // Kill only this owned child. The queued/EOF reader must fail closed, and
        // retired is recorded only after Session Drop's actual stop/reap/join.
        bridge.0.lock().unwrap().as_mut().unwrap().child.kill().unwrap();
        *trace.borrow_mut() = Trace::default();
        assert!(bridge.request_traced(&id, Request::Poll {}, &record).is_err());
        let markers=trace.borrow().markers();
        assert_eq!(markers.first().unwrap(), "T1_REQUEST_BOUNDARY poll locked 0000");
        assert_eq!(&markers[markers.len()-2..], &["T1_REQUEST_BOUNDARY poll retiring 0000", "T1_REQUEST_BOUNDARY poll retired 0000"]);
        assert!(!markers.iter().any(|line| line.contains("validated")));
        assert!(bridge.0.lock().unwrap().is_none());
        crate::isolation::tests::contender(&area.0, true);
    }
    #[test] fn native_poll_pacing_only_applies_to_poll_and_never_changes_protocol_deadline() {
        assert_eq!(poll_delay(&Request::Poll {}), Some(Duration::from_millis(50)));
        for command in [Request::Text { text: "synthetic".into() }, Request::History { before: 1, query: None }, Request::Ack { request: 1, revision: 1 }, Request::Cancel { request: 1 }, Request::Configure { enabled: false, key: "".into(), model: "synthetic".into() }] {
            assert_eq!(poll_delay(&command), None);
        }
        assert_eq!(DEADLINE, Duration::from_secs(3));
        let begin = Instant::now(); pace_request(&Request::Poll {});
        assert!(begin.elapsed() >= Duration::from_millis(50));
    }
    #[test] fn real_request_frames_ack_restart_and_stale_identity_isolation() {
        let area = crate::isolation::tests::Area::new(); let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap();
        let id = bridge.open_requests().unwrap();
        assert!(bridge.request("stale", Request::Poll {}).is_err());
        assert!(bridge.request(&id, Request::Text { text: " ".into() }).is_err());
        let reply = bridge.request(&id, Request::Text { text: "synthetic native request".into() }).unwrap();
        assert_eq!(reply.active_request, Some(1));
        let mut messages = 0; let mut done = false;
        for _ in 0..32 {
            let reply = bridge.request(&id, Request::Poll {}).unwrap();
            if let Some(event) = reply.event {
                if event.kind == "message" { messages += 1; }
                let repeated = bridge.request(&id, Request::Poll {}).unwrap().event.unwrap();
                assert_eq!(repeated.revision, event.revision);
                bridge.request(&id, Request::Ack { request: event.request, revision: event.revision }).unwrap();
            } else if reply.completion.is_some() { done = true; break; }
        }
        assert!(done); assert_eq!(messages, 2);
        assert_eq!(bridge.stop().unwrap().stop_outcome, Some(StopOutcome::Graceful));
        bridge.start(node(), area.0.clone()).unwrap(); let next = bridge.open_requests().unwrap(); assert_ne!(id, next);
        assert!(bridge.request(&id, Request::Cancel { request: 1 }).is_err());
        bridge.request(&next, Request::Poll {}).unwrap();
        assert_eq!(bridge.stop().unwrap().stop_outcome, Some(StopOutcome::Graceful));
        crate::isolation::tests::contender(&area.0, true);
    }
    #[test] fn typed_dictation_reaches_real_child_but_remains_default_off() {
        let area = crate::isolation::tests::Area::new(); let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap(); let id = bridge.open_requests().unwrap();
        assert!(bridge.request(&id, Request::Dictationprepare { id: "bad".into() }).is_err());
        let reply=bridge.request(&id, Request::Dictationprepare { id: "11111111-1111-4111-8111-111111111111".into() }).unwrap();
        assert_eq!(reply.active_request,Some(1));
        let deadline=Instant::now()+Duration::from_secs(3);
        loop {
            let reply=bridge.request(&id,Request::Poll {}).unwrap();assert!(reply.event.is_none());
            if let Some(c)=reply.completion {assert!(matches!(c.outcome,crate::request_protocol::Outcome::Failed));break;}
            assert!(Instant::now()<deadline);thread::sleep(Duration::from_millis(5));
        }
        assert_eq!(bridge.stop().unwrap().stop_outcome,Some(StopOutcome::Graceful));
        crate::isolation::tests::contender(&area.0,true);
    }
    #[test] fn typed_audio_configuration_reaches_child_but_default_factory_stays_unavailable() {
        let area = crate::isolation::tests::Area::new(); let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap(); let id = bridge.open_requests().unwrap();
        // Native validation refuses before writing or consuming request identity.
        assert!(bridge.request(&id, Request::Audiobegin { bytes: 3 }).is_err());
        assert!(bridge.request(&id, Request::Audiochunk { request: 1, offset: 0, data: "invalid".into() }).is_err());
        let reply = bridge.request(&id, Request::Configureaudio { enabled: true, model_path: "/synthetic/never-read.gguf".into() }).unwrap();
        assert_eq!(reply.active_request, Some(1));
        let deadline = Instant::now() + Duration::from_secs(3);
        loop {
            let reply = bridge.request(&id, Request::Poll {}).unwrap();
            assert!(!serde_json::to_string(&reply).unwrap().contains("never-read"));
            assert!(reply.event.is_none());
            if let Some(completion) = reply.completion { assert!(matches!(completion.outcome, crate::request_protocol::Outcome::Failed)); break; }
            assert!(Instant::now() < deadline); thread::sleep(Duration::from_millis(5));
        }
        assert_eq!(bridge.stop().unwrap().stop_outcome, Some(StopOutcome::Graceful));
        crate::isolation::tests::contender(&area.0, true);
    }
    #[test] fn typed_configuration_is_session_bound_and_never_echoes_credentials() {
        let area = crate::isolation::tests::Area::new(); let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap(); let id = bridge.open_requests().unwrap();
        let reply = bridge.request(&id, Request::Configure { enabled: true, key: "synthetic-key-only".into(), model: "synthetic".into() }).unwrap();
        assert_eq!(reply.active_request, Some(1));
        let mut enabled = false;
        for _ in 0..32 {
            let reply = bridge.request(&id, Request::Poll {}).unwrap();
            assert!(!serde_json::to_string(&reply).unwrap().contains("synthetic-key-only"));
            if let Some(event) = reply.event {
                if event.name.as_deref() == Some("network-enabled") { enabled = true; }
                bridge.request(&id, Request::Ack { request: event.request, revision: event.revision }).unwrap();
            } else if reply.completion.is_some() { break; }
        }
        assert!(enabled);
        bridge.request(&id, Request::Configure { enabled: false, key: String::new(), model: "synthetic".into() }).unwrap();
        assert_eq!(bridge.stop().unwrap().stop_outcome, Some(StopOutcome::Graceful));
    }
    #[test] fn history_request_reads_actual_service_and_requires_exact_ack() {
        let area = crate::isolation::tests::Area::new(); let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap(); let id = bridge.open_requests().unwrap();
        for request in [Request::Text { text: "synthetic native history".into() }, Request::History { before: 9_007_199_254_740_991, query: None }] {
            let history = matches!(request, Request::History { .. });
            bridge.request(&id, request).unwrap(); let mut seen = false;
            for _ in 0..32 {
                let reply = bridge.request(&id, Request::Poll {}).unwrap();
                if let Some(event) = reply.event {
                    if history {
                        assert_eq!(event.kind, "history");
                        let rows = event.messages.as_ref().unwrap();
                        assert_eq!(rows.len(), 1); assert_eq!(rows[0].content, "synthetic native history");
                        seen = true;
                    }
                    bridge.request(&id, Request::Ack { request: event.request, revision: event.revision }).unwrap();
                } else if reply.completion.is_some() { break; }
            }
            if history { assert!(seen); }
        }
        assert_eq!(bridge.stop().unwrap().stop_outcome, Some(StopOutcome::Graceful));
    }
    #[test] fn request_payload_reader_stays_bounded_and_checks_reply_identity() {
        for reply in ["x".repeat(65_537), "{}".into()] {
            let script = format!("process.stdout.write('MOSS_SIDECAR/1 READY\\n');let n=0;process.stdin.on('data',()=>{{if(n++===0)process.stdout.write('SESSION_READY 1 00000000-0000-4000-8000-000000000000\\n');else process.stdout.write({});}});", serde_json::to_string(&(reply + "\n")).unwrap());
            let mut session = Session::launch(node(), &script).unwrap(); session.open_requests().unwrap();
            assert!(session.request(Request::Poll {}).is_err()); session.stop().unwrap();
        }
    }
    #[test] fn child_keeps_lock_after_parent_handle_loss_until_actual_exit() {
        let area = crate::isolation::tests::Area::new();
        let lease = crate::isolation::Lease::acquire(&area.0).unwrap();
        let root = lease.root.clone();
        let script = "const fs=require('node:fs');if(!fs.fstatSync(3).isFile() || process.cwd()!==process.env.HOME || process.env.TMPDIR!==process.env.HOME)process.exit(2);".to_owned() + SCRIPT;
        let mut session = Session::launch_with_lease(node(), &script, Some(lease)).unwrap();
        session.ping().unwrap();
        drop(session._lease.take());
        crate::isolation::tests::contender(&area.0, false);
        assert!(crate::isolation::Lease::acquire(&area.0).is_err());
        session.ping().unwrap();
        session.stop().unwrap();
        assert!(crate::isolation::Lease::acquire(&area.0).is_ok());
        crate::isolation::tests::contender(&area.0, true);
        assert_eq!(std::fs::read_dir(root).unwrap().count(), 1);
    }
    pub fn reaped_session_cannot_reacquire_while_unrelated_child_is_pre_exec() {
        let area = crate::isolation::tests::Area::new();
        let lease = crate::isolation::Lease::acquire(&area.0).unwrap();
        let mut session = Session::launch_with_lease(node(), SCRIPT, Some(lease)).unwrap();
        session.service_check().unwrap();
        let held = crate::isolation::tests::HeldFork::start(session._lease.as_ref().unwrap());
        // Unrelated fork also inherited the stdin writer, delaying EOF.
        assert_eq!(session.stop().unwrap(), StopOutcome::Forced);
        use std::os::unix::process::ExitStatusExt;
        assert_eq!(session.child.try_wait().unwrap().unwrap().signal(), Some(libc::SIGKILL));
        drop(session);
        assert!(crate::isolation::Lease::acquire(&area.0).is_err());
        crate::isolation::tests::contender(&area.0, false);
        held.finish();
        let bridge = Bridge::default();
        bridge.start(node(), area.0.clone()).unwrap();
        bridge.service_check().unwrap();
        assert_eq!(bridge.shutdown().unwrap().stop_outcome, Some(StopOutcome::Graceful));
        crate::isolation::tests::contender(&area.0, true);
    }
    #[test] fn concurrent_spawn_excludes_foreign_fds_and_does_not_hold_other_sessions_open() {
        use std::{os::{fd::AsRawFd, unix::fs::MetadataExt}, fs::File};
        let first = crate::isolation::tests::Area::new();
        let second = crate::isolation::tests::Area::new();
        let lease = crate::isolation::Lease::acquire(&first.0).unwrap();
        let lock_meta = std::fs::metadata(lease.root.join("consumer.lock")).unwrap();
        let mut a = Session::launch_with_lease(node(), SCRIPT, Some(lease)).unwrap();
        // An intentionally inheritable unrelated file must also be excluded by
        // CLOEXEC_DEFAULT, not merely by its own close-on-exec flag.
        let foreign_path = first.0.join("foreign-sentinel");
        std::fs::write(&foreign_path, b"synthetic").unwrap();
        let foreign = File::open(foreign_path).unwrap();
        assert_eq!(unsafe { libc::fcntl(foreign.as_raw_fd(), libc::F_SETFD, 0) }, 0);
        let foreign_meta = foreign.metadata().unwrap();
        let mut input_meta: libc::stat = unsafe { std::mem::zeroed() };
        assert_eq!(unsafe { libc::fstat(a.input.as_ref().unwrap().as_raw_fd(), &mut input_meta) }, 0);
        let script = format!("const fs=require('node:fs');const forbidden=[['{}','{}'],['{}','{}'],['{}','{}']];for(let fd=3;fd<1024;fd++){{let s;try{{s=fs.fstatSync(fd,{{bigint:true}})}}catch{{continue}}if(forbidden.some(([d,i])=>s.dev.toString()===d&&s.ino.toString()===i))process.exit(81);}}{}",
            lock_meta.dev(), lock_meta.ino(), foreign_meta.dev(), foreign_meta.ino(), input_meta.st_dev, input_meta.st_ino, SCRIPT);
        let mut b = Session::launch_with_lease(node(), &script, Some(crate::isolation::Lease::acquire(&second.0).unwrap())).unwrap();
        b.ping().unwrap();
        assert_eq!(a.stop().unwrap(), StopOutcome::Graceful);
        drop(a);
        crate::isolation::tests::contender(&first.0, true);
        assert!(b.child.try_wait().unwrap().is_none());
        b.ping().unwrap();
        assert_eq!(b.stop().unwrap(), StopOutcome::Graceful);
    }
    #[test] fn native_spawn_failure_releases_lease_without_retry_or_unlock() {
        use std::os::unix::fs::PermissionsExt;
        for executable in [false, true] {
            let area = crate::isolation::tests::Area::new();
            let invalid = area.0.join("not-a-runtime");
            std::fs::write(&invalid, b"invalid executable").unwrap();
            std::fs::set_permissions(&invalid, std::fs::Permissions::from_mode(if executable { 0o700 } else { 0o600 })).unwrap();
            let lease = crate::isolation::Lease::acquire(&area.0).unwrap();
            assert!(Session::launch_with_lease(invalid, SCRIPT, Some(lease)).is_err());
            crate::isolation::tests::contender(&area.0, true);
        }
        assert!(Session::launch(node(), "invalid\0script").is_err());
    }
    #[test] fn separate_bridges_contend_and_failed_spawn_releases_lock() {
        let area = crate::isolation::tests::Area::new();
        let a = Bridge::default(); let b = Bridge::default();
        assert!(a.start("relative-node".into(), area.0.clone()).is_err());
        a.start(node(), area.0.clone()).unwrap();
        assert!(b.start(node(), area.0.clone()).is_err());
        a.stop().unwrap(); b.start(node(), area.0.clone()).unwrap(); b.stop().unwrap();
    }
    #[test] fn real_service_receipt_and_process_reap_under_lease() {
        let area = crate::isolation::tests::Area::new();
        let bridge = Bridge::default();
        assert!(bridge.service_check().is_err());
        bridge.start(node(), area.0.clone()).unwrap();
        assert_eq!(bridge.service_check().unwrap().phase, "service-checked");
        assert!(bridge.ping().is_ok());
        assert!(bridge.service_check().is_ok());
        let root = area.0.join("dev.starcore.moss.t1-sandbox");
        let sessions: Vec<_> = std::fs::read_dir(&root).unwrap().filter_map(|e| {
            let p = e.unwrap().path(); if p.is_dir() { Some(p) } else { None }
        }).collect();
        assert_eq!(sessions.len(), 2);
        for p in sessions { assert!(p.join("assistant/conversations.sqlite").is_file()); }
        let mut guard = bridge.0.lock().unwrap();
        let session = guard.as_mut().unwrap();
        session.stop().unwrap();
        assert!(session.child.try_wait().unwrap().unwrap().success());
        drop(guard); bridge.stop().unwrap();
        crate::isolation::tests::contender(&area.0, true);
    }
    #[test] fn service_receipt_must_match_sequence_and_closed_facts() {
        for reply in ["SERVICE_OK 0 CLOSED EMPTY OFF", "SERVICE_OK 1 READY EMPTY OFF", "SERVICE_OK 1 CLOSED FULL OFF"] {
            let script = format!("process.stdout.write('MOSS_SIDECAR/1 READY\\n');process.stdin.on('data',()=>process.stdout.write('{reply}\\n'))");
            let mut session = Session::launch(node(), &script).unwrap();
            assert!(session.service_check().is_err()); session.stop().unwrap();
        }
    }
    #[test] fn stop_distinguishes_eof_timeout_and_failed_exit_and_is_idempotent() {
        for (tail, expected) in [
            ("process.stdin.resume();process.stdin.on('end',()=>process.exit(0))", StopOutcome::Graceful),
            ("process.stdin.resume();process.stdin.on('end',()=>{});setInterval(()=>{},1000)", StopOutcome::Forced),
            ("process.stdin.resume();process.stdin.on('end',()=>process.exit(2))", StopOutcome::Exited),
        ] {
            let script = format!("process.stdout.write('MOSS_SIDECAR/1 READY\\n');{tail}");
            let mut session = Session::launch(node(), &script).unwrap();
            assert_eq!(session.stop().unwrap(), expected);
            assert_eq!(session.stop().unwrap(), expected);
            assert!(session.child.try_wait().unwrap().is_some());
        }
        assert_eq!(Bridge::default().stop().unwrap().stop_outcome, Some(StopOutcome::NotRunning));
    }
    // Separate Rust owner process: SIGKILL cannot run Bridge/Session destructors.
    #[test] fn owner_process_helper() {
        let Some(base) = std::env::var_os("MOSS_T1_OWNER_BASE") else { return; };
        let bridge = Bridge::default();
        bridge.start(node(), PathBuf::from(base)).unwrap();
        bridge.service_check().unwrap();
        let pid = bridge.0.lock().unwrap().as_ref().unwrap().child.id();
        println!("OWNER_CHILD {pid}"); std::io::stdout().flush().unwrap();
        std::thread::sleep(Duration::from_secs(15)); // bounded fallback if test owner disappears
        bridge.shutdown().unwrap();
    }
    #[test] fn killed_owner_closes_pipe_orphan_exits_and_releases_lease() {
        use std::os::fd::{FromRawFd, AsRawFd};
        struct Owner(Child);
        impl Drop for Owner { fn drop(&mut self) { let _ = self.0.kill(); let _ = self.0.wait(); } }
        let area = crate::isolation::tests::Area::new();
        let mut owner = Owner({ let _boundary = crate::isolation::spawn_boundary(); Command::new(std::env::current_exe().unwrap())
            .args(["--exact", "sidecar::tests::owner_process_helper", "--nocapture"])
            .env_clear().env("MOSS_T1_OWNER_BASE", &area.0).env("MOSS_T1_NODE", node())
            .stdin(Stdio::null()).stdout(Stdio::piped()).stderr(Stdio::null()).spawn().unwrap() });
        let output = owner.0.stdout.take().unwrap();
        let (tx, rx) = mpsc::sync_channel(1);
        let reader = thread::spawn(move || {
            let mut reader = BufReader::new(output);
            for _ in 0..8 {
                let mut line = String::new();
                if reader.by_ref().take(129).read_line(&mut line).unwrap_or(0) == 0 { break; }
                if let Some(pid) = line.trim().strip_prefix("OWNER_CHILD ").and_then(|s| s.parse::<u32>().ok()) { let _ = tx.try_send(pid); break; }
            }
        });
        let child_pid = rx.recv_timeout(Duration::from_secs(5)).expect("owner readiness timeout");
        reader.join().unwrap();
        crate::isolation::tests::contender(&area.0, false);
        // Register kernel exit observation while the original child is alive;
        // no polling ambiguous PID absence and no signals to a grandchild PID.
        let fd = unsafe { libc::kqueue() }; assert!(fd >= 0);
        let queue = unsafe { std::fs::File::from_raw_fd(fd) };
        let change = libc::kevent { ident: child_pid as _, filter: libc::EVFILT_PROC,
            flags: libc::EV_ADD | libc::EV_ENABLE | libc::EV_ONESHOT, fflags: libc::NOTE_EXIT, data: 0, udata: std::ptr::null_mut() };
        assert_eq!(unsafe { libc::kevent(queue.as_raw_fd(), &change, 1, std::ptr::null_mut(), 0, std::ptr::null()) }, 0);
        assert!(owner.0.try_wait().unwrap().is_none());
        owner.0.kill().unwrap();
        use std::os::unix::process::ExitStatusExt;
        assert_eq!(owner.0.wait().unwrap().signal(), Some(libc::SIGKILL));
        let mut event: libc::kevent = unsafe { std::mem::zeroed() };
        let timeout = libc::timespec { tv_sec: 5, tv_nsec: 0 };
        assert_eq!(unsafe { libc::kevent(queue.as_raw_fd(), std::ptr::null(), 0, &mut event, 1, &timeout) }, 1);
        assert_eq!({ event.ident }, child_pid as libc::uintptr_t);
        assert_eq!(event.flags & libc::EV_ERROR, 0);
        assert_ne!(event.fflags & libc::NOTE_EXIT, 0);
        crate::isolation::tests::contender(&area.0, true);
        let fresh = Bridge::default(); fresh.start(node(), area.0.clone()).unwrap();
        fresh.service_check().unwrap();
        assert_eq!(fresh.shutdown().unwrap().stop_outcome, Some(StopOutcome::Graceful));
    }
    #[test] fn caller_boundary() { assert!(authorize("settings").is_ok()); for name in ["overlay", "history", "chooser", ""] { assert!(authorize(name).is_err()); } }
    #[test] fn real_child_lifecycle_and_duplicate_start() {
        let area = crate::isolation::tests::Area::new();
        let bridge = Bridge::default(); assert!(bridge.ping().is_err());
        assert_eq!(bridge.start(node(), area.0.clone()).unwrap().phase, "ready");
        assert!(bridge.start(node(), area.0.clone()).is_err()); assert!(bridge.ping().is_ok());
        assert!(bridge.stop().is_ok()); assert!(bridge.stop().is_ok());
        assert!(bridge.ping().is_err()); assert!(bridge.start(node(), area.0.clone()).is_ok());
        assert!(bridge.stop().is_ok());
    }
    #[test] fn shutdown_is_irreversible() {
        let area = crate::isolation::tests::Area::new();
        let bridge = Bridge::default(); bridge.start(node(), area.0.clone()).unwrap(); bridge.shutdown().unwrap();
        assert!(bridge.start(node(), area.0.clone()).is_err()); assert!(bridge.ping().is_err());
    }
    #[test] fn crash_does_not_revive_and_is_reaped() {
        let area = crate::isolation::tests::Area::new();
        let bridge = Bridge::default(); bridge.start(node(), area.0.clone()).unwrap();
        bridge.0.lock().unwrap().as_mut().unwrap().child.kill().unwrap();
        assert!(bridge.ping().is_err()); assert!(bridge.0.lock().unwrap().is_none());
    }
    #[test] fn rejects_bad_runtime_handshake_oversize_and_timeout() {
        assert!(Session::launch("node".into(), SCRIPT).is_err());
        for script in ["process.stdout.write('WRONG\\n')", "process.stdout.write('x'.repeat(129));setInterval(()=>{},1000)", "setInterval(()=>{},1000)"] {
            assert!(Session::launch(node(), script).is_err());
        }
    }
    #[test] fn sequence_exhaustion_is_closed_and_environment_is_not_inherited() {
        let mut session = Session::launch(node(), "if (Object.keys(process.env).some(k => k.startsWith('MOSS_') || k === 'NODE_OPTIONS')) process.exit(2);process.stdout.write('MOSS_SIDECAR/1 READY\\n');process.stdin.resume()").unwrap();
        session.seq = 9_007_199_254_740_991;
        assert!(session.ping().is_err()); session.stop().unwrap();
        assert!(session.child.try_wait().unwrap().is_some());
    }
    #[test] fn stale_reply_is_rejected_and_child_is_reaped() {
        let mut session = Session::launch(node(), "process.stdout.write('MOSS_SIDECAR/1 READY\\n');process.stdin.on('data',()=>process.stdout.write('PONG 0\\n'))").unwrap();
        assert!(session.ping().is_err()); session.stop().unwrap(); assert!(session.child.try_wait().unwrap().is_some());
    }
}
