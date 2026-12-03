//! Explicit debug-only package-relative runtime. No PATH lookup or release enablement.
use std::{ffi::OsStr, path::{Path, PathBuf}};

pub fn development_runtime() -> Result<PathBuf, String> {
    if !cfg!(debug_assertions) { return Err("bundled runtime not available".into()); }
    let bundled = std::env::var_os("MOSS_T1_BUNDLED");
    let external = std::env::var_os("MOSS_T1_NODE");
    select(bundled.as_deref(), external.as_deref(), || {
        let executable = std::env::current_exe().map_err(|_| "runtime executable unavailable")?;
        bundled_runtime(&executable)
    })
}
fn select(bundled: Option<&OsStr>, external: Option<&OsStr>, resolve: impl FnOnce() -> Result<PathBuf,String>) -> Result<PathBuf,String> {
    match (bundled, external) {
        (Some(value), None) if value == "1" => resolve(),
        (None, Some(value)) if !value.is_empty() => Ok(PathBuf::from(value)),
        (None, None) => Err("set MOSS_T1_NODE or MOSS_T1_BUNDLED to opt in for development".into()),
        _ => Err("ambiguous or invalid development runtime".into()),
    }
}
#[cfg(all(target_os="macos",target_arch="aarch64"))]
fn bundled_runtime(executable: &Path) -> Result<PathBuf,String> {
    let app = bundle_root(executable)?;
    crate::runtime_manifest::verify(&app.join("Contents/Resources/node-runtime/manifest.json"))?;
    let node = app.join("Contents/MacOS/node");
    pinned(&node, "3200fbd9f7fd4410426dd541e10d1ab829d3472f270d743c7fabd1696c03fe32", 128*1024*1024, true)?;
    pinned(&app.join("Contents/Resources/node-runtime/LICENSE"), "4573185d56580da2b890ba34a85a409257640f1c5632eade4300137266194d18", 1024*1024, false)?;
    crate::runtime_seal::verify(&app)?;
    // This is an integrity-only debug path. Product signature policy and release
    // selection remain blocked; hashes do not prevent same-account post-check swaps.
    Ok(node)
}
#[cfg(not(all(target_os="macos",target_arch="aarch64")))]
fn bundled_runtime(_: &Path) -> Result<PathBuf,String> { Err("bundled runtime platform unsupported".into()) }
#[cfg(all(target_os="macos",target_arch="aarch64"))]
fn bundle_root(executable: &Path) -> Result<PathBuf,String> {
    use std::fs::symlink_metadata;
    if !executable.is_absolute() || executable.file_name()!=Some(OsStr::new("moss-desktop-probe")) { return Err("runtime bundle layout invalid".into()); }
    let macos=executable.parent().ok_or("runtime bundle layout invalid")?;
    let contents=macos.parent().ok_or("runtime bundle layout invalid")?;
    let app=contents.parent().ok_or("runtime bundle layout invalid")?;
    if macos.file_name()!=Some(OsStr::new("MacOS")) || contents.file_name()!=Some(OsStr::new("Contents")) || app.extension()!=Some(OsStr::new("app")) {return Err("runtime bundle layout invalid".into());}
    for path in [app,contents,macos] {
        let stat=symlink_metadata(path).map_err(|_|"runtime bundle unavailable")?;
        if !stat.is_dir()||stat.file_type().is_symlink() {return Err("runtime bundle directory invalid".into());}
    }
    for path in [app.join("Contents/Resources"),app.join("Contents/Resources/node-runtime")] {
        let stat=symlink_metadata(path).map_err(|_|"runtime resources unavailable")?;
        if !stat.is_dir()||stat.file_type().is_symlink() {return Err("runtime resource directory invalid".into());}
    }
    Ok(app.to_path_buf())
}
#[cfg(all(target_os="macos",target_arch="aarch64"))]
fn pinned(path: &Path, expected: &str, maximum: u64, executable: bool) -> Result<(),String> {
    use std::{fs::OpenOptions, io::Read, os::unix::fs::{OpenOptionsExt,MetadataExt}};
    use sha2::{Digest,Sha256};
    let mut file=OpenOptions::new().read(true).custom_flags(libc::O_NOFOLLOW|libc::O_NONBLOCK|libc::O_CLOEXEC).open(path).map_err(|_|"runtime file unavailable")?;
    let meta=file.metadata().map_err(|_|"runtime file unavailable")?;
    if !meta.is_file()||meta.len()==0||meta.len()>maximum||(executable&&meta.mode()&0o111==0) {return Err("runtime file invalid".into());}
    let mut hash=Sha256::new();let mut bytes=[0u8;65536];let mut size=0u64;
    loop {
        let n=file.read(&mut bytes).map_err(|_|"runtime read failed")?;if n==0{break;}
        size+=n as u64;if size>meta.len(){return Err("runtime file changed".into());}hash.update(&bytes[..n]);
    }
    if size!=meta.len()||format!("{:x}",hash.finalize())!=expected {return Err("runtime integrity mismatch".into());}
    Ok(())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test] fn explicit_selection_never_falls_back_or_guesses() {
        assert!(select(None,None,||panic!("unrequested")).is_err());
        for value in ["", "0", "true"] {assert!(select(Some(OsStr::new(value)),None,||panic!("invalid")).is_err());}
        assert!(select(Some(OsStr::new("1")),Some(OsStr::new("/external")),||panic!("conflict")).is_err());
        assert_eq!(select(None,Some(OsStr::new("/external")),||panic!("external")).unwrap(),PathBuf::from("/external"));
        assert_eq!(select(Some(OsStr::new("1")),None,||Err("rejected".into())).unwrap_err(),"rejected");
        assert_eq!(select(Some(OsStr::new("1")),None,||Ok(PathBuf::from("/bundle/node"))).unwrap(),PathBuf::from("/bundle/node"));
    }
    #[cfg(all(target_os="macos",target_arch="aarch64"))]
    #[test] fn actual_pinned_runtime_read_observation() {
        let Some(path)=std::env::var_os("MOSS_RUNTIME_PIN_TEST") else { return; };
        let start=std::time::Instant::now();
        pinned(Path::new(&path),"3200fbd9f7fd4410426dd541e10d1ab829d3472f270d743c7fabd1696c03fe32",128*1024*1024,true).unwrap();
        println!("RUNTIME_PIN_ELAPSED_MS {}",start.elapsed().as_millis());
    }
    #[cfg(all(target_os="macos",target_arch="aarch64"))]
    #[test] fn pinned_reader_rejects_tamper_links_nonfiles_and_permissions() {
        use std::{fs,os::unix::fs::{symlink,PermissionsExt}};
        let area=crate::isolation::tests::Area::new();let path=area.0.join("node");
        fs::write(&path,b"abc").unwrap();fs::set_permissions(&path,fs::Permissions::from_mode(0o700)).unwrap();
        let hash="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
        pinned(&path,hash,3,true).unwrap();assert!(pinned(&path,hash,2,true).is_err());
        fs::set_permissions(&path,fs::Permissions::from_mode(0o600)).unwrap();assert!(pinned(&path,hash,3,true).is_err());pinned(&path,hash,3,false).unwrap();
        fs::write(&path,b"abd").unwrap();assert!(pinned(&path,hash,3,false).is_err());
        fs::write(&path,b"").unwrap();assert!(pinned(&path,hash,3,false).is_err());
        fs::remove_file(&path).unwrap();symlink("missing",&path).unwrap();assert!(pinned(&path,hash,3,false).is_err());
        assert!(pinned(&area.0,hash,3,false).is_err());
        fs::remove_file(&path).unwrap();let name=std::ffi::CString::new(path.as_os_str().as_encoded_bytes()).unwrap();assert_eq!(unsafe{libc::mkfifo(name.as_ptr(),0o600)},0);assert!(pinned(&path,hash,3,false).is_err());
    }
    #[cfg(all(target_os="macos",target_arch="aarch64"))]
    #[test] fn bundle_layout_is_fixed_and_rejects_internal_directory_links() {
        use std::{fs,os::unix::fs::symlink};let area=crate::isolation::tests::Area::new();let app=area.0.join("Probe.app");
        fs::create_dir_all(app.join("Contents/MacOS")).unwrap();fs::create_dir_all(app.join("Contents/Resources/node-runtime")).unwrap();
        let exe=app.join("Contents/MacOS/moss-desktop-probe");assert_eq!(bundle_root(&exe).unwrap(),app);
        assert!(bundle_root(Path::new("relative/Contents/MacOS/moss-desktop-probe")).is_err());assert!(bundle_root(&exe.with_file_name("other")).is_err());
        fs::remove_dir(app.join("Contents/Resources/node-runtime")).unwrap();symlink(&area.0,app.join("Contents/Resources/node-runtime")).unwrap();assert!(bundle_root(&exe).is_err());
    }
}
