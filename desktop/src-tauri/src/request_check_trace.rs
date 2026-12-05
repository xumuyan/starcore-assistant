//! Self-check-only bounded native boundary evidence. No payloads or identifiers.
use std::collections::VecDeque;
use crate::request_protocol::{Request, Reply};
#[derive(Clone, Copy)]
pub enum Kind { Configuredictation, Dictationprepare, Dictationbegin, Dictationfinish, Dictationstop, Configureaudio, Audiobegin, Audiochunk, Audiocommit, Open, Text, Poll, History, Historydetail, Clearhistory, Inventory, Storage, Restore, Recover, Enable, Disable, Ack, Cancel }
impl Kind {
    pub fn of(request: &Request) -> Self { match request {
        Request::Configuredictation {..} => Self::Configuredictation,
        Request::Dictationprepare {..} => Self::Dictationprepare,
        Request::Dictationbegin {..} => Self::Dictationbegin,
        Request::Dictationfinish {..} => Self::Dictationfinish,
        Request::Dictationstop {..} => Self::Dictationstop,

        Request::Configureaudio {..} => Self::Configureaudio, Request::Audiobegin {..} => Self::Audiobegin, Request::Audiochunk {..} => Self::Audiochunk, Request::Audiocommit {..} => Self::Audiocommit,
        Request::Historydetail {..} => Self::Historydetail,
        Request::Clearhistory {..} => Self::Clearhistory,
        Request::Text {..} => Self::Text, Request::Poll {} => Self::Poll,
        Request::Inventory {} => Self::Inventory, Request::History {..} => Self::History, Request::Storage {} => Self::Storage,
        Request::Restore {..} => Self::Restore, Request::Recover {..} => Self::Recover,
        Request::Configure {enabled:true,..} => Self::Enable,
        Request::Configure {enabled:false,..} => Self::Disable,
        Request::Ack {..} => Self::Ack, Request::Cancel {..} => Self::Cancel,
    }}
    fn word(self) -> &'static str { match self { Self::Configuredictation=>"configuredictation", Self::Dictationprepare=>"dictationprepare", Self::Dictationbegin=>"dictationbegin", Self::Dictationfinish=>"dictationfinish", Self::Dictationstop=>"dictationstop", Self::Configureaudio=>"configureaudio", Self::Audiobegin=>"audiobegin", Self::Audiochunk=>"audiochunk", Self::Audiocommit=>"audiocommit", Self::Historydetail=>"historydetail",Self::Clearhistory=>"clearhistory",Self::Open=>"open",Self::Text=>"text",Self::Poll=>"poll",Self::History=>"history",Self::Inventory=>"inventory",Self::Storage=>"storage",Self::Restore=>"restore",Self::Recover=>"recover",Self::Enable=>"enable",Self::Disable=>"disable",Self::Ack=>"ack",Self::Cancel=>"cancel" } }
}
#[derive(Clone, Copy)]
pub enum Boundary { Enter, Worker, Paced, Locked, Written, Received, Validated, Retiring, Retired, Returned, Failed }
impl Boundary { fn word(self)-> &'static str { match self {Self::Enter=>"enter",Self::Worker=>"worker",Self::Paced=>"paced",Self::Locked=>"locked",Self::Written=>"written",Self::Received=>"received",Self::Validated=>"validated",Self::Retiring=>"retiring",Self::Retired=>"retired",Self::Returned=>"returned",Self::Failed=>"failed"} } }
#[derive(Default)]
pub struct Trace { entries: VecDeque<(Kind, Boundary, u8)> }
impl Trace {
    pub fn record(&mut self, kind: Kind, boundary: Boundary, reply: Option<&Reply>) {
        // Four Boolean bits only: active, queue nonempty, delivered event, completion.
        let bits = reply.map_or(0, |r| u8::from(r.active_request.is_some()) | (u8::from(r.queued != 0)<<1) | (u8::from(r.event.is_some())<<2) | (u8::from(r.completion.is_some())<<3));
        if self.entries.len() == 16 { self.entries.pop_front(); }
        self.entries.push_back((kind,boundary,bits));
    }
    pub fn markers(&self) -> Vec<String> { self.entries.iter().map(|(k,b,bits)| format!("T1_REQUEST_BOUNDARY {} {} {:04b}",k.word(),b.word(),bits)).collect() }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn audio_trace_never_contains_models_or_pcm() {
        let mut trace=Trace::default();
        for request in [Request::Configureaudio{enabled:true,model_path:"/private/synthetic.gguf".into()}, Request::Audiobegin{bytes:3200}, Request::Audiochunk{request:1,offset:0,data:"private-pcm".into()},Request::Audiocommit{request:1}] {
            trace.record(Kind::of(&request),Boundary::Enter,None);
        }
        assert_eq!(trace.markers(),vec!["T1_REQUEST_BOUNDARY configureaudio enter 0000","T1_REQUEST_BOUNDARY audiobegin enter 0000","T1_REQUEST_BOUNDARY audiochunk enter 0000","T1_REQUEST_BOUNDARY audiocommit enter 0000"]);
    }
    #[test] fn ring_retains_only_last_sixteen_fixed_records() {
        let mut trace=Trace::default();trace.record(Kind::Open,Boundary::Enter,None);
        for _ in 0..17 {trace.record(Kind::Poll,Boundary::Worker,None);}
        assert_eq!(trace.markers(),vec!["T1_REQUEST_BOUNDARY poll worker 0000";16]);
    }
    #[test] fn payloads_and_identity_never_enter_trace() {
        let mut trace=Trace::default();let request=Request::Configure{enabled:false,key:"private".into(),model:"private".into()};
        let reply=Reply{session:"private".into(),sequence:991,phase:"private".into(),active_request:Some(991),completion:None,queued:32,event:None};
        trace.record(Kind::of(&request),Boundary::Returned,Some(&reply));
        trace.record(Kind::Ack,Boundary::Failed,None);
        assert_eq!(trace.markers(),vec!["T1_REQUEST_BOUNDARY disable returned 0011","T1_REQUEST_BOUNDARY ack failed 0000"]);
    }
    #[test] fn clear_trace_never_records_session_confirmation() {
        let mut trace=Trace::default();
        trace.record(Kind::of(&Request::Clearhistory{id:"service-Secret".into(),confirmed:true}),Boundary::Enter,None);
        assert_eq!(trace.markers(),vec!["T1_REQUEST_BOUNDARY clearhistory enter 0000"]);
    }

}
