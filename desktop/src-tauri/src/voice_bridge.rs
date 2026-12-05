//! Inert Tauri lifecycle. Native ownership stays on a worker, never the UI thread.
use std::sync::{Mutex,mpsc::{self,SyncSender,Receiver}};
use serde_json::{json,Value};
use tauri::{Manager,WebviewWindow};
use crate::voice_helper::VoiceHelper;
type Reply=mpsc::Sender<Result<Value,String>>;
enum Command { Status(Reply), Close(Reply) }
struct Worker { sender:SyncSender<Command>, join:std::thread::JoinHandle<()> }
#[derive(Default)]
pub struct VoiceBridge { worker:Mutex<Option<Worker>> }
impl VoiceBridge {
 fn open_with(&self,start:impl FnOnce()->Result<VoiceHelper,String>+Send+'static)->Result<Value,String>{
  let mut state=self.worker.try_lock().map_err(|_|"voice lifecycle busy")?;
  if state.is_some(){return Err("voice already open".into())}
  let (sender,receiver)=mpsc::sync_channel(1);let (ready,receipt)=mpsc::channel();
  let join=std::thread::spawn(move||run(receiver,ready,start));
  let worker=Worker{sender,join};
  // No early release on an unresolved startup: the worker's handshake is bounded.
  let result=receipt.recv().map_err(|_|"voice worker ended".to_string()).and_then(|r|r);
  if result.is_ok(){*state=Some(worker);}else{let _=worker.join.join();}
  result
 }
 pub fn open(&self)->Result<Value,String>{self.open_with(VoiceHelper::start_bundled)}
 pub fn status(&self)->Result<Value,String>{
  let state=self.worker.try_lock().map_err(|_|"voice lifecycle busy")?;
  let worker=state.as_ref().ok_or("voice not open")?;
  let (reply,receipt)=mpsc::channel();worker.sender.try_send(Command::Status(reply)).map_err(|_|"voice worker busy")?;
  receipt.recv().map_err(|_|"voice worker ended".to_string())?
 }
 pub fn close(&self)->Result<Value,String>{
  let mut state=self.worker.try_lock().map_err(|_|"voice lifecycle busy")?;
  let Some(worker)=state.take() else{return Ok(json!({"open":false}))};
  let (reply,receipt)=mpsc::channel();
  let sent=worker.sender.send(Command::Close(reply));
  let result=if sent.is_ok(){receipt.recv().map_err(|_|"voice worker ended".to_string()).and_then(|r|r)}else{Err("voice worker ended".into())};
  // Always join before releasing lifecycle ownership, even when response fails.
  drop(worker.sender);worker.join.join().map_err(|_|"voice worker panicked")?;
  result
 }
 pub fn shutdown(&self){
  // Exit may race an in-flight status/open. Wait for it; do not skip cleanup.
  let Ok(mut state)=self.worker.lock() else{return};
  if let Some(worker)=state.take(){drop(worker.sender);let _=worker.join.join();}
 }
}
impl Drop for VoiceBridge {fn drop(&mut self){self.shutdown();}}
fn status(helper:&mut VoiceHelper)->Result<Value,String>{
 helper.send(&json!({"type":"status"}))?;
 let event=helper.read_event()?;
 if event["type"]!="status"{return Err("unexpected voice status".into())}
 Ok(event)
}
fn run(receiver:Receiver<Command>,ready:Reply,start:impl FnOnce()->Result<VoiceHelper,String>){
 let mut helper=match start(){Ok(helper)=>helper,Err(error)=>{let _=ready.send(Err(error));return}};
 let initial=status(&mut helper);
 let failed=initial.is_err();
 if ready.send(initial).is_err()||failed{let _=helper.close();return}
 for command in receiver {
  match command {
   Command::Status(reply)=>{let result=status(&mut helper);let failed=result.is_err();let _=reply.send(result);if failed{break}},
   Command::Close(reply)=>{let result=helper.close().map(|_|json!({"open":false}));let _=reply.send(result);return}
  }
 }
 let _=helper.close();
}
fn allowed(caller:&WebviewWindow)->Result<(),String>{
 if caller.label()!="settings" || !cfg!(debug_assertions){return Err("voice development lifecycle denied".into())}Ok(())
}
#[tauri::command]
pub async fn voice_open(caller:WebviewWindow)->Result<Value,String>{
 allowed(&caller)?;
 tauri::async_runtime::spawn_blocking(move||caller.state::<VoiceBridge>().open()).await.map_err(|_|"voice task failed")?
}
#[tauri::command]
pub async fn voice_status(caller:WebviewWindow)->Result<Value,String>{
 allowed(&caller)?;
 tauri::async_runtime::spawn_blocking(move||caller.state::<VoiceBridge>().status()).await.map_err(|_|"voice task failed")?
}
#[tauri::command]
pub async fn voice_close(caller:WebviewWindow)->Result<Value,String>{
 allowed(&caller)?;
 tauri::async_runtime::spawn_blocking(move||caller.state::<VoiceBridge>().close()).await.map_err(|_|"voice task failed")?
}
#[cfg(test)] mod tests {
 use super::*;
 #[test] fn actual_inert_worker_lifecycle(){
  let Some(path)=std::env::var_os("MOSS_TEST_VOICE_HELPER") else{return};
  let bridge=VoiceBridge::default();assert!(bridge.status().is_err());
  let opened=bridge.open_with(move||VoiceHelper::start(std::path::Path::new(&path))).unwrap();assert_eq!(opened["active"],false);
  assert!(bridge.open().is_err());assert_eq!(bridge.status().unwrap()["active"],false);
  assert_eq!(bridge.close().unwrap(),json!({"open":false}));assert_eq!(bridge.close().unwrap(),json!({"open":false}));assert!(bridge.status().is_err());
 }
 #[test] fn failed_start_does_not_leave_occupied_slot(){let bridge=VoiceBridge::default();for _ in 0..2{assert!(bridge.open_with(||Err("synthetic failure".into())).is_err());}bridge.shutdown();}
}
