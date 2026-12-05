//! macOS spawn with an explicit descriptor allowlist, no user-space fork callback.
//! Owns only the returned child PID; never signals a cached, reaped PID.
use std::{ffi::CString, io, os::{fd::{AsRawFd, FromRawFd}, unix::{ffi::OsStrExt, net::UnixStream, process::ExitStatusExt}}, path::Path, process::ExitStatus, ptr};
use std::fs::File;

fn checked(code: i32) -> io::Result<()> {
    if code == 0 { Ok(()) } else { Err(io::Error::from_raw_os_error(code)) }
}
fn string(bytes: &[u8]) -> io::Result<CString> {
    CString::new(bytes).map_err(|_| io::Error::new(io::ErrorKind::InvalidInput, "NUL in spawn argument"))
}
fn source(fd: i32) -> io::Result<File> {
    // Source descriptors cannot overlap the 0..=3 destination mapping.
    let duplicate = unsafe { libc::fcntl(fd, libc::F_DUPFD_CLOEXEC, 4) };
    if duplicate < 0 { Err(io::Error::last_os_error()) } else { Ok(unsafe { File::from_raw_fd(duplicate) }) }
}
struct Actions(libc::posix_spawn_file_actions_t);
impl Actions {
    fn new() -> io::Result<Self> {
        let mut actions = std::mem::MaybeUninit::uninit();
        checked(unsafe { libc::posix_spawn_file_actions_init(actions.as_mut_ptr()) })?;
        Ok(Self(unsafe { actions.assume_init() }))
    }
    fn map(&mut self, fd: i32, target: i32) -> io::Result<()> {
        checked(unsafe { libc::posix_spawn_file_actions_adddup2(&mut self.0, fd, target) })
    }
}
impl Drop for Actions { fn drop(&mut self) { unsafe { libc::posix_spawn_file_actions_destroy(&mut self.0); } } }
struct Attributes(libc::posix_spawnattr_t);
impl Attributes {
    fn new() -> io::Result<Self> {
        let mut attr = std::mem::MaybeUninit::uninit();
        checked(unsafe { libc::posix_spawnattr_init(attr.as_mut_ptr()) })?;
        let mut attr = Self(unsafe { attr.assume_init() });
        checked(unsafe { libc::posix_spawnattr_setflags(&mut attr.0, libc::POSIX_SPAWN_CLOEXEC_DEFAULT as _) })?;
        Ok(attr)
    }
}
impl Drop for Attributes { fn drop(&mut self) { unsafe { libc::posix_spawnattr_destroy(&mut self.0); } } }

pub struct Child {
    pid: libc::pid_t,
    status: Option<ExitStatus>,
    pub stdin: Option<UnixStream>,
    pub stdout: Option<UnixStream>,
}
impl Child {
    #[cfg(test)]
    pub fn id(&self) -> u32 { self.pid as u32 }
    fn reap(&mut self, options: i32) -> io::Result<Option<ExitStatus>> {
        if let Some(status) = self.status { return Ok(Some(status)); }
        loop {
            let mut status = 0;
            let result = unsafe { libc::waitpid(self.pid, &mut status, options) };
            if result == self.pid {
                let status = ExitStatus::from_raw(status); self.status = Some(status); return Ok(Some(status));
            }
            if result == 0 { return Ok(None); }
            let error = io::Error::last_os_error();
            if error.raw_os_error() != Some(libc::EINTR) { return Err(error); }
        }
    }
    pub fn try_wait(&mut self) -> io::Result<Option<ExitStatus>> { self.reap(libc::WNOHANG) }
    pub fn wait(&mut self) -> io::Result<ExitStatus> {
        self.reap(0)?.ok_or_else(|| io::Error::other("child not reaped"))
    }
    pub fn kill(&mut self) -> io::Result<()> {
        if self.try_wait()?.is_some() { return Ok(()); }
        if unsafe { libc::kill(self.pid, libc::SIGKILL) } == 0 { Ok(()) } else { Err(io::Error::last_os_error()) }
    }
}
impl Drop for Child {
    fn drop(&mut self) {
        // Also covers failed Session construction before its Drop is installed.
        self.stdin.take();
        if self.status.is_none() { let _ = self.kill(); let _ = self.wait(); }
    }
}

pub fn spawn(node: &Path, script: &str, lease: Option<&crate::isolation::Lease>) -> io::Result<Child> {
    let _boundary = crate::isolation::spawn_boundary();
    spawn_arguments(node, &["--eval", script], lease)
}

/// Fixed native helper, no shell/eval arguments and no inherited environment.
pub fn spawn_native(executable: &Path) -> io::Result<Child> {
    let _boundary = crate::isolation::spawn_boundary();
    spawn_arguments(executable, &[], None)
}
fn spawn_arguments(node: &Path, arguments: &[&str], lease: Option<&crate::isolation::Lease>) -> io::Result<Child> {
    let executable = string(node.as_os_str().as_bytes())?;
    let arguments: Vec<_> = arguments.iter().map(|s| string(s.as_bytes())).collect::<io::Result<_>>()?;
    let mut argv = vec![executable.as_ptr() as *mut _];
    argv.extend(arguments.iter().map(|s| s.as_ptr() as *mut _));
    argv.push(ptr::null_mut());
    // Empty environment except explicit private storage. Never inherits secrets,
    // NODE_OPTIONS, PATH, DYLD variables or user shell configuration.
    let mut environment = Vec::new();
    if let Some(lease) = lease {
        for prefix in [b"HOME=".as_slice(), b"TMPDIR=".as_slice()] {
            let mut value = prefix.to_vec(); value.extend_from_slice(lease.root.as_os_str().as_bytes());
            environment.push(string(&value)?);
        }
    }
    // Only a validated fixed app resource is admitted. Development binaries keep
    // the capability unavailable; no ambient dependency/model path is forwarded.
    if lease.is_some() {
        if let Ok(exe)=std::env::current_exe() {
            if let Ok(entry)=crate::asr_resource::bundled(&exe) {
                let mut value=b"MOSS_ASR_ENTRY=".to_vec();value.extend_from_slice(entry.as_os_str().as_bytes());
                environment.push(string(&value)?);
            }
        }
    }
    let mut envp: Vec<_> = environment.iter().map(|s| s.as_ptr() as *mut _).collect(); envp.push(ptr::null_mut());
    // std creates CLOEXEC socket pairs. Keep each source alive until spawn returns.
    let (input, child_input) = UnixStream::pair()?;
    let (output, child_output) = UnixStream::pair()?;
    let input_fd = source(child_input.as_raw_fd())?;
    let output_fd = source(child_output.as_raw_fd())?;
    let null = std::fs::OpenOptions::new().write(true).open("/dev/null")?;
    let null_fd = source(null.as_raw_fd())?;
    let mut actions = Actions::new()?;
    if let Some(lease) = lease {
        checked(unsafe { libc::posix_spawn_file_actions_addfchdir_np(&mut actions.0, lease.directory_fd()) })?;
    }
    actions.map(input_fd.as_raw_fd(), 0)?;
    actions.map(output_fd.as_raw_fd(), 1)?;
    actions.map(null_fd.as_raw_fd(), 2)?;
    let lock_fd = lease.map(|lease| source(lease.lock_fd())).transpose()?;
    if let Some(fd) = &lock_fd { actions.map(fd.as_raw_fd(), 3)?; }
    let attributes = Attributes::new()?;
    let mut pid = 0;
    // Non-PATH-searching API, no shell, no pre_exec closure. CLOEXEC_DEFAULT
    // excludes even unrelated descriptors accidentally lacking FD_CLOEXEC.
    checked(unsafe { libc::posix_spawn(&mut pid, executable.as_ptr(), &actions.0, &attributes.0, argv.as_ptr(), envp.as_ptr()) })?;
    Ok(Child { pid, status: None, stdin: Some(input), stdout: Some(output) })
}
