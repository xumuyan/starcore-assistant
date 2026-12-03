//! Closed runtime metadata, not a signature or authority to choose executable paths.
use std::path::Path;

#[derive(serde::Deserialize, PartialEq, Debug)]
#[serde(deny_unknown_fields)]
struct Manifest {
    schema: u32,
    version: String,
    platform: String,
    arch: String,
    archive: String,
    #[serde(rename="archiveSha256")]
    archive_sha256: String,
    #[serde(rename="binarySha256")]
    binary_sha256: String,
    #[serde(rename="licenseSha256")]
    license_sha256: String,
    checksums: String,
    acceptance: String,
    installed: bool,
    #[serde(rename="signedByProduct")]
    signed_by_product: bool,
}
const EXPECTED: &str = r#"{"schema":1,"version":"24.15.0","platform":"darwin","arch":"arm64","archive":"node-v24.15.0-darwin-arm64.tar.xz","archiveSha256":"af5cfaeafe603aaf7599f287fd9d100bb41f16794f49788fa59dd3f25546930f","binarySha256":"3200fbd9f7fd4410426dd541e10d1ab829d3472f270d743c7fabd1696c03fe32","licenseSha256":"4573185d56580da2b890ba34a85a409257640f1c5632eade4300137266194d18","checksums":"https://nodejs.org/dist/v24.15.0/SHASUMS256.txt","acceptance":"offline-staged-only","installed":false,"signedByProduct":false}"#;
fn validate(bytes: &[u8]) -> Result<(),String> {
    if bytes.is_empty() || bytes.len()>4096 {return Err("runtime manifest size invalid".into());}
    // Deserialize directly into the struct: duplicate, unknown and missing fields
    // fail rather than being silently collapsed into a generic JSON map.
    let actual: Manifest=serde_json::from_slice(bytes).map_err(|_|"runtime manifest invalid")?;
    let expected: Manifest=serde_json::from_str(EXPECTED).map_err(|_|"runtime manifest policy invalid")?;
    if actual!=expected {return Err("runtime manifest mismatch".into());}
    Ok(())
}
#[cfg(all(target_os="macos",target_arch="aarch64"))]
pub fn verify(path: &Path) -> Result<(),String> {
    use std::{fs::OpenOptions,io::Read,os::unix::fs::OpenOptionsExt};
    let file=OpenOptions::new().read(true).custom_flags(libc::O_NOFOLLOW|libc::O_NONBLOCK|libc::O_CLOEXEC).open(path).map_err(|_|"runtime manifest unavailable")?;
    let meta=file.metadata().map_err(|_|"runtime manifest unavailable")?;
    if !meta.is_file() || meta.len()==0 || meta.len()>4096 {return Err("runtime manifest file invalid".into());}
    let mut bytes=Vec::with_capacity(meta.len() as usize);
    file.take(4097).read_to_end(&mut bytes).map_err(|_|"runtime manifest read failed")?;
    if bytes.len() as u64!=meta.len() {return Err("runtime manifest changed".into());}
    validate(&bytes)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn closed_schema_rejects_each_changed_field_and_duplicate_missing_extra_fields() {
        validate(EXPECTED.as_bytes()).unwrap();
        let expected:serde_json::Value=serde_json::from_str(EXPECTED).unwrap();
        for key in expected.as_object().unwrap().keys() {
            let mut changed=expected.clone();changed[key]=serde_json::Value::Null;
            assert!(validate(serde_json::to_string(&changed).unwrap().as_bytes()).is_err(),"{key}");
            let mut missing=expected.clone();missing.as_object_mut().unwrap().remove(key);
            assert!(validate(serde_json::to_string(&missing).unwrap().as_bytes()).is_err(),"{key}");
            let duplicate=format!("{{\"{}\":{},{}",key,expected[key],&EXPECTED[1..]);
            assert!(validate(duplicate.as_bytes()).is_err(),"{key}");
        }
        for invalid in [EXPECTED.replace("24.15.0","24.15.1"),EXPECTED.replace("offline-staged-only","release"),EXPECTED.replace("false","true"),EXPECTED.replace("arm64","x64"),EXPECTED.replace("\"schema\":1","\"schema\":1.0"),format!("{{\"extra\":false,{}",&EXPECTED[1..])] {assert!(validate(invalid.as_bytes()).is_err());}
        let reordered=serde_json::to_vec(&expected).unwrap();validate(&reordered).unwrap();
    }
    #[test] fn strict_json_utf8_and_byte_limit() {
        let mut padded=EXPECTED.as_bytes().to_vec();padded.resize(4096,b' ');validate(&padded).unwrap();padded.push(b' ');assert!(validate(&padded).is_err());
        for bytes in [b"".to_vec(),b"null".to_vec(),b"[]".to_vec(),format!("{EXPECTED}{{}}").into_bytes(),[vec![0xef,0xbb,0xbf],EXPECTED.as_bytes().to_vec()].concat(),EXPECTED.replace("24.15.0","\\ud800").into_bytes(),[EXPECTED.as_bytes().to_vec(),vec![0xff]].concat()] {assert!(validate(&bytes).is_err());}
    }
    #[cfg(all(target_os="macos",target_arch="aarch64"))]
    #[test] fn opened_file_reader_rejects_links_fifo_nonfiles_and_excess_before_decoding() {
        use std::{fs,os::unix::fs::symlink};
        let area=crate::isolation::tests::Area::new();let path=area.0.join("manifest.json");let target=area.0.join("source.json");
        fs::write(&target,EXPECTED).unwrap();symlink(&target,&path).unwrap();assert!(verify(&path).is_err());assert_eq!(fs::read(&target).unwrap(),EXPECTED.as_bytes());fs::remove_file(&path).unwrap();
        let mut padded=EXPECTED.as_bytes().to_vec();padded.resize(4096,b' ');fs::write(&path,&padded).unwrap();verify(&path).unwrap();padded.push(b' ');fs::write(&path,&padded).unwrap();assert!(verify(&path).is_err());
        fs::write(&path,[]).unwrap();assert!(verify(&path).is_err());assert!(verify(&area.0).is_err());fs::remove_file(&path).unwrap();
        let name=std::ffi::CString::new(path.as_os_str().as_encoded_bytes()).unwrap();assert_eq!(unsafe{libc::mkfifo(name.as_ptr(),0o600)},0);assert!(verify(&path).is_err());
    }
}
