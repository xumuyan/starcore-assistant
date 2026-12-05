//! No native voice activation on unsupported platforms.
use serde_json::Value;
use tauri::WebviewWindow;
#[derive(Default)] pub struct VoiceBridge;
impl VoiceBridge {pub fn shutdown(&self){}}
#[tauri::command] pub async fn voice_open(_caller:WebviewWindow)->Result<Value,String>{Err("macOS voice required".into())}
#[tauri::command] pub async fn voice_status(_caller:WebviewWindow)->Result<Value,String>{Err("macOS voice required".into())}
#[tauri::command] pub async fn voice_close(_caller:WebviewWindow)->Result<Value,String>{Err("macOS voice required".into())}

#[tauri::command] pub async fn voice_send(_caller:WebviewWindow,_action:Value)->Result<Value,String>{Err("macOS voice required".into())}
#[tauri::command] pub async fn voice_next(_caller:WebviewWindow)->Result<Value,String>{Err("macOS voice required".into())}

#[tauri::command] pub async fn voice_transfer(_caller:WebviewWindow,_session:String,_id:String,_dictation:bool)->Result<Value,String>{Err("macOS voice required".into())}
