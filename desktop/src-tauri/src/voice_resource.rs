//! Fixed bundled voice resource only. Resolving a path never starts capture.
use std::{os::unix::fs::{MetadataExt,PermissionsExt},path::{Path,PathBuf}};
pub fn bundled(executable:&Path)->Result<PathBuf,String>{
    let executable=executable.canonicalize().map_err(|_|"voice executable unavailable")?;
    let macos=executable.parent().ok_or("voice bundle missing")?;
    let contents=macos.parent().ok_or("voice bundle missing")?;
    let app=contents.parent().ok_or("voice bundle missing")?;
    if macos.file_name()!=Some(std::ffi::OsStr::new("MacOS")) || contents.file_name()!=Some(std::ffi::OsStr::new("Contents")) || app.extension()!=Some(std::ffi::OsStr::new("app")) {return Err("voice requires app bundle".into())}
    for relative in ["Resources","Resources/voice","Resources/voice/voice-helper"] {
        let meta=std::fs::symlink_metadata(contents.join(relative)).map_err(|_|"voice resource missing")?;
        if meta.file_type().is_symlink() || meta.uid()!=unsafe{libc::geteuid()} || meta.permissions().mode()&0o022!=0 {return Err("unsafe voice resource".into())}
        if relative.ends_with("voice-helper") {
            if !meta.is_file() || meta.len()==0 || meta.len()>16*1024*1024 || meta.permissions().mode()&0o111==0 {return Err("invalid voice executable".into())}
        }else if !meta.is_dir(){return Err("invalid voice directory".into())}
    }
    Ok(contents.join("Resources/voice/voice-helper"))
}
#[cfg(test)] mod tests {
 use super::*;
 #[test] fn fixed_bundle_resource_rejects_links_nonexecutables_and_writable_files(){
  let root=std::env::temp_dir().join(format!("moss-voice-resource-{}",std::process::id()));
  let contents=root.join("Probe.app/Contents");let macos=contents.join("MacOS");let voice=contents.join("Resources/voice");std::fs::create_dir_all(&macos).unwrap();std::fs::create_dir_all(&voice).unwrap();
  let exe=macos.join("probe");std::fs::write(&exe,b"synthetic").unwrap();let helper=voice.join("voice-helper");std::fs::write(&helper,b"synthetic").unwrap();
  std::fs::set_permissions(&helper,std::fs::Permissions::from_mode(0o700)).unwrap();assert_eq!(bundled(&exe).unwrap(),helper.canonicalize().unwrap());
  std::fs::set_permissions(&helper,std::fs::Permissions::from_mode(0o600)).unwrap();assert!(bundled(&exe).is_err());std::fs::set_permissions(&helper,std::fs::Permissions::from_mode(0o777)).unwrap();assert!(bundled(&exe).is_err());
  std::fs::remove_file(&helper).unwrap();std::os::unix::fs::symlink(&exe,&helper).unwrap();assert!(bundled(&exe).is_err());assert!(bundled(&exe.with_file_name("missing")).is_err());std::fs::remove_dir_all(root).unwrap();
 }
}
