//! macOS-only local sandbox ownership. Never locks or migrates production data.
use std::path::Path;

#[cfg(target_os = "macos")]
mod platform {
    use std::{ffi::CString, fs::File, io, os::{fd::{AsRawFd, FromRawFd}, unix::process::CommandExt}, path::{Path, PathBuf}, process::Command};
    pub struct Lease { file: File, _directory: File, pub root: PathBuf }
    fn error() -> String { "isolated directory or lock unavailable".into() }
    fn open_at(parent: i32, name: &str, flags: i32, mode: u32) -> Result<File, String> {
        let name = CString::new(name).map_err(|_| error())?;
        let fd = unsafe { libc::openat(parent, name.as_ptr(), flags | libc::O_NOFOLLOW | libc::O_CLOEXEC | libc::O_NONBLOCK, mode) };
        if fd < 0 { return Err(error()); }
        Ok(unsafe { File::from_raw_fd(fd) })
    }
    impl Lease {
        pub fn acquire(base: &Path) -> Result<Self, String> {
            // Base is selected by native code, not renderer IPC. Existing OS app-data
            // parent only; no recursive creation through unvalidated path components.
            let base = base.canonicalize().map_err(|_| error())?;
            let parent = File::open(&base).map_err(|_| error())?;
            if !parent.metadata().map_err(|_| error())?.is_dir() { return Err(error()); }
            let name = CString::new("dev.starcore.moss.t1-sandbox").unwrap();
            let result = unsafe { libc::mkdirat(parent.as_raw_fd(), name.as_ptr(), 0o700) };
            if result != 0 && io::Error::last_os_error().raw_os_error() != Some(libc::EEXIST) { return Err(error()); }
            let directory = open_at(parent.as_raw_fd(), name.to_str().unwrap(), libc::O_RDONLY | libc::O_DIRECTORY, 0)?;
            use std::os::unix::fs::MetadataExt;
            let meta = directory.metadata().map_err(|_| error())?;
            if meta.uid() != unsafe { libc::geteuid() } || meta.mode() & 0o777 != 0o700 { return Err(error()); }
            let file = open_at(directory.as_raw_fd(), "consumer.lock", libc::O_RDWR | libc::O_CREAT, 0o600)?;
            let meta = file.metadata().map_err(|_| error())?;
            if !meta.is_file() || meta.nlink() != 1 || meta.uid() != unsafe { libc::geteuid() } || meta.mode() & 0o777 != 0o600 { return Err(error()); }
            if unsafe { libc::flock(file.as_raw_fd(), libc::LOCK_EX | libc::LOCK_NB) } != 0 { return Err("isolated consumer already owned or lock unavailable".into()); }
            Ok(Self { file, _directory: directory, root: base.join(name.to_str().unwrap()) })
        }
        pub fn attach(&self, command: &mut Command) {
            let fd = self.file.as_raw_fd();
            // Share the SAME open-file description with the child. Never LOCK_UN:
            // dropping the parent's handle must not release a live child's lock.
            // pre_exec uses only async-signal-safe syscalls; no allocations/locks.
            unsafe { command.pre_exec(move || {
                if fd != 3 && libc::dup2(fd, 3) < 0 { return Err(io::Error::last_os_error()); }
                if libc::fcntl(3, libc::F_SETFD, 0) < 0 { return Err(io::Error::last_os_error()); }
                Ok(())
            }); }
            command.current_dir(&self.root).env("HOME", &self.root).env("TMPDIR", &self.root);
        }
    }
}
#[cfg(target_os = "macos")]
pub use platform::Lease;
#[cfg(not(target_os = "macos"))]
pub struct Lease;
#[cfg(not(target_os = "macos"))]
impl Lease {
    pub fn acquire(_: &Path) -> Result<Self, String> { Err("platform isolation not implemented".into()) }
    pub fn attach(&self, _: &mut std::process::Command) {}
}
#[cfg(target_os = "macos")]
const _: fn(&Path) -> Result<Lease, String> = Lease::acquire;

#[cfg(all(test, target_os = "macos"))]
pub mod tests {
    use super::*;
    use std::{fs, os::unix::fs::{symlink, PermissionsExt}, path::PathBuf, sync::atomic::{AtomicU64, Ordering}};
    static COUNTER: AtomicU64 = AtomicU64::new(0);
    pub struct Area(pub PathBuf);
    impl Area { pub fn new() -> Self {
        let path = std::env::temp_dir().join(format!("moss-t1-lock-{}-{}", std::process::id(), COUNTER.fetch_add(1, Ordering::SeqCst)));
        fs::create_dir(&path).unwrap(); Self(path)
    } }
    impl Drop for Area { fn drop(&mut self) { let _ = fs::remove_dir_all(&self.0); } }
    #[test] fn lock_contender_process() {
        if let Some(base) = std::env::var_os("MOSS_T1_TEST_LOCK_BASE") {
            let acquired = Lease::acquire(Path::new(&base)).is_ok();
            assert_eq!(acquired, std::env::var("MOSS_T1_TEST_ACQUIRE").unwrap() == "yes");
        }
    }
    pub fn contender(base: &Path, acquire: bool) {
        use std::{process::{Command, Stdio}, time::{Duration, Instant}, thread};
        let mut child = Command::new(std::env::current_exe().unwrap())
            .args(["--exact", "isolation::tests::lock_contender_process"])
            .env_clear().env("MOSS_T1_TEST_LOCK_BASE", base)
            .env("MOSS_T1_TEST_ACQUIRE", if acquire { "yes" } else { "no" })
            .stdout(Stdio::null()).stderr(Stdio::null()).spawn().unwrap();
        let deadline = Instant::now() + Duration::from_secs(5);
        loop {
            if let Some(status) = child.try_wait().unwrap() { assert!(status.success()); break; }
            if Instant::now() >= deadline { let _ = child.kill(); let _ = child.wait(); panic!("lock contender timeout"); }
            thread::sleep(Duration::from_millis(10));
        }
    }
    #[test] fn real_lock_contends_and_releases_without_deleting_inode() {
        let area = Area::new(); let lease = Lease::acquire(&area.0).unwrap();
        assert!(Lease::acquire(&area.0).is_err()); contender(&area.0, false);
        let lock = lease.root.join("consumer.lock"); drop(lease);
        assert!(lock.exists()); assert!(Lease::acquire(&area.0).is_ok()); contender(&area.0, true);
    }
    #[test] fn symlink_permissions_and_hardlink_are_rejected_without_repair() {
        let area = Area::new(); let root = area.0.join("dev.starcore.moss.t1-sandbox");
        let target = area.0.join("sentinel"); fs::write(&target, "unchanged").unwrap();
        symlink(&target, &root).unwrap(); assert!(Lease::acquire(&area.0).is_err()); fs::remove_file(&root).unwrap();
        fs::create_dir(&root).unwrap(); fs::set_permissions(&root, fs::Permissions::from_mode(0o755)).unwrap();
        assert!(Lease::acquire(&area.0).is_err()); fs::set_permissions(&root, fs::Permissions::from_mode(0o700)).unwrap();
        let lock = root.join("consumer.lock"); symlink(&target, &lock).unwrap(); assert!(Lease::acquire(&area.0).is_err());
        fs::remove_file(&lock).unwrap(); fs::hard_link(&target, &lock).unwrap(); assert!(Lease::acquire(&area.0).is_err());
        assert_eq!(fs::read_to_string(target).unwrap(), "unchanged");
    }
}
