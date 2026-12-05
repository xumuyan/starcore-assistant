//! Typed isolated requests. Configuration credentials never appear in replies.
use serde::{Deserialize, Serialize};
const MAX_SAFE: u64 = 9_007_199_254_740_991;
pub fn identity(value: &str) -> bool {
    value.len() == 36 && value.bytes().enumerate().all(|(i, c)| {
        if [8, 13, 18, 23].contains(&i) { c == b'-' } else { c.is_ascii_hexdigit() && !c.is_ascii_uppercase() }
    })
}
fn retained_id(id: &str) -> bool {
    id.len() == 14 && id.starts_with("service-") && id[8..].bytes().all(|c| c.is_ascii_alphanumeric())
}
// Decode at most one 32KiB slice. Canonical padding is checked before use.
fn valid_pcm_chunk(data: &str, offset: u64) -> bool {
    let input = data.as_bytes();
    if input.is_empty() || input.len() > 43692 || input.len() % 4 != 0 { return false; }
    let digit = |c:u8| -> Option<u32> { match c { b'A'..=b'Z'=>Some((c-b'A') as u32), b'a'..=b'z'=>Some((c-b'a'+26) as u32), b'0'..=b'9'=>Some((c-b'0'+52) as u32), b'+'=>Some(62), b'/'=>Some(63), _=>None } };
    let mut bytes=Vec::with_capacity(32768);
    for (i, group) in input.chunks_exact(4).enumerate() {
        let (Some(a),Some(b))=(digit(group[0]),digit(group[1])) else { return false; };
        let last=(i+1)*4==input.len();
        let c=if group[2]==b'=' { if !last || group[3]!=b'=' || b & 15 != 0 {return false;} 0 } else { let Some(v)=digit(group[2]) else {return false;}; v };
        let d=if group[3]==b'=' {if !last || (group[2]!=b'=' && c & 3 != 0) {return false;} 0} else {let Some(v)=digit(group[3]) else {return false;}; v};
        let word=(a<<18)|(b<<12)|(c<<6)|d;
        bytes.push((word>>16) as u8);
        if group[2]!=b'=' {bytes.push((word>>8) as u8);}
        if group[3]!=b'=' {bytes.push(word as u8);}
    }
    bytes.len() >= 4 && bytes.len() <= 32768 && bytes.len()%4==0 && offset + bytes.len() as u64 <=1536000
        && bytes.chunks_exact(4).all(|b| {let v=f32::from_le_bytes([b[0],b[1],b[2],b[3]]);v.is_finite() && v.abs()<=2.0})
}
#[derive(Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase", deny_unknown_fields)]
pub enum Request {
    Configuredictation { enabled: bool }, Dictationprepare { id: String },
    Dictationbegin { id: String, index: u64, bytes: u64 }, Dictationfinish { id: String, count: u64 }, Dictationstop {},
    Text { text: String }, Poll {},
    Configureaudio { enabled: bool, #[serde(rename = "modelPath")] model_path: String },
    Audiobegin { bytes: u64 }, Audiochunk { request: u64, offset: u64, data: String }, Audiocommit { request: u64 },
    History { before: u64, #[serde(default, skip_serializing_if = "Option::is_none")] query: Option<String> },
    Historydetail { row: u64, offset: u64 },
    Clearhistory { id: String, confirmed: bool },
    Inventory {}, Storage {}, Restore { id: String }, Recover { id: String },
    Configure { enabled: bool, key: String, model: String },
    Ack { request: u64, revision: u64 }, Cancel { request: u64 },
}
impl Request {
    pub fn valid(&self) -> bool {
        let positive = |n: u64| n > 0 && n <= MAX_SAFE;
        match self {
            Self::Configuredictation {..} | Self::Dictationstop {} => true,
            Self::Dictationprepare { id } => identity(id),
            Self::Dictationbegin { id, index, bytes } => identity(id) && *index < 8 && (3200..=1536000).contains(bytes) && bytes % 4 == 0,
            Self::Dictationfinish { id, count } => identity(id) && (1..=8).contains(count),
            Self::Configureaudio { enabled, model_path } => if *enabled {
                model_path.encode_utf16().count() <= 4096 && std::path::Path::new(model_path).is_absolute()
                    && !model_path.chars().any(|c| c <= '\u{1f}' || c == '\u{7f}')
            } else { model_path.is_empty() },
            Self::Audiobegin { bytes } => (3200..=1536000).contains(bytes) && bytes % 4 == 0,
            Self::Audiochunk { request, offset, data } => positive(*request) && *offset < 1536000 && offset % 4 == 0 && valid_pcm_chunk(data, *offset),
            Self::Audiocommit { request } => positive(*request),
            Self::Text { text } => !text.trim().is_empty() && text.encode_utf16().count() <= 8000 && text.len() <= 24_000,
            Self::Configure { enabled, key, model } => {
                let key_valid = if *enabled { !key.is_empty() && key.len() <= 4096 && key.bytes().all(|c| (0x21..=0x7e).contains(&c)) } else { key.is_empty() };
                key_valid && !model.is_empty() && model.len() <= 100 && model.bytes().all(|c| c.is_ascii_alphanumeric() || b"._:/-".contains(&c))
            }
            Self::Historydetail { row, offset } => positive(*row) && *offset <= 262144 && offset % 1000 == 0,
            Self::Clearhistory { id, confirmed } => *confirmed && retained_id(id),
            Self::Storage {} | Self::Inventory {} => true,
            Self::Restore { id } | Self::Recover { id } => retained_id(id),
            Self::History { before, query } => positive(*before) && query.as_ref().is_none_or(|q| q.encode_utf16().count() <= 200 && !q.chars().any(|c| c <= '\u{1f}' || c == '\u{7f}')),
            Self::Poll {} => true,
            Self::Ack { request, revision } => positive(*request) && positive(*revision),
            Self::Cancel { request } => positive(*request),
        }
    }
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Completion { pub request: u64, pub outcome: Outcome }
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Outcome { Completed, Cancelled, Failed }
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct HistoryMessage { pub id: u64, pub role: String, pub content: String, pub truncated: bool }
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct InventoryCandidate { pub id: String, pub layout: String, pub authenticated: bool }
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct HistoryDetail { pub row: u64, pub offset: u64, pub total: u64, pub role: String, pub content: String, pub next: Option<u64> }
impl HistoryDetail {
    fn valid(&self) -> bool {
        self.row > 0 && self.row <= MAX_SAFE && self.offset <= 262144 && self.offset % 1000 == 0
            && self.total <= 262144 && (self.offset == 0 || self.offset < self.total)
            && matches!(self.role.as_str(), "user" | "assistant")
            && self.content.chars().count() as u64 == 1000.min(self.total.saturating_sub(self.offset))
            && self.next == if self.offset + 1000 < self.total { Some(self.offset + 1000) } else { None }
    }
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Event {
    pub session: String, pub request: u64, pub revision: u64,
    #[serde(skip_serializing_if = "Option::is_none")] pub text: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub detail: Option<HistoryDetail>,
    #[serde(skip_serializing_if = "Option::is_none")] pub candidates: Option<Vec<InventoryCandidate>>,
    #[serde(skip_serializing_if = "Option::is_none")] pub authenticated: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")] pub id: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub messages: Option<Vec<HistoryMessage>>,
    #[serde(skip_serializing_if = "Option::is_none")] pub before: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")] pub query: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub next: Option<u64>,
    #[serde(rename = "type")] pub kind: String,
    #[serde(skip_serializing_if = "Option::is_none")] pub role: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub content: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")] pub code: Option<String>,
}
#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Reply {
    pub session: String, pub sequence: u64, pub phase: String,
    pub active_request: Option<u64>, pub completion: Option<Completion>,
    pub queued: usize, pub event: Option<Event>,
}
impl Reply {
    pub fn valid(&self, session: &str, sequence: u64) -> bool {
        let positive = |n: u64| n > 0 && n <= MAX_SAFE;
        if self.session != session || self.sequence != sequence || self.phase != "ready" || self.queued > 32
            || self.active_request.is_some_and(|n| !positive(n))
            || self.completion.as_ref().is_some_and(|v| !positive(v.request)) { return false; }
        if let Some(event) = &self.event {
            if self.queued == 0 || event.session != session || !positive(event.request) || !positive(event.revision) { return false; }
            if event.kind.starts_with("dictation") {
                if !event.id.as_deref().is_some_and(identity) || event.detail.is_some() || event.candidates.is_some() || event.authenticated.is_some() || event.messages.is_some() || event.before.is_some() || event.query.is_some() || event.next.is_some() || event.role.is_some() || event.content.is_some() { return false; }
                return match event.kind.as_str() {
                    "dictationReady" => event.text.is_none() && event.name.is_none() && event.code.is_none(),
                    "dictationState" => event.text.is_none() && event.code.is_none() && matches!(event.name.as_deref(), Some("loading" | "recording" | "transcribing" | "polishing" | "cancelled")),
                    "dictationResult" => event.name.is_none() && event.code.is_none() && event.text.as_ref().is_some_and(|s| s.encode_utf16().count() <= 8000 && s.len() <= 24000),
                    "dictationError" => event.text.is_none() && event.name.is_none() && event.code.as_deref() == Some("dictation-error"),
                    "dictationNotice" => event.text.is_none() && event.name.is_none() && event.code.as_deref() == Some("dictation-notice"),
                    _ => false,
                };
            }
            if event.text.is_some() { return false; }
            if event.kind == "historydetail" {
                return event.detail.as_ref().is_some_and(HistoryDetail::valid) && event.candidates.is_none() && event.authenticated.is_none() && event.id.is_none() && event.messages.is_none() && event.before.is_none() && event.query.is_none() && event.next.is_none() && event.role.is_none() && event.content.is_none() && event.name.is_none() && event.code.is_none();
            }
            if event.detail.is_some() { return false; }
            if event.kind != "history" && event.query.is_some() { return false; }
            if event.kind == "inventory" {
                if event.authenticated != Some(false) || event.id.is_some() || event.messages.is_some() || event.before.is_some() || event.next.is_some() || event.role.is_some() || event.content.is_some() || event.name.is_some() || event.code.is_some() { return false; }
                let Some(rows) = &event.candidates else { return false; };
                if rows.len() > 64 { return false; }
                let mut previous = "";
                for row in rows {
                    if !retained_id(&row.id) || row.id.as_str() <= previous || row.authenticated || !matches!(row.layout.as_str(), "database" | "journal" | "wal" | "unsupported" | "unavailable") { return false; }
                    previous = &row.id;
                }
                return true;
            }
            if event.candidates.is_some() || event.authenticated.is_some() { return false; }
            if event.kind == "storage" {
                return event.id.as_deref().is_some_and(retained_id) && event.messages.is_none() && event.before.is_none() && event.next.is_none() && event.role.is_none() && event.content.is_none() && event.name.is_none() && event.code.is_none();
            }
            if event.id.is_some() { return false; }
            if event.kind == "history" {
                if event.role.is_some() || event.content.is_some() || event.name.is_some() || event.code.is_some() { return false; }
                let Some(before) = event.before else { return false; };
                let Some(rows) = &event.messages else { return false; };
                if !positive(before) || rows.len() > 4 { return false; }
                let mut previous = 0;
                for row in rows {
                    if !positive(row.id) || row.id <= previous || row.id >= before || !matches!(row.role.as_str(), "user" | "assistant") || row.content.chars().count() > 1000 { return false; }
                    previous = row.id;
                }
                if let Some(query) = &event.query {
                    if query.is_empty() || query.encode_utf16().count() > 200 || query.chars().any(|c| c <= '\u{1f}' || c == '\u{7f}') { return false; }
                    return event.next.is_none_or(|next| positive(next) && next < before && rows.first().is_none_or(|row| next <= row.id));
                }
                return event.next.is_none() || (rows.len() == 4 && event.next == rows.first().map(|row| row.id));
            }
            if event.messages.is_some() || event.before.is_some() || event.next.is_some() { return false; }
            return match event.kind.as_str() {
                "message" => matches!(event.role.as_deref(), Some("user" | "assistant")) && event.content.as_ref().is_some_and(|s| s.len() <= 32_768) && event.name.is_none() && event.code.is_none(),
                "state" => event.name.as_ref().is_some_and(|s| s.len() <= 128) && event.content.is_none() && event.role.is_none() && event.code.is_none(),
                "error" => event.code.as_deref() == Some("service-error") && event.content.is_none() && event.role.is_none() && event.name.is_none(),
                _ => false,
            };
        }
        true
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn dictation_requests_and_events_are_closed_and_bounded() {
        use serde_json::json;
        let id="11111111-1111-4111-8111-111111111111";
        let valid=|v| serde_json::from_value::<Request>(v).is_ok_and(|r| r.valid());
        for v in [json!({"type":"configuredictation","enabled":true}),json!({"type":"dictationprepare","id":id}),json!({"type":"dictationbegin","id":id,"index":7,"bytes":1536000}),json!({"type":"dictationfinish","id":id,"count":8}),json!({"type":"dictationstop"})] { assert!(valid(v)); }
        for v in [json!({"type":"dictationprepare","id":"bad"}),json!({"type":"dictationprepare","id":id,"path":"secret"}),json!({"type":"configuredictation","enabled":1}),json!({"type":"dictationbegin","id":id,"index":8,"bytes":3200}),json!({"type":"dictationfinish","id":id,"count":0}),json!({"type":"dictationstop","id":id})] { assert!(!valid(v)); }
        let check=|event| serde_json::from_value::<Reply>(json!({"session":"s","sequence":1,"phase":"ready","activeRequest":1,"completion":null,"queued":1,"event":event})).is_ok_and(|r|r.valid("s",1));
        let base=json!({"session":"s","request":1,"revision":1,"type":"dictationResult","id":id,"text":"合成听写"});
        assert!(check(base.clone()));
        for field in ["role","content","message","path","name","code"] { let mut v=base.clone();v[field]=json!("secret"); assert!(!check(v)); }
        let mut v=base.clone();v["text"]=json!("🙂".repeat(4001));assert!(!check(v));
        let mut v=base.clone();v["id"]=json!("bad");assert!(!check(v));
        for (kind,field,value) in [("dictationReady","none",""),("dictationState","name","recording"),("dictationError","code","dictation-error"),("dictationNotice","code","dictation-notice")] {
            let mut v=base.clone();v.as_object_mut().unwrap().remove("text");v["type"]=json!(kind);if field!="none" {v[field]=json!(value);}assert!(check(v));
        }
        let mut v=base;v["type"]=json!("state");v["name"]=json!("idle");v.as_object_mut().unwrap().remove("id");assert!(!check(v));
    }
    #[test] fn history_payload_is_bounded_ordered_and_exclusive() {
        assert!(Request::History { before: MAX_SAFE, query: None }.valid());
        assert!(!Request::History { before: 0, query: None }.valid());
        let mut reply: Reply = serde_json::from_str(r#"{"session":"s","sequence":1,"phase":"ready","activeRequest":null,"completion":null,"queued":1,"event":{"session":"s","request":1,"revision":1,"type":"history","before":10,"next":null,"messages":[{"id":1,"role":"user","content":"synthetic","truncated":false}]}}"#).unwrap();
        assert!(reply.valid("s",1));
        reply.event.as_mut().unwrap().next = Some(1); assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().next = None;
        reply.event.as_mut().unwrap().messages.as_mut().unwrap()[0].id = 10; assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().messages.as_mut().unwrap()[0].id = 1;
        reply.event.as_mut().unwrap().messages.as_mut().unwrap()[0].content = "x".repeat(1001); assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().messages.as_mut().unwrap()[0].content = "synthetic".into();
        reply.event.as_mut().unwrap().kind = "message".into(); assert!(!reply.valid("s",1));
    }
    #[test] fn only_bounded_typed_requests_and_explicit_events() {
        for raw in [r#"{"type":"poll","path":"x"}"#, r#"{"type":"exec"}"#, r#"{"type":"ack","request":-1,"revision":1}"#] {
            assert!(serde_json::from_str::<Request>(raw).is_err());
        }
        assert!(!Request::Text { text: " ".into() }.valid());
        assert!(!Request::Text { text: "😀".repeat(4001) }.valid());
        assert!(!Request::Cancel { request: MAX_SAFE + 1 }.valid());
        for (enabled, key, model, valid) in [(true,"synthetic","model",true),(false,"","model",true),(false,"synthetic","model",false),(true,"bad\nkey","model",false),(true,"synthetic","bad model",false)] {
            assert_eq!(Request::Configure { enabled, key: key.into(), model: model.into() }.valid(), valid);
        }
        assert!(identity("00000000-0000-4000-8000-000000000000"));
        assert!(!identity("00000000-0000-4000-8000-00000000000G"));
        let mut reply: Reply = serde_json::from_str(r#"{"session":"s","sequence":1,"phase":"ready","activeRequest":null,"completion":null,"queued":1,"event":{"session":"s","request":1,"revision":1,"type":"error","code":"service-error"}}"#).unwrap();
        assert!(reply.valid("s", 1)); assert!(!reply.valid("old", 1)); assert!(!reply.valid("s", 2));
        reply.event.as_mut().unwrap().content = Some("unexpected".into()); assert!(!reply.valid("s", 1));
    }
}

#[cfg(test)]
mod restoration_tests {
    use super::*;
    #[test] fn explicit_storage_commands_and_events_reject_paths_and_mixed_payloads() {
        assert!(Request::Storage {}.valid());
        assert!(serde_json::from_str::<Request>(r#"{"type":"recover","id":"service-AbC123","path":"x"}"#).is_err());
        for (id, valid) in [("service-AbC123", true), ("service-AbC12\n", false), ("../service-AbC123", false), ("latest", false), ("service-中文", false)] {
            assert_eq!(Request::Restore { id: id.into() }.valid(), valid);
            assert_eq!(Request::Recover { id: id.into() }.valid(), valid);
        }
        assert!(serde_json::from_str::<Request>(r#"{"type":"storage","id":"service-AbC123"}"#).is_err());
        let mut reply: Reply = serde_json::from_str(r#"{"session":"s","sequence":1,"phase":"ready","activeRequest":null,"completion":null,"queued":1,"event":{"session":"s","request":1,"revision":1,"type":"storage","id":"service-AbC123"}}"#).unwrap();
        assert!(reply.valid("s",1));
        reply.event.as_mut().unwrap().content = Some("unexpected".into()); assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().content = None;
        reply.event.as_mut().unwrap().kind = "state".into(); assert!(!reply.valid("s",1));
    }
}

#[cfg(test)]
mod inventory_tests {
    use super::*;
    #[test] fn inventory_is_bounded_untrusted_and_exclusive() {
        assert!(Request::Inventory {}.valid());
        assert!(serde_json::from_str::<Request>(r#"{"type":"inventory","root":"private"}"#).is_err());
        let raw = r#"{"session":"s","sequence":1,"phase":"ready","activeRequest":null,"completion":null,"queued":1,"event":{"session":"s","request":1,"revision":1,"type":"inventory","authenticated":false,"candidates":[{"id":"service-Abc123","layout":"database","authenticated":false}]}}"#;
        let reply: Reply=serde_json::from_str(raw).unwrap();assert!(reply.valid("s",1));
        for (from,to) in [("\"authenticated\":false","\"authenticated\":true"),("service-Abc123","../escape"),("database","ready"),("\"type\":\"inventory\"","\"type\":\"storage\"")] {
            let r:Reply=serde_json::from_str(&raw.replace(from,to)).unwrap();assert!(!r.valid("s",1));
        }
        let mut r:Reply=serde_json::from_str(raw).unwrap();r.event.as_mut().unwrap().candidates=Some((0..65).map(|i|InventoryCandidate{id:format!("service-{i:06}"),layout:"database".into(),authenticated:false}).collect());assert!(!r.valid("s",1));
        r.event.as_mut().unwrap().candidates.as_mut().unwrap().pop();assert!(r.valid("s",1));
        r.event.as_mut().unwrap().candidates.as_mut().unwrap()[1].id="service-000000".into();assert!(!r.valid("s",1));
        let mut r:Reply=serde_json::from_str(raw).unwrap();r.event.as_mut().unwrap().content=Some("private".into());assert!(!r.valid("s",1));
        assert!(serde_json::from_str::<Reply>(&raw.replace("\"layout\":\"database\"","\"path\":\"private\",\"layout\":\"database\"")).is_err());
    }
}

#[cfg(test)]
mod search_tests {
    use super::*;
    #[test] fn search_query_and_sparse_cursor_are_bounded_and_exclusive() {
        for (query, valid) in [("".to_string(), true), ("合成🙂".into(), true), ("x".repeat(201), false), ("bad\n".into(), false), ("🙂".repeat(101), false)] {
            assert_eq!(Request::History { before: MAX_SAFE, query: Some(query) }.valid(), valid);
        }
        let raw = r#"{"session":"s","sequence":1,"phase":"ready","activeRequest":null,"completion":null,"queued":1,"event":{"session":"s","request":1,"revision":1,"type":"history","query":"synthetic","before":100,"next":36,"messages":[]}}"#;
        let mut reply: Reply = serde_json::from_str(raw).unwrap();
        assert!(reply.valid("s",1));
        reply.event.as_mut().unwrap().next = Some(100); assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().next = Some(36);
        reply.event.as_mut().unwrap().query = None; assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().query = Some("synthetic".into());
        reply.event.as_mut().unwrap().kind = "state".into(); assert!(!reply.valid("s",1));
    }
    #[test] fn clear_requires_exact_confirmation_and_bounded_id() {
        for (raw, valid) in [
            (r#"{"type":"clearhistory","id":"service-Ab1234","confirmed":true}"#,true),
            (r#"{"type":"clearhistory","id":"service-Ab1234","confirmed":false}"#,false),
            (r#"{"type":"clearhistory","id":"../production","confirmed":true}"#,false),
        ] { let command: Request = serde_json::from_str(raw).unwrap(); assert_eq!(command.valid(),valid); }
        for raw in [r#"{"type":"clearhistory","id":"service-Ab1234"}"#,r#"{"type":"clearhistory","id":"service-Ab1234","confirmed":"true"}"#,r#"{"type":"clearhistory","id":"service-Ab1234","confirmed":true,"path":"x"}"#] {
            assert!(serde_json::from_str::<Request>(raw).is_err());
        }
    }

}

#[cfg(test)]
mod detail_tests {
    use super::*;
    #[test] fn detail_cursor_and_exclusive_chunk_are_bounded() {
        assert!(Request::Historydetail{row:1,offset:1000}.valid());
        for (row,offset) in [(0,0),(1,1),(1,263000),(MAX_SAFE+1,0)] {assert!(!Request::Historydetail{row,offset}.valid());}
        assert!(serde_json::from_str::<Request>(r#"{"type":"historydetail","row":1,"offset":0,"path":"x"}"#).is_err());
        let raw=r#"{"session":"s","sequence":1,"phase":"ready","activeRequest":null,"completion":null,"queued":1,"event":{"session":"s","request":1,"revision":1,"type":"historydetail","detail":{"row":1,"offset":1000,"total":1001,"role":"user","content":"🙂","next":null}}}"#;
        let mut reply:Reply=serde_json::from_str(raw).unwrap();assert!(reply.valid("s",1));
        reply.event.as_mut().unwrap().detail.as_mut().unwrap().next=Some(2000);assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().detail.as_mut().unwrap().next=None;
        reply.event.as_mut().unwrap().query=Some("mixed".into());assert!(!reply.valid("s",1));
        reply.event.as_mut().unwrap().query=None;reply.event.as_mut().unwrap().kind="history".into();assert!(!reply.valid("s",1));
        assert!(serde_json::from_str::<Reply>(&raw.replace("\"row\":1","\"path\":\"private\",\"row\":1")).is_err());
    }
}

#[cfg(test)]
mod audio_tests {
    use super::*;
    fn valid(value: serde_json::Value) -> bool {
        serde_json::from_value::<Request>(value).is_ok_and(|request| request.valid())
    }
    #[test] fn audio_commands_are_bounded_and_closed() {
        use serde_json::json;
        for bytes in [3200, 32768, 1536000] { assert!(valid(json!({"type":"audiobegin","bytes":bytes}))); }
        for bytes in [0,3196,3201,1536004] { assert!(!valid(json!({"type":"audiobegin","bytes":bytes}))); }
        assert!(valid(json!({"type":"configureaudio","enabled":true,"modelPath":"/synthetic/model.gguf"})));
        assert!(valid(json!({"type":"configureaudio","enabled":false,"modelPath":""})));
        for path in ["", "relative", "/bad\npath"] { assert!(!valid(json!({"type":"configureaudio","enabled":true,"modelPath":path}))); }
        assert!(!valid(json!({"type":"configureaudio","enabled":false,"modelPath":"/model"})));
        assert!(!valid(json!({"type":"configureaudio","enabled":true,"modelPath":"/model","extra":true})));
        assert!(valid(json!({"type":"audiocommit","request":1})));
        for request in [0,MAX_SAFE+1] { assert!(!valid(json!({"type":"audiocommit","request":request}))); }
        assert!(!valid(json!({"type":"audiocommit","request":1,"data":"AAAA"})));
    }
    #[test] fn chunks_refuse_noncanonical_encoding_and_invalid_pcm() {
        use serde_json::json;
        let chunk=|data: String, offset:u64| json!({"type":"audiochunk","request":1,"offset":offset,"data":data});
        // 3200 zero bytes: 1066 complete groups then two zero bytes.
        let data=format!("{}AAA=","AAAA".repeat(1066));
        assert!(valid(chunk(data.clone(),0)));
        assert!(!valid(chunk(data.clone(),1)));
        assert!(!valid(chunk(data.clone(),1536000)));
        for bad in [format!("{data}\n"),format!("{}AAB=","AAAA".repeat(1066)),"AAAA".repeat(10924),"AAAA".into()] { assert!(!valid(chunk(bad,0))); }
        // NaN / infinity / 3.0 little endian followed by zeros.
        for prefix in ["AADAfwAA", "AACAfwAA", "AABAQAAA"] {
            let mut bad=data.clone(); bad.replace_range(..8,prefix); assert!(!valid(chunk(bad,0)));
        }
        let maximum=format!("{}AAA=","AAAA".repeat(10922));
        assert!(valid(chunk(maximum.clone(),0)));
        assert!(serde_json::to_string(&chunk(maximum,0)).unwrap().len()+100<65536);
    }
}
