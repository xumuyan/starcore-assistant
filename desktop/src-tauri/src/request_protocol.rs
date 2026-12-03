//! Typed isolated requests. Configuration credentials never appear in replies.
use serde::{Deserialize, Serialize};
const MAX_SAFE: u64 = 9_007_199_254_740_991;
pub fn identity(value: &str) -> bool {
    value.len() == 36 && value.bytes().enumerate().all(|(i, c)| {
        if [8, 13, 18, 23].contains(&i) { c == b'-' } else { c.is_ascii_hexdigit() && !c.is_ascii_uppercase() }
    })
}
#[derive(Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase", deny_unknown_fields)]
pub enum Request {
    Text { text: String }, Poll {},
    Configure { enabled: bool, key: String, model: String },
    Ack { request: u64, revision: u64 }, Cancel { request: u64 },
}
impl Request {
    pub fn valid(&self) -> bool {
        let positive = |n: u64| n > 0 && n <= MAX_SAFE;
        match self {
            Self::Text { text } => !text.trim().is_empty() && text.encode_utf16().count() <= 8000 && text.len() <= 24_000,
            Self::Configure { enabled, key, model } => {
                let key_valid = if *enabled { !key.is_empty() && key.len() <= 4096 && key.bytes().all(|c| (0x21..=0x7e).contains(&c)) } else { key.is_empty() };
                key_valid && !model.is_empty() && model.len() <= 100 && model.bytes().all(|c| c.is_ascii_alphanumeric() || b"._:/-".contains(&c))
            }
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
pub struct Event {
    pub session: String, pub request: u64, pub revision: u64,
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
