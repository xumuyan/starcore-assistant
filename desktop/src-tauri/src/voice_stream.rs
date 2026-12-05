//! Closed native event projection and single-session, bounded PCM assembly.
use serde::Deserialize;
use serde_json::Value;
use crate::request_protocol::{identity,Request};
#[derive(Deserialize)]
#[serde(tag="type",deny_unknown_fields)]
enum Event {
    #[serde(rename="status")] Status { microphone:bool, active:bool },
    #[serde(rename="hotkeys")] Hotkeys { enabled:bool, id:Option<String> },
    #[serde(rename="error")] Error { code:String, id:Option<String> },
    #[serde(rename="recording")] Recording { id:String },
    #[serde(rename="toggle")] Toggle { id:Option<String> },
    #[serde(rename="cancelled")] Cancelled { id:Option<String> },
    #[serde(rename="segment")] Segment { id:String,index:u64 },
    #[serde(rename="audioBegin")] Begin { id:String,bytes:u64 },
    #[serde(rename="audioChunk")] Chunk { id:String,offset:u64,data:String },
    #[serde(rename="audioEnd")] End { id:String },
    #[serde(rename="recordingEnded")] Ended { id:String,count:u64 },
    #[serde(rename="silence")] Silence { id:String },
    #[serde(rename="playbackEnded")] Playback { id:String, #[serde(rename="playbackId")] playback_id:String },
    #[serde(rename="playbackCancelled")] PlaybackCancelled { id:String },
}
pub struct Audio { pub mode:String, pub id:String, pub index:u64, pub bytes:u64, pub chunks:Vec<(u64,String)> }
#[derive(Clone)]
struct Partial { bytes:u64, offset:u64, chunks:Vec<(u64,String)> }
#[derive(Default,Clone)]
pub struct Stream {
    id:Option<String>, mode:Option<String>, recording:bool, ended:bool,
    segment:Option<u64>, count:u64, total:u64, partial:Option<Partial>, stopping:bool,
}
impl Stream {
    fn matches(&self,id:&str)->bool { identity(id) && self.id.as_deref()==Some(id) }
    fn optional(&self,id:&Option<String>)->bool { id.as_deref()==self.id.as_deref() }
    pub fn command(&mut self,value:&Value)->Result<(),String> {
        match value["type"].as_str().unwrap_or("") {
            "start"|"speak"=>{
                let id=value["id"].as_str().ok_or("missing voice identity")?;
                if self.id.is_some() || !identity(id) {return Err("voice session occupied or invalid".into())}
                let mode=if value["type"]=="speak" {
                    let text=value["text"].as_str().ok_or("invalid voice text")?;
                    if text.trim().is_empty() || text.len()>24000 || text.encode_utf16().count()>8000 {return Err("invalid voice text".into())}
                    "playback"
                }else{
                    let mode=value["mode"].as_str().ok_or("invalid voice mode")?;
                    if !["conversation","dictation"].contains(&mode){return Err("invalid voice mode".into())} mode
                };
                self.id=Some(id.into());self.mode=Some(mode.into());self.ended=false;
            }
            "finish"=>{if self.mode.as_deref()!=Some("dictation") || !self.recording || self.ended {return Err("not recording".into())} self.ended=true;}
            "stop"=>{self.stopping=true;self.partial=None;}
            "hotkeys"=>{if !value["enabled"].is_boolean(){return Err("invalid hotkey value".into())}}
            "status"|"close"=>{}, _=>return Err("invalid voice command".into())
        } Ok(())
    }
    pub fn accept(&mut self,value:Value)->Result<Option<Audio>,String> {
        let event:Event=serde_json::from_value(value).map_err(|_|"invalid native event")?;
        let bad=||"native session or audio mismatch".to_string();
        match event {
            Event::Status{microphone,active}=>{let _=microphone;if active!=self.id.is_some(){return Err(bad())}}
            Event::Hotkeys{enabled,id}=>{let _=enabled;if !self.optional(&id){return Err(bad())}}
            Event::Error{code,id}=>{
                if !(self.optional(&id)||(id.is_none() && !self.recording))||!["hotkey-unavailable","not-recording","capture-unavailable","capture-failed","playback-unavailable","invalid-command"].contains(&code.as_str()){return Err(bad())}
                // Rejected start/speak did not acquire native ownership.
                if ["capture-unavailable","playback-unavailable"].contains(&code.as_str()) && id.is_none() && !self.recording { *self=Self::default(); }
            }
            Event::Toggle{id}=>{if !self.optional(&id){return Err(bad())}}
            Event::Recording{id}=>{if !self.matches(&id)||self.recording||self.stopping||self.mode.as_deref()==Some("playback"){return Err(bad())}self.recording=true;}
            Event::Cancelled{id}=>{if !self.optional(&id){return Err(bad())}*self=Self::default();}
            Event::Segment{id,index}=>{
                if !self.matches(&id)||self.mode.as_deref()!=Some("dictation")||!self.recording||self.stopping||index!=self.count||index>=8||self.segment.is_some()||self.partial.is_some(){return Err(bad())}self.ended=true;self.segment=Some(index);
            }
            Event::Begin{id,bytes}=>{
                if !self.matches(&id)||!self.recording||self.stopping||self.partial.is_some()||!(3200..=1536000).contains(&bytes)||bytes%4!=0{return Err(bad())}
                if self.mode.as_deref()==Some("dictation")&&(self.segment!=Some(self.count)||self.total+bytes>7680000){return Err(bad())}
                if self.mode.as_deref()==Some("playback"){return Err(bad())}
                self.partial=Some(Partial{bytes,offset:0,chunks:Vec::new()});
            }
            Event::Chunk{id,offset,data}=>{
                if !self.matches(&id)||self.stopping{return Err(bad())}
                let partial=self.partial.as_mut().ok_or_else(bad)?;
                if offset!=partial.offset || partial.chunks.len()>=47 || !(Request::Audiochunk{request:1,offset,data:data.clone()}).valid(){return Err(bad())}
                let padding=data.as_bytes().iter().rev().take_while(|b|**b==b'=').count();
                let bytes=data.len()/4*3-padding;
                if offset+bytes as u64>partial.bytes{return Err(bad())}
                partial.offset+=bytes as u64;partial.chunks.push((offset,data));
            }
            Event::End{id}=>{
                if !self.matches(&id)||self.stopping{return Err(bad())}
                let partial=self.partial.take().ok_or_else(bad)?;
                if partial.bytes!=partial.offset{return Err(bad())}
                let index=self.segment.take().unwrap_or(0);
                if self.mode.as_deref()==Some("dictation"){self.count+=1;self.total+=partial.bytes;}
                return Ok(Some(Audio{mode:self.mode.clone().ok_or_else(bad)?,id,index,bytes:partial.bytes,chunks:partial.chunks}));
            }
            Event::Ended{id,count}=>{
                if !self.matches(&id)||self.mode.as_deref()!=Some("dictation")||!self.ended||self.partial.is_some()||self.segment.is_some()||count!=self.count||count==0||self.stopping{return Err(bad())}self.recording=false;
            }
            Event::Silence{id}=>{if !self.matches(&id)||self.mode.as_deref()!=Some("dictation")||!self.recording||self.partial.is_some()||self.count!=0||self.stopping{return Err(bad())}self.ended=true;self.recording=false;}
            Event::Playback{id,playback_id}=>{if !self.matches(&id)||id!=playback_id||self.mode.as_deref()!=Some("playback")||self.stopping{return Err(bad())}*self=Self::default();}
            Event::PlaybackCancelled{id}=>{if !self.matches(&id)||self.mode.as_deref()!=Some("playback"){return Err(bad())}*self=Self::default();}
        } Ok(None)
    }
}
#[cfg(test)] mod tests {
 use super::*;use serde_json::json;
 const ID:&str="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
 fn recording()->Stream{let mut s=Stream::default();s.command(&json!({"type":"start","id":ID,"mode":"dictation"})).unwrap();s.accept(json!({"type":"recording","id":ID})).unwrap();s.command(&json!({"type":"finish"})).unwrap();s}
 fn zeros()->String{"AAAA".repeat(1066)+"AAA="} // 3200 PCM bytes
 #[test] fn complete_audio_is_returned_only_after_matching_end(){
  let mut s=recording();s.accept(json!({"type":"segment","id":ID,"index":0})).unwrap();s.accept(json!({"type":"audioBegin","id":ID,"bytes":3200})).unwrap();
  assert!(s.accept(json!({"type":"audioChunk","id":ID,"offset":0,"data":zeros()})).unwrap().is_none());
  let audio=s.accept(json!({"type":"audioEnd","id":ID})).unwrap().unwrap();assert_eq!(audio.bytes,3200);assert_eq!(audio.index,0);assert_eq!(audio.id,ID);assert_eq!(audio.chunks.len(),1);
  s.accept(json!({"type":"recordingEnded","id":ID,"count":1})).unwrap();
 }
 #[test] fn unknown_foreign_and_unordered_events_are_rejected(){
  for event in [json!({"type":"unknown"}),json!({"type":"status","microphone":true,"active":true,"extra":1}),json!({"type":"segment","id":ID,"index":1}),json!({"type":"audioBegin","id":ID,"bytes":3200}),json!({"type":"cancelled","id":"bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee"})]{assert!(recording().accept(event).is_err());}
 }
 #[test] fn cancelled_stream_cannot_accept_late_pcm(){let mut s=recording();s.command(&json!({"type":"stop"})).unwrap();assert!(s.accept(json!({"type":"segment","id":ID,"index":0})).is_err());s.accept(json!({"type":"cancelled","id":ID})).unwrap();assert!(s.accept(json!({"type":"recording","id":ID})).is_err());}
 #[test] fn invalid_float_offset_and_truncation_are_rejected(){
  for event in [json!({"type":"audioChunk","id":ID,"offset":4,"data":zeros()}),json!({"type":"audioChunk","id":ID,"offset":0,"data":"AACAfw=="}),json!({"type":"audioEnd","id":ID})]{let mut s=recording();s.accept(json!({"type":"segment","id":ID,"index":0})).unwrap();s.accept(json!({"type":"audioBegin","id":ID,"bytes":3200})).unwrap();assert!(s.accept(event).is_err());}
 }
 #[test] fn mode_identity_and_playback_are_exclusive(){let mut s=recording();assert!(s.command(&json!({"type":"speak","id":ID,"text":"synthetic"})).is_err());let mut s=Stream::default();s.command(&json!({"type":"speak","id":ID,"text":"synthetic"})).unwrap();assert!(s.accept(json!({"type":"recording","id":ID})).is_err());s.accept(json!({"type":"playbackEnded","id":ID,"playbackId":ID})).unwrap();assert!(s.id.is_none());}
}
