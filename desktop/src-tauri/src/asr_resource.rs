//! Fixed ASR resource path; metadata checks are not publisher/source attestation.
use std::{os::unix::fs::{MetadataExt,PermissionsExt},path::{Path,PathBuf}};
pub fn bundled(exe:&Path)->Result<PathBuf,String>{
 let exe=exe.canonicalize().map_err(|_|"ASR executable unavailable")?;
 let macos=exe.parent().ok_or("ASR bundle missing")?;
 let contents=macos.parent().ok_or("ASR bundle missing")?;
 if macos.file_name()!=Some(std::ffi::OsStr::new("MacOS"))||contents.file_name()!=Some(std::ffi::OsStr::new("Contents"))||contents.parent().and_then(Path::extension)!=Some(std::ffi::OsStr::new("app")){return Err("ASR requires app bundle".into())}
 let root=contents.join("Resources/asr");
 for path in [contents.join("Resources"),root.clone()].into_iter().chain(["asr.mjs","koffi.node","libtranscribe.dylib","libggml.dylib","libggml-base.dylib","libggml-cpu.dylib","libggml-metal.dylib"].map(|n|root.join(n))){
  let m=std::fs::symlink_metadata(&path).map_err(|_|"ASR resource missing")?;
  if m.file_type().is_symlink()||m.uid()!=unsafe{libc::geteuid()}||m.permissions().mode()&0o022!=0{return Err("unsafe ASR resource".into())}
  if path==root||path==contents.join("Resources"){if !m.is_dir(){return Err("invalid ASR directory".into())}}
  else if !m.is_file()||m.len()==0||m.len()>32*1024*1024{return Err("invalid ASR file".into())}
 }
 Ok(root.join("asr.mjs"))
}
#[cfg(test)] mod tests{
 use super::*;
 #[test]fn fixed_resource_rejects_missing_links_and_writable_files(){
  let root=std::env::temp_dir().join(format!("moss-asr-resource-{}",std::process::id()));let contents=root.join("Probe.app/Contents");let macos=contents.join("MacOS");let dir=contents.join("Resources/asr");std::fs::create_dir_all(&macos).unwrap();std::fs::create_dir_all(&dir).unwrap();let exe=macos.join("probe");std::fs::write(&exe,b"fixture").unwrap();
  assert!(bundled(&exe).is_err());
  for name in ["asr.mjs","koffi.node","libtranscribe.dylib","libggml.dylib","libggml-base.dylib","libggml-cpu.dylib","libggml-metal.dylib"]{let p=dir.join(name);std::fs::write(&p,b"fixture").unwrap();std::fs::set_permissions(&p,std::fs::Permissions::from_mode(0o600)).unwrap();}
  assert_eq!(bundled(&exe).unwrap(),dir.join("asr.mjs"));let p=dir.join("koffi.node");std::fs::set_permissions(&p,std::fs::Permissions::from_mode(0o666)).unwrap();assert!(bundled(&exe).is_err());std::fs::remove_file(&p).unwrap();std::os::unix::fs::symlink(&exe,&p).unwrap();assert!(bundled(&exe).is_err());std::fs::remove_dir_all(root).unwrap();
 }
}
