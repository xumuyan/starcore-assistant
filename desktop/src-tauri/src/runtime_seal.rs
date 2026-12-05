//! Local debug bundle integrity only. An ad-hoc seal is not publisher trust.
#[cfg(target_os="macos")]
mod macos {
    use std::{ffi::c_void, path::Path, ptr};
    type Ref = *const c_void;
    #[link(name="CoreFoundation", kind="framework")]
    extern "C" {
        fn CFURLCreateFromFileSystemRepresentation(allocator: Ref, bytes: *const u8, len: isize, directory: u8) -> Ref;
        fn CFStringCreateWithBytes(allocator: Ref, bytes: *const u8, len: isize, encoding: u32, external: u8) -> Ref;
        fn CFRelease(value: Ref);
    }
    #[link(name="Security", kind="framework")]
    extern "C" {
        fn SecStaticCodeCreateWithPath(path: Ref, flags: u32, code: *mut Ref) -> i32;
        fn SecRequirementCreateWithString(text: Ref, flags: u32, requirement: *mut Ref) -> i32;
        fn SecStaticCodeCheckValidity(code: Ref, flags: u32, requirement: Ref) -> i32;
    }
    struct Owned(Ref);
    impl Drop for Owned {
        fn drop(&mut self) { if !self.0.is_null() { unsafe { CFRelease(self.0); } } }
    }
    impl Owned {
        fn checked(self, status: i32) -> Result<Self,String> {
            if status != 0 || self.0.is_null() { Err("runtime seal object unavailable".into()) } else { Ok(self) }
        }
    }
    // Public SecStaticCode.h flags: all architectures, nested code, strict seal.
    // Do not skip resources/executable, request network validation, or cache success.
    const FLAGS: u32 = (1 << 0) | (1 << 3) | (1 << 4);
    const REQUIREMENT: &str = "identifier \"dev.starcore.moss.t0-probe\" and info[CFBundleIdentifier] = \"dev.starcore.moss.t0-probe\" and info[CFBundleExecutable] = \"moss-desktop-probe\"";
    pub fn verify(app: &Path) -> Result<(),String> {
        use std::os::unix::ffi::OsStrExt;
        if !app.is_absolute() { return Err("runtime seal path invalid".into()); }
        let path=app.as_os_str().as_bytes();
        let len=isize::try_from(path.len()).map_err(|_|"runtime seal path invalid")?;
        // Each Create result is immediately owned, including non-null results on
        // failure. All handles are released on every early return; none escape.
        let url=Owned(unsafe { CFURLCreateFromFileSystemRepresentation(ptr::null(),path.as_ptr(),len,1) }).checked(0)?;
        let text=Owned(unsafe { CFStringCreateWithBytes(ptr::null(),REQUIREMENT.as_ptr(),REQUIREMENT.len() as isize,0x08000100,0) }).checked(0)?;
        let mut requirement=Owned(ptr::null());
        let status=unsafe { SecRequirementCreateWithString(text.0,0,&mut requirement.0) };
        let requirement=requirement.checked(status)?;
        let mut code=Owned(ptr::null());
        let status=unsafe { SecStaticCodeCreateWithPath(url.0,0,&mut code.0) };
        let code=code.checked(status)?;
        if unsafe { SecStaticCodeCheckValidity(code.0,FLAGS,requirement.0) } != 0 {return Err("runtime bundle seal invalid".into());}
        Ok(())
    }
}
#[cfg(target_os="macos")]
pub use macos::verify;

#[cfg(all(test,target_os="macos"))]
mod tests {
    use super::*;
    use std::{fs,path::{Path,PathBuf},process::Command};
    struct Fixture { _area: crate::isolation::tests::Area, app: PathBuf }
    impl Fixture {
        fn new(identity: &str, executable: &str) -> Self {
            let area=crate::isolation::tests::Area::new();let app=area.0.join("Synthetic seal.app");
            fs::create_dir_all(app.join("Contents/MacOS")).unwrap();fs::create_dir_all(app.join("Contents/Resources")).unwrap();
            fs::copy("/usr/bin/true",app.join("Contents/MacOS").join(executable)).unwrap();
            fs::write(app.join("Contents/Info.plist"),format!("<?xml version=\"1.0\" encoding=\"UTF-8\"?><plist version=\"1.0\"><dict><key>CFBundleIdentifier</key><string>{identity}</string><key>CFBundleExecutable</key><string>{executable}</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>")).unwrap();
            fs::write(app.join("Contents/Resources/synthetic.txt"),"synthetic seal resource").unwrap();
            Self{_area:area,app}
        }
        fn sign(&self) {
            // The combined spawn/wait API hides its spawn window. Scope the shared boundary to spawn
            // only, so lease close cannot race a transient descriptor snapshot.
            use std::process::Stdio;
            let child={let _boundary=crate::isolation::spawn_boundary();
                Command::new("/usr/bin/codesign").env_clear().args(["--force","--sign","-","--identifier","dev.starcore.moss.t0-probe"]).arg(&self.app)
                    .stdout(Stdio::piped()).stderr(Stdio::piped()).spawn().unwrap()};
            let result=child.wait_with_output().unwrap();assert!(result.status.success());
        }
    }
    #[test] fn local_seal_accepts_only_intact_identity_and_detects_resource_mutation() {
        let fixture=Fixture::new("dev.starcore.moss.t0-probe","moss-desktop-probe");
        assert!(verify(&fixture.app).is_err());fixture.sign();verify(&fixture.app).unwrap();
        fs::write(fixture.app.join("Contents/Resources/synthetic.txt"),"changed").unwrap();assert!(verify(&fixture.app).is_err());
        assert!(verify(Path::new("relative.app")).is_err());
    }
    #[test] fn valid_resigned_wrong_metadata_is_not_probe_identity() {
        for (identity,executable) in [("dev.synthetic.other","moss-desktop-probe"),("dev.starcore.moss.t0-probe","other")] {
            let fixture=Fixture::new(identity,executable);fixture.sign();assert!(verify(&fixture.app).is_err());
        }
    }
    #[test] fn resource_addition_and_missing_seal_fail_closed() {
        let fixture=Fixture::new("dev.starcore.moss.t0-probe","moss-desktop-probe");fixture.sign();verify(&fixture.app).unwrap();
        let extra=fixture.app.join("Contents/Resources/extra.txt");fs::write(&extra,"unsigned").unwrap();assert!(verify(&fixture.app).is_err());fs::remove_file(extra).unwrap();verify(&fixture.app).unwrap();
        fs::remove_dir_all(fixture.app.join("Contents/_CodeSignature")).unwrap();assert!(verify(&fixture.app).is_err());
    }
}
