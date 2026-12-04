//! Explicit debug-only WebView integration check; native-owned temporary data.
use std::{path::PathBuf, sync::{Mutex, atomic::{AtomicBool, Ordering}}};
use tauri::{Manager, WebviewWindow};
use crate::sidecar::{Status, StopOutcome};
const STEPS: [&str; 8] = ["start", "service", "ping", "stop", "start", "service", "ping", "stop"];
#[derive(Default)]
struct Progress { next: usize, failed: bool, finished: bool }
impl Progress {
    fn record(&mut self, command: &str, status: Option<&Status>) {
        let valid = status.is_some_and(|s| match command {
            "start" | "ping" => s.phase == "ready" && s.stop_outcome.is_none(),
            "service" => s.phase == "service-checked" && s.stop_outcome.is_none(),
            "stop" => s.phase == "stopped" && s.stop_outcome == Some(StopOutcome::Graceful),
            _ => false,
        });
        if self.finished || STEPS.get(self.next) != Some(&command) || !valid { self.failed = true; return; }
        self.next += 1;
        println!("T1_WEBVIEW_STEP {command}");
    }
    fn arm_exit(&mut self, passed: bool) -> bool {
        if !passed || self.failed || self.finished || self.next != 3 {
            self.failed = true; return false;
        }
        self.finished = true; true
    }
    fn finish(&mut self, passed: bool) -> bool {
        let valid = passed && !self.failed && !self.finished && self.next == STEPS.len();
        self.finished = true; valid
    }
}
pub struct Check { pub base: Option<PathBuf>, pub exit_mode: bool, armed: AtomicBool, progress: Mutex<Progress>, trace: Mutex<crate::request_check_trace::Trace>, renderer: Mutex<RendererTrace>, #[cfg(target_os="macos")] fixture: Option<crate::recovery_check::Fixture> }
impl Check {
    #[cfg(test)]
    pub fn new(enabled: bool) -> Result<Self, String> {
        Self::with_exit(enabled, false)
    }
    pub fn with_exit(enabled: bool, exit_mode: bool) -> Result<Self, String> {
        if exit_mode && !enabled { return Err("exit check requires explicit self-check".into()); }
        // Resolve before creating a root so failed opt-in leaves no fixture directory.
        #[cfg(target_os="macos")]
        let fixture_node = if enabled && !exit_mode && !cfg!(test) { Some(crate::runtime::development_runtime()?) } else { None };
        let base = if enabled {
            if !cfg!(debug_assertions) || !cfg!(target_os = "macos") { return Err("debug macOS check required".into()); }
            // Exclusive creation: never delete or reuse a pre-existing path.
            let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|_| "clock unavailable")?.as_nanos();
            let base = std::env::temp_dir().join(format!("moss-t1-webview-{}-{stamp}", std::process::id()));
            let mut builder = std::fs::DirBuilder::new();
            #[cfg(unix)] { use std::os::unix::fs::DirBuilderExt; builder.mode(0o700); }
            builder.create(&base).map_err(|_| "temporary check directory failed")?;
            Some(base.canonicalize().map_err(|_| "temporary root unavailable")?)
        } else { None };
        #[cfg(target_os="macos")]
        let fixture = if let Some(base) = base.as_ref().filter(|_| !exit_mode && !cfg!(test)) {
            let node=fixture_node.as_ref().ok_or("fixture runtime required")?;
            Some(crate::recovery_check::Fixture::create(base,node)?)
        } else {None};
        Ok(Self { #[cfg(target_os="macos")] fixture, base, exit_mode, armed: AtomicBool::new(false), progress: Mutex::new(Progress::default()), trace: Mutex::new(crate::request_check_trace::Trace::default()), renderer: Mutex::new(RendererTrace::default()) })
    }
    pub fn trace(&self, kind: crate::request_check_trace::Kind, boundary: crate::request_check_trace::Boundary, reply: Option<&crate::request_protocol::Reply>) {
        if self.base.is_some() { if let Ok(mut trace) = self.trace.lock() { trace.record(kind, boundary, reply); } }
    }
    pub fn dump_trace(&self) {
        if let Ok(trace) = self.renderer.try_lock() { for marker in trace.markers() { println!("{marker}"); } }
        // Never wait on the business bridge or a stuck diagnostic producer.
        if self.base.is_some() { if let Ok(trace) = self.trace.try_lock() { for marker in trace.markers() { println!("{marker}"); } } }
    }
    pub fn observe_exit(&self, result: &Result<Status, String>) {
        if !self.exit_mode { return; }
        let passed = self.armed.swap(false, Ordering::SeqCst)
            && self.progress.lock().is_ok_and(|p| p.finished && !p.failed && p.next == 3)
            && result.as_ref().is_ok_and(|s| s.stop_outcome == Some(StopOutcome::Graceful));
        let cleaned = self.base.as_ref().is_some_and(|base| {
            crate::isolation::Lease::acquire(base).is_ok() && std::fs::remove_dir_all(base).is_ok()
        });
        println!("T1_ACTIVE_EXIT {}", if passed && cleaned { "PASS" } else { "FAIL" });
    }
    pub fn record(&self, command: &str, status: Option<&Status>) {
        if self.base.is_some() {
            if let Ok(mut progress) = self.progress.lock() { progress.record(command, status); }
        }
    }
}
// Closed typed diagnostic vocabulary; no caller strings are ever printed.
#[derive(serde::Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum FailureStage { Open, Enable, Disable, Restore, History, Storage, RecoverMissing, Authority, Text, CancelText, Resend }
#[derive(serde::Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum FailureReason { DeadlineUnaccepted, DeadlineTransport, DeadlineOperation, DeadlineEvents, DeadlineNetwork, DeadlineControls, Deadline, Unavailable, Outcome, Identity, History, Rejected }
#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Failure { stage: FailureStage, reason: FailureReason }
impl Failure {
    fn marker(&self) -> String {
        let stage = match self.stage { FailureStage::Open => "open", FailureStage::Enable => "enable", FailureStage::Disable => "disable", FailureStage::Restore => "restore", FailureStage::History => "history", FailureStage::Storage => "storage", FailureStage::RecoverMissing => "recover-missing", FailureStage::Authority => "authority", FailureStage::Text => "text", FailureStage::CancelText => "cancel-text", FailureStage::Resend => "resend" };
        let reason = match self.reason { FailureReason::DeadlineUnaccepted => "deadline-unaccepted", FailureReason::DeadlineTransport => "deadline-transport", FailureReason::DeadlineOperation => "deadline-operation", FailureReason::DeadlineEvents => "deadline-events", FailureReason::DeadlineNetwork => "deadline-network", FailureReason::DeadlineControls => "deadline-controls", FailureReason::Deadline => "deadline", FailureReason::Unavailable => "unavailable", FailureReason::Outcome => "outcome", FailureReason::Identity => "identity", FailureReason::History => "history", FailureReason::Rejected => "rejected" };
        format!("T1_REQUEST_FAILURE {stage} {reason}")
    }
}
#[tauri::command]
pub fn sidecar_check_finish(caller: WebviewWindow, passed: bool, failure: Option<Failure>) -> Result<(), String> {
    let check = caller.state::<Check>();
    let base = check.base.as_ref().ok_or("self-check disabled")?;
    if caller.label() != "settings" { return Err("settings window required".into()); }
    if let Some(failure) = failure {
        if passed || check.exit_mode { return Err("invalid check diagnostic".into()); }
        println!("{}", failure.marker());
    }
    if check.exit_mode {
        let mut progress = check.progress.lock().map_err(|_| "check unavailable")?;
        if !progress.arm_exit(passed) { return Err("exit check not ready".into()); }
        check.armed.store(true, Ordering::SeqCst);
        println!("T1_ACTIVE_EXIT ARMED");
        return Ok(());
    }
    if !passed { check.dump_trace(); }
    let passed = check.progress.lock().map_err(|_| "check unavailable")?.finish(passed);
    let _ = caller.state::<crate::sidecar::Bridge>().shutdown();
    // A second open must acquire the lease after the actual child has been reaped.
    #[cfg(target_os="macos")]
    let source_unchanged = check.fixture.as_ref().is_some_and(|fixture|fixture.unchanged(base));
    #[cfg(not(target_os="macos"))]
    let source_unchanged = false;
    if passed && source_unchanged { println!("T1_RECOVERY_SOURCE_UNCHANGED"); }
    let released = crate::isolation::Lease::acquire(base).is_ok();
    let cleaned = released && std::fs::remove_dir_all(base).is_ok();
    let passed = passed && cleaned && source_unchanged;
    println!("T1_WEBVIEW_CHECK {}", if passed { "PASS" } else { "FAIL" });
    caller.app_handle().exit(if passed { 0 } else { 1 });
    Ok(())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn failure_diagnostics_reject_payloads_and_unknown_fields() {
        let valid: Failure = serde_json::from_str(r#"{"stage":"resend","reason":"unavailable"}"#).unwrap();
        assert_eq!(valid.marker(), "T1_REQUEST_FAILURE resend unavailable");
        for reason in ["unaccepted", "transport", "operation", "events", "network", "controls"] { let raw = format!(r#"{{"stage":"disable","reason":"deadline-{reason}"}}"#); let valid: Failure = serde_json::from_str(&raw).unwrap(); assert_eq!(valid.marker(), format!("T1_REQUEST_FAILURE disable deadline-{reason}")); }
        for raw in [r#"{"stage":"private text","reason":"rejected"}"#, r#"{"stage":"open","reason":"secret"}"#, r#"{"stage":"open","reason":"rejected","payload":"private"}"#] {
            assert!(serde_json::from_str::<Failure>(raw).is_err());
        }
    }
    #[test] fn check_is_inert_by_default_and_cannot_finish_empty_or_twice() {
        assert!(Check::new(false).unwrap().base.is_none());
        let mut p = Progress::default(); assert!(!p.finish(true)); assert!(!p.finish(true));
    }
    #[test] fn full_sequence_requires_graceful_stops_and_cannot_repeat_finish() {
        for outcome in [StopOutcome::Graceful, StopOutcome::Forced, StopOutcome::Exited] {
            let mut p = Progress::default();
            for step in STEPS {
                let status = Status { phase: match step { "service" => "service-checked", "stop" => "stopped", _ => "ready" }, production_services: false,
                    stop_outcome: if step == "stop" { Some(outcome) } else { None } };
                p.record(step, Some(&status));
            }
            assert_eq!(p.finish(true), outcome == StopOutcome::Graceful);
            assert!(!p.finish(true));
        }
    }
    #[test] fn exit_can_only_arm_after_live_sequence_once() {
        assert!(Check::with_exit(false, true).is_err());
        for count in 0..=4 {
            let mut progress = Progress::default();
            progress.next = count;
            assert_eq!(progress.arm_exit(true), count == 3);
            assert!(!progress.arm_exit(true));
        }
        for failed in [false, true] {
            let mut progress = Progress { next: 3, failed, finished: false };
            assert!(!progress.arm_exit(false));
        }
    }
    #[test] fn out_of_order_and_failed_results_are_terminal() {
        let mut p = Progress::default(); p.record("stop", None); assert!(p.failed); assert!(!p.finish(true));
    }
}

// Independent ring: diagnostic invokes cannot evict native business boundaries.
#[derive(serde::Deserialize, Clone, Copy)]
#[serde(rename_all="lowercase")]
pub enum RendererStage { Received, Publishing, Published, Layout, Commit, Fault }
#[derive(serde::Deserialize, Clone, Copy)]
#[serde(rename_all="lowercase")]
pub enum RendererKind { None, Message, State, History, Historydetail, Inventory, Storage, Error }
#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct RendererFact { stage: RendererStage, kind: RendererKind }
impl RendererFact {
    fn marker(&self) -> String {
        let stage=match self.stage {RendererStage::Received=>"received",RendererStage::Publishing=>"publishing",RendererStage::Published=>"published",RendererStage::Layout=>"layout",RendererStage::Commit=>"commit",RendererStage::Fault=>"fault"};
        let kind=match self.kind {RendererKind::None=>"none",RendererKind::Message=>"message",RendererKind::State=>"state",RendererKind::History=>"history",RendererKind::Historydetail=>"historydetail",RendererKind::Inventory=>"inventory",RendererKind::Storage=>"storage",RendererKind::Error=>"error"};
        format!("T1_RENDERER_BOUNDARY {stage} {kind}")
    }
}
#[derive(Default)]
struct RendererTrace { entries: std::collections::VecDeque<RendererFact>, total: usize }
impl RendererTrace {
    fn record(&mut self, fact: RendererFact) { if self.total >= 512 {return;} self.total+=1; if self.entries.len()==16 {self.entries.pop_front();} self.entries.push_back(fact); }
    fn markers(&self)->Vec<String> {self.entries.iter().map(RendererFact::marker).collect()}
}
#[tauri::command]
pub fn sidecar_check_renderer(caller: WebviewWindow, fact: RendererFact) -> Result<(), String> {
    if caller.label() != "settings" { return Err("settings window required".into()); }
    let check=caller.state::<Check>();
    if check.base.is_none() {return Err("self-check disabled".into());}
    if let Ok(mut trace)=check.renderer.try_lock() {trace.record(fact);}
    Ok(())
}
#[cfg(test)]
mod renderer_tests {
    use super::*;
    #[test] fn renderer_facts_are_closed_bounded_and_payload_free() {
        for raw in [r#"{"stage":"received","kind":"history","payload":"private"}"#,r#"{"stage":"private","kind":"history"}"#,r#"{"stage":"received","kind":"private"}"#] {assert!(serde_json::from_str::<RendererFact>(raw).is_err());}
        let mut trace=RendererTrace::default();
        for _ in 0..600 {trace.record(RendererFact{stage:RendererStage::Layout,kind:RendererKind::History});}
        assert_eq!(trace.total,512);assert_eq!(trace.markers(),vec!["T1_RENDERER_BOUNDARY layout history";16]);
    }
}
