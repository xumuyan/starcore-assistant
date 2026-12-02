//! macOS-only local sandbox ownership. Never locks or migrates production data.
use std::path::Path;

// All managed spawns may overlap (read guards). Lease acquisition/last parent
// close waits only for those short spawn syscalls, not child lifetime or tests.
// CLOEXEC_DEFAULT filters the exec image, not necessarily the kernel snapshot
// during a concurrent spawn. Keep close -> reacquire outside that window.
#[cfg(target_os = "macos")]
static DESCRIPTORS: std::sync::RwLock<()> = std::sync::RwLock::new(());
#[cfg(target_os = "macos")]
pub fn spawn_boundary() -> std::sync::RwLockReadGuard<'static, ()> {
    DESCRIPTORS.read().unwrap_or_else(|e| e.into_inner())
}
#[cfg(target_os = "macos")]
fn descriptor_boundary() -> std::sync::RwLockWriteGuard<'static, ()> {
    DESCRIPTORS.write().unwrap_or_else(|e| e.into_inner())
}

#[cfg(target_os = "macos")]
mod platform {
    use std::{ffi::CString, fs::File, io, os::fd::{AsRawFd, FromRawFd}, path::{Path, PathBuf}};
    pub struct Lease { file: Option<File>, _directory: File, pub root: PathBuf }
    fn error() -> String { "isolated directory or lock unavailable".into() }
    fn open_at(parent: i32, name: &str, flags: i32, mode: u32) -> Result<File, String> {
        let name = CString::new(name).map_err(|_| error())?;
        let fd = unsafe { libc::openat(parent, name.as_ptr(), flags | libc::O_NOFOLLOW | libc::O_CLOEXEC | libc::O_NONBLOCK, mode) };
        if fd < 0 { return Err(error()); }
        Ok(unsafe { File::from_raw_fd(fd) })
    }
    impl Drop for Lease {
        fn drop(&mut self) {
            // No close while another managed spawn owns a transient descriptor
            // table snapshot. Never unlock the shared open-file description.
            let _boundary = super::descriptor_boundary();
            self.file.take();
        }
    }
    impl Lease {
        pub fn acquire(base: &Path) -> Result<Self, String> {
            let _boundary = super::descriptor_boundary();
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
            Ok(Self { file: Some(file), _directory: directory, root: base.join(name.to_str().unwrap()) })
        }
        #[cfg(test)]
        pub fn test_fd(&self) -> i32 { self.file.as_ref().expect("live lease").as_raw_fd() }
        pub fn lock_fd(&self) -> i32 { self.file.as_ref().expect("live lease").as_raw_fd() }
        pub fn directory_fd(&self) -> i32 { self._directory.as_raw_fd() }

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
        let mut child = { let _boundary = spawn_boundary(); Command::new(std::env::current_exe().unwrap())
            .args(["--exact", "isolation::tests::lock_contender_process"])
            .env_clear().env("MOSS_T1_TEST_LOCK_BASE", base)
            .env("MOSS_T1_TEST_ACQUIRE", if acquire { "yes" } else { "no" })
            .stdout(Stdio::null()).stderr(Stdio::null()).spawn().unwrap() };
        let deadline = Instant::now() + Duration::from_secs(5);
        loop {
            if let Some(status) = child.try_wait().unwrap() { assert!(status.success()); break; }
            if Instant::now() >= deadline { let _ = child.kill(); let _ = child.wait(); panic!("lock contender timeout"); }
            thread::sleep(Duration::from_millis(10));
        }
    }
    /// Deterministically hold a non-consumer in the same fork-before-exec window
    /// used by Command::pre_exec. Child callback performs only libc syscalls.
    pub struct HeldFork {
        release: std::os::unix::net::UnixStream,
        worker: Option<std::thread::JoinHandle<()>>,
    }
    impl HeldFork {
        pub fn start(lease: &Lease) -> Self {
            use std::{io::Read, os::{fd::AsRawFd, unix::{net::UnixStream, process::CommandExt}}, process::{Command, Stdio}, time::Duration};
            let (mut ready, child_ready) = UnixStream::pair().unwrap();
            let (release, child_release) = UnixStream::pair().unwrap();
            ready.set_read_timeout(Some(Duration::from_secs(3))).unwrap();
            let lock_fd = lease.test_fd();
            let worker = std::thread::spawn(move || {
                let mut command = Command::new("/usr/bin/true");
                command.env_clear().stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
                let ready_fd = child_ready.as_raw_fd(); let release_fd = child_release.as_raw_fd();
                unsafe { command.pre_exec(move || {
                    // Prove this exact lock descriptor was CLOEXEC, yet survived fork.
                    let flags = libc::fcntl(lock_fd, libc::F_GETFD);
                    if flags < 0 || flags & libc::FD_CLOEXEC == 0 { libc::_exit(70); }
                    let byte: u8 = 1;
                    if libc::write(ready_fd, (&byte as *const u8).cast(), 1) != 1 { libc::_exit(71); }
                    let mut fd = libc::pollfd { fd: release_fd, events: libc::POLLIN, revents: 0 };
                    if libc::poll(&mut fd, 1, 5000) != 1 { libc::_exit(72); }
                    let mut byte: u8 = 0;
                    if libc::read(release_fd, (&mut byte as *mut u8).cast(), 1) != 1 || byte != 1 { libc::_exit(73); }
                    Ok(())
                }); }
                let mut child = command.spawn().expect("held fork spawn failed");
                assert!(child.wait().unwrap().success());
            });
            let held = Self { release, worker: Some(worker) };
            let mut marker = [0]; ready.read_exact(&mut marker).expect("held fork readiness timeout");
            assert_eq!(marker, [1]); held
        }
        pub fn finish(mut self) {
            use std::io::Write;
            self.release.write_all(&[1]).unwrap();
            self.worker.take().unwrap().join().unwrap();
        }
    }
    impl Drop for HeldFork {
        fn drop(&mut self) {
            if let Some(worker) = self.worker.take() {
                use std::io::Write;
                let _ = self.release.write_all(&[1]);
                let _ = worker.join();
            }
        }
    }
    fn cloexec_does_not_release_lock_held_by_unrelated_pre_exec_child() {
        let area = Area::new(); let lease = Lease::acquire(&area.0).unwrap();
        let held = HeldFork::start(&lease);
        drop(lease);
        assert!(Lease::acquire(&area.0).is_err());
        contender(&area.0, false);
        held.finish();
        assert!(Lease::acquire(&area.0).is_ok());
        contender(&area.0, true);
    }
    fn managed_spawns_can_overlap_but_close_waits_for_snapshot_release() {
        use std::{sync::mpsc, time::Duration, thread};
        let area = Area::new(); let lease = Lease::acquire(&area.0).unwrap();
        let first = spawn_boundary();
        // Two readers prove managed spawn calls are NOT serialized.
        let second = DESCRIPTORS.try_read().expect("spawn must remain concurrent");
        assert!(DESCRIPTORS.try_write().is_err());
        let (started, ready) = mpsc::sync_channel(1);
        let (closed, done) = mpsc::sync_channel(1);
        let worker = thread::spawn(move || { started.send(()).unwrap(); drop(lease); closed.send(()).unwrap(); });
        ready.recv_timeout(Duration::from_secs(3)).unwrap();
        assert_eq!(done.recv_timeout(Duration::from_millis(50)), Err(mpsc::RecvTimeoutError::Timeout));
        drop(first);
        assert!(DESCRIPTORS.try_write().is_err());
        drop(second);
        done.recv_timeout(Duration::from_secs(3)).unwrap(); worker.join().unwrap();
        assert!(Lease::acquire(&area.0).is_ok());
        contender(&area.0, true);
    }
    #[test] fn inherited_descriptor_fixture_process() {
        match std::env::var("MOSS_T1_FORK_FIXTURE").as_deref() {
            Ok("boundary") => managed_spawns_can_overlap_but_close_waits_for_snapshot_release(),
            Ok("lock") => cloexec_does_not_release_lock_held_by_unrelated_pre_exec_child(),
            Ok("pipe-and-lock") => crate::sidecar::tests::reaped_session_cannot_reacquire_while_unrelated_child_is_pre_exec(),
            Err(_) => {},
            _ => panic!("unknown fixture"),
        }
    }
    #[test] fn unrelated_pre_exec_inheritance_is_reproduced_in_isolated_processes() {
        use std::{process::{Command, Stdio}, time::{Duration, Instant}, thread};
        for fixture in ["lock", "pipe-and-lock", "boundary"] {
            // Deliberate pre-exec pause lives in a fresh process, not among
            // the original parallel regression tests' descriptors.
            let mut child = { let _boundary = spawn_boundary(); Command::new(std::env::current_exe().unwrap())
                .args(["--exact", "isolation::tests::inherited_descriptor_fixture_process"])
                .env_clear().env("MOSS_T1_FORK_FIXTURE", fixture)
                .env("MOSS_T1_NODE", std::env::var_os("MOSS_T1_NODE").expect("explicit runtime required"))
                .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).spawn().unwrap() };
            let deadline = Instant::now() + Duration::from_secs(10);
            loop {
                if let Some(status) = child.try_wait().unwrap() { assert!(status.success(), "inheritance fixture {fixture} failed: {status}"); break; }
                if Instant::now() >= deadline { let _ = child.kill(); let _ = child.wait(); panic!("inheritance fixture {fixture} timeout"); }
                thread::sleep(Duration::from_millis(10));
            }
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
