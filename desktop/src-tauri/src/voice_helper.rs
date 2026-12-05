//! Explicit native child ownership. No automatic startup or production path lookup.
use std::{io::{Read, Write}, path::Path, time::{Duration,Instant}};
use serde_json::{json, Value};
use crate::sidecar_process::{self,Child};

pub struct VoiceHelper { child: Child, pending: Vec<u8>, closed: bool, stream:crate::voice_stream::Stream, audio:Option<crate::voice_stream::Audio> }
impl VoiceHelper {
    pub fn start_bundled()->Result<Self,String> {
        let executable=std::env::current_exe().map_err(|_|"voice executable unavailable")?;
        Self::start(&crate::voice_resource::bundled(&executable)?)
    }
    pub fn start(path: &Path) -> Result<Self,String> {
        if !path.is_absolute() { return Err("absolute helper path required".into()); }
        let child=sidecar_process::spawn_native(path).map_err(|_| "helper spawn failed")?;
        child.stdout.as_ref().ok_or("helper stdout missing")?.set_read_timeout(Some(Duration::from_secs(3))).map_err(|_|"helper timeout failed")?;
        child.stdin.as_ref().ok_or("helper stdin missing")?.set_write_timeout(Some(Duration::from_secs(3))).map_err(|_|"helper timeout failed")?;
        let mut helper=Self{child,pending:Vec::new(),closed:false,stream:Default::default(),audio:None};
        if helper.read_raw()? != json!({"type":"ready","version":1}) { return Err("invalid helper handshake".into()); }
        Ok(helper)
    }
    pub fn send(&mut self, value: &Value) -> Result<(),String> {
        if self.closed { return Err("helper closed".into()); }
        let kind=value.get("type").and_then(Value::as_str).ok_or("invalid helper command")?;
        let fields: &[&str]=match kind {
            "status"|"finish"|"stop"|"close"=> &["type"],
            "start"=> &["type","id","mode"], "hotkeys"=> &["type","enabled"],
            "speak"=> &["type","id","text"], _=>return Err("invalid helper command".into())
        };
        let object=value.as_object().ok_or("invalid helper command")?;
        if object.len()!=fields.len() || fields.iter().any(|key| !object.contains_key(*key)) { return Err("invalid helper fields".into()); }
        let mut next=self.stream.clone();
        next.command(value)?;
        let mut bytes=serde_json::to_vec(value).map_err(|_|"helper encode failed")?;
        if bytes.len()>65535 { return Err("helper command too large".into()); }
        bytes.push(b'\n');
        if self.child.stdin.as_mut().ok_or("helper input closed")?.write_all(&bytes).is_err() {
            let _=self.close(); return Err("helper write failed".into());
        }
        if kind=="stop" { self.audio=None; }
        self.stream=next; Ok(())
    }
    pub fn audio_identity(&self)->Option<&str> { self.audio.as_ref().map(|audio|audio.id.as_str()) }
    pub fn audio_pending(&self)->bool { self.audio.is_some() }
    /// Readiness only: idle silence does not consume the bounded 3s frame deadline.
    pub fn event_ready(&self)->Result<bool,String> {
        use std::os::fd::AsRawFd;
        if self.pending.contains(&b'\n') { return Ok(true) }
        let fd=self.child.stdout.as_ref().ok_or("helper output closed")?.as_raw_fd();
        let mut poll=libc::pollfd{fd,events:libc::POLLIN,revents:0};
        let result=unsafe{libc::poll(&mut poll,1,0)};
        if result<0{return Err("helper readiness failed".into())} Ok(result>0)
    }
    pub fn take_audio(&mut self)->Option<crate::voice_stream::Audio> { self.audio.take() }
    pub fn read_event(&mut self) -> Result<Value,String> {
        // At most one validated segment is retained: caller must consume before reading.
        if self.audio.is_some() { return Err("audio awaits consumer".into()) }
        let result=self.read_raw().and_then(|event| {
            self.audio=self.stream.accept(event.clone())?; Ok(event)
        });
        if result.is_err() { let _=self.close(); }
        result
    }
    fn read_raw(&mut self) -> Result<Value,String> {
        if self.closed { return Err("helper closed".into()); }
        let deadline=Instant::now()+Duration::from_secs(3);
        loop {
            if let Some(end)=self.pending.iter().position(|b|*b==b'\n') {
                let bytes=self.pending.drain(..=end).collect::<Vec<_>>();
                let value:Value=serde_json::from_slice(&bytes).map_err(|_|"invalid helper event")?;
                if !value.is_object() || value.get("type").and_then(Value::as_str).is_none() { return Err("invalid helper event".into()); }
                return Ok(value)
            }
            if self.pending.len()>=65536 || Instant::now()>=deadline { return Err("helper event limit".into()); }
            let stream=self.child.stdout.as_mut().ok_or("helper output closed")?;
            stream.set_read_timeout(Some(deadline.saturating_duration_since(Instant::now()))).map_err(|_|"helper timeout failed")?;
            let mut bytes=[0u8;4096];
            let count=stream.read(&mut bytes).map_err(|_|"helper read failed")?;
            if count==0 { return Err("helper output ended".into()); }
            if self.pending.len()+count>65536 { return Err("helper event limit".into()); }
            self.pending.extend_from_slice(&bytes[..count]);
        }
    }
    /// Ownership is retained until actual waitpid, including escalation on deadline.
    pub fn close(&mut self) -> Result<(),String> {
        if self.closed { return Ok(()) }
        self.child.stdin.take();
        let deadline=Instant::now()+Duration::from_secs(3);
        loop {
            if let Some(status)=self.child.try_wait().map_err(|_|"helper wait failed")? {
                self.closed=true; self.child.stdout.take(); self.pending.clear(); self.audio=None;
                return if status.success(){Ok(())}else{Err("helper failed".into())}
            }
            if Instant::now()>=deadline {
                self.child.kill().map_err(|_|"helper kill failed")?;
                self.child.wait().map_err(|_|"helper wait failed")?;
                self.closed=true; self.child.stdout.take(); self.pending.clear(); self.audio=None;
                return Err("helper close deadline".into())
            }
            std::thread::sleep(Duration::from_millis(5));
        }
    }
}
impl Drop for VoiceHelper { fn drop(&mut self) { let _=self.close(); } }

#[cfg(test)] mod tests {
    use super::*;
    #[test] fn actual_native_helper_is_owned_until_exit() {
        // Explicit test binary only, never a production application path.
        let Some(path)=std::env::var_os("MOSS_TEST_VOICE_HELPER") else { return };
        let mut helper=VoiceHelper::start(Path::new(&path)).unwrap();
        helper.send(&json!({"type":"status"})).unwrap();
        let event=helper.read_event().unwrap();
        assert_eq!(event["type"],"status"); assert_eq!(event["active"],false);
        assert!(helper.send(&json!({"type":"unknown"})).is_err());
        assert!(helper.send(&json!({"type":"status","extra":true})).is_err());
        helper.send(&json!({"type":"hotkeys","enabled":false})).unwrap();
        assert_eq!(helper.read_event().unwrap(),json!({"type":"hotkeys","enabled":false}));
        helper.close().unwrap(); assert!(helper.child.try_wait().unwrap().is_some());
        helper.close().unwrap(); assert!(helper.send(&json!({"type":"status"})).is_err());
    }
    #[test] fn relative_native_path_is_rejected() { assert!(VoiceHelper::start(Path::new("helper")).is_err()); }
}
