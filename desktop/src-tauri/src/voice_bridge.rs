//! Inert Tauri lifecycle. Native ownership stays on a worker, never the UI thread.
use std::sync::{Mutex,mpsc::{self,SyncSender,Receiver}};
use serde_json::{json,Value};
use tauri::{Manager,WebviewWindow};
use crate::voice_helper::VoiceHelper;
type Reply=mpsc::Sender<Result<Value,String>>;
type Consumer=Box<dyn FnOnce(crate::voice_stream::Audio)->Result<Value,String>+Send>;
enum Command { Transfer(String,Consumer,Reply), Status(Reply), Send(Value,Reply), Next(Reply), Close(Reply) }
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
 fn request(&self,command:impl FnOnce(Reply)->Command)->Result<Value,String>{
  let state=self.worker.try_lock().map_err(|_|"voice lifecycle busy")?;
  let worker=state.as_ref().ok_or("voice not open")?;
  let(reply,receipt)=mpsc::channel();worker.sender.try_send(command(reply)).map_err(|_|"voice worker busy")?;
  receipt.recv().map_err(|_|"voice worker ended".to_string())?
 }
 pub fn send(&self,value:Value)->Result<Value,String>{
  if !["start","finish","stop","speak","hotkeys"].contains(&value["type"].as_str().unwrap_or("")){return Err("invalid voice action".into())}
  self.request(|reply|Command::Send(value,reply))
 }
 pub fn transfer(&self,id:String,consumer:Consumer)->Result<Value,String>{
  if !crate::request_protocol::identity(&id){return Err("invalid voice identity".into())}
  self.request(|reply|Command::Transfer(id,consumer,reply))
 }
 pub fn next(&self)->Result<Value,String>{self.request(Command::Next)}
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
 let mut events=std::collections::VecDeque::new();
 let mut business=false;
 loop {
  // Never drop a validated segment. Pause pipe reads until a future audio consumer
  // settles ownership; event queue itself is bounded and exerts backpressure.
  if events.len()<32 && !helper.audio_pending() {
   match helper.event_ready(){
    Ok(true)=>match helper.read_event(){Ok(event)=>{if event["type"]!="audioChunk"{events.push_back(event)} },Err(_)=>break},
    Ok(false)=>{},Err(_)=>break,
   }
  }
  let command=match receiver.recv_timeout(std::time::Duration::from_millis(5)){
   Ok(command)=>command,Err(mpsc::RecvTimeoutError::Timeout)=>continue,Err(_)=>break,
  };
  match command {
   Command::Status(reply)=>{
    // Never interleave a synchronous status response with business events.
    let result=if !business && events.is_empty()&&!helper.audio_pending(){status(&mut helper)}else{Err("voice events await consumer".into())};
    let _=reply.send(result);
   },
   Command::Send(value,reply)=>{let result=helper.send(&value).map(|_|{business=true;json!({"accepted":true})});let _=reply.send(result);},
   Command::Transfer(id,consumer,reply)=>{
    // Compare before taking: stale caller must not consume a newer segment.
    if helper.audio_identity()!=Some(id.as_str()){let _=reply.send(Err("native audio identity mismatch".into()));continue}
    let result=consumer(helper.take_audio().expect("matched retained audio"));
    let failed=result.is_err();let _=reply.send(result);
    // No retry after ambiguous transport failure. Retire and reap native owner.
    if failed {break}
   },
   Command::Next(reply)=>{let _=reply.send(Ok(json!({"event":events.pop_front(),"audioPending":helper.audio_pending()})));},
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
#[tauri::command]
pub async fn voice_send(caller:WebviewWindow,action:Value)->Result<Value,String>{
 allowed(&caller)?;
 tauri::async_runtime::spawn_blocking(move||caller.state::<VoiceBridge>().send(action)).await.map_err(|_|"voice task failed")?
}
#[tauri::command]
pub async fn voice_next(caller:WebviewWindow)->Result<Value,String>{
 allowed(&caller)?;
 tauri::async_runtime::spawn_blocking(move||caller.state::<VoiceBridge>().next()).await.map_err(|_|"voice task failed")?
}
#[tauri::command]
pub async fn voice_transfer(caller:WebviewWindow,session:String,id:String,dictation:bool)->Result<Value,String>{
 allowed(&caller)?;
 if !crate::request_protocol::identity(&session)||!crate::request_protocol::identity(&id){return Err("invalid voice transfer identity".into())}
 tauri::async_runtime::spawn_blocking(move||{
  let app=caller.app_handle().clone();
  caller.state::<VoiceBridge>().transfer(id,Box::new(move|audio|{
   let reply=app.state::<crate::sidecar::Bridge>().upload_native(&session,audio,dictation)?;
   serde_json::to_value(reply).map_err(|_|"voice transfer receipt failed".into())
  }))
 }).await.map_err(|_|"voice task failed")?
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
 #[test] fn actual_actions_are_explicit_and_events_are_polled(){
  let Some(path)=std::env::var_os("MOSS_TEST_VOICE_HELPER") else{return};
  let bridge=VoiceBridge::default();bridge.open_with(move||VoiceHelper::start(std::path::Path::new(&path))).unwrap();
  assert!(bridge.send(json!({"type":"unknown"})).is_err());
  assert_eq!(bridge.send(json!({"type":"hotkeys","enabled":false})).unwrap(),json!({"accepted":true}));
  assert!(bridge.status().is_err());
  let deadline=std::time::Instant::now()+std::time::Duration::from_secs(3);
  loop {let result=bridge.next().unwrap();if !result["event"].is_null(){assert_eq!(result["event"],json!({"type":"hotkeys","enabled":false}));break}assert!(std::time::Instant::now()<deadline);std::thread::sleep(std::time::Duration::from_millis(5));}
  assert_eq!(bridge.next().unwrap()["event"],Value::Null);bridge.close().unwrap();
 }
 #[test] fn failed_start_does_not_leave_occupied_slot(){let bridge=VoiceBridge::default();for _ in 0..2{assert!(bridge.open_with(||Err("synthetic failure".into())).is_err());}bridge.shutdown();}
}
