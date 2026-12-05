//! Transfer only complete validated native PCM; never project samples to renderer.
use crate::{request_protocol::{Request,Reply,identity},voice_stream::Audio};
pub fn upload(audio:Audio,dictation:bool,mut send:impl FnMut(Request)->Result<Reply,String>)->Result<Reply,String>{
 if audio.mode!=if dictation{"dictation"}else{"conversation"}||!identity(&audio.id)||audio.index>=8||(!dictation&&audio.index!=0)||audio.chunks.is_empty()||audio.chunks.len()>47{return Err("invalid native upload".into())}
 let begin=if dictation{Request::Dictationbegin{id:audio.id,index:audio.index,bytes:audio.bytes}}else{Request::Audiobegin{bytes:audio.bytes}};
 if !begin.valid(){return Err("invalid native upload".into())}
 // Revalidate shape before opening Node request. PCM validity already checked at
 // stream admission, but defensive validation prevents partial invalid uploads.
 let mut offset=0;
 for (position,data) in &audio.chunks {
  let command=Request::Audiochunk{request:1,offset:*position,data:data.clone()};
  if *position!=offset||!command.valid(){return Err("invalid native upload".into())}
  offset+=(data.len()/4*3-data.bytes().rev().take_while(|b|*b==b'=').count()) as u64;
 }
 if offset!=audio.bytes{return Err("incomplete native upload".into())}
 let begun=send(begin)?;
 if begun.event.is_some(){return Err("native upload unexpected event".into())}
 let request=begun.active_request.ok_or("native upload not admitted")?;
 for (offset,data) in audio.chunks {
  let reply=send(Request::Audiochunk{request,offset,data})?;
  if reply.active_request!=Some(request)||reply.event.is_some(){return Err("native upload ownership changed".into())}
 }
 // Commit receipt is not ASR completion; normal poll/DOM commit/ACK still owns it.
 send(Request::Audiocommit{request})
}
#[cfg(test)] mod tests {
 use super::*;
 fn audio()->Audio{Audio{mode:"conversation".into(),id:"aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee".into(),index:0,bytes:3200,chunks:vec![(0,"AAAA".repeat(1066)+"AAA=")]}}
 fn receipt()->Reply{Reply{session:"aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee".into(),sequence:1,phase:"ready".into(),active_request:Some(7),completion:None,queued:0,event:None}}
 #[test] fn complete_segment_uses_admitted_request_not_business_uuid(){
  for dictation in [false,true]{let mut sent=vec![];{let mut segment=audio();segment.mode=if dictation{"dictation"}else{"conversation"}.into();upload(segment,dictation,|command|{sent.push(serde_json::to_value(command).unwrap());Ok(receipt())}).unwrap();}
   assert_eq!(sent.len(),3);assert_eq!(sent[0]["bytes"],3200);assert_eq!(sent[0]["type"],if dictation{"dictationbegin"}else{"audiobegin"});assert_eq!(sent[1]["request"],7);assert_eq!(sent[2]["type"],"audiocommit");}
 }
 #[test] fn rejects_incomplete_audio_before_begin_and_does_not_retry_transport_failure(){let mut bad=audio();bad.bytes=6400;assert!(upload(bad,false,|_|panic!("must not send")).is_err());let mut calls=0;assert!(upload(audio(),false,|_|{calls+=1;Err("synthetic transport failure".into())}).is_err());assert_eq!(calls,1);}
 #[test] fn foreign_chunk_owner_never_commits(){let mut calls=0;assert!(upload(audio(),false,|_|{calls+=1;let mut reply=receipt();if calls==2{reply.active_request=Some(8)}Ok(reply)}).is_err());assert_eq!(calls,2);}
}
