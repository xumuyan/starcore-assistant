//! Fixed synthetic WAL and hot-journal crash fixtures. Only explicit native-owned self-check roots.
#[cfg(target_os="macos")]
mod platform {
    use std::{fs, path::Path, time::{Duration,Instant}, thread};
    use std::os::unix::process::ExitStatusExt;
    pub const ID: &str = "service-Wal123";
    pub const JOURNAL_ID: &str = "service-Jrn123";
    const SCRIPT: &str = r#"
const fs=require('node:fs'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite');
process.umask(0o077);
fs.mkdirSync('service-Wal123',{mode:0o700});fs.mkdirSync('service-Wal123/assistant',{mode:0o700});
const dir='service-Wal123/assistant/',key=crypto.randomBytes(32);fs.writeFileSync(dir+'master.key',key,{mode:0o600,flag:'wx'});
const db=new DatabaseSync(dir+'conversations.sqlite');
db.exec('CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT);CREATE TABLE sealed_messages (id INTEGER PRIMARY KEY, data BLOB NOT NULL);');
db.prepare('INSERT INTO metadata VALUES (?,?)').run('legacy-imported','synthetic');
db.exec('PRAGMA journal_mode=WAL;PRAGMA wal_autocheckpoint=0');
// Four committed records cover a full history page and JSON/eval/DOM escaping.
const contents=['synthetic committed WAL history', '界'.repeat(1000), '🌌'.repeat(1001), ('</script>"'+String.fromCharCode(92,10,0x2028,0x2029)+'<&').repeat(100)];
const insert=db.prepare('INSERT INTO sealed_messages(id,data) VALUES(?,?)');
for(let index=0;index<contents.length;index++){
 const id=index+1,iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(Buffer.from('jarvis/v1/message/'+id));
 const encrypted=Buffer.concat([Buffer.from('JRV1'),iv,cipher.update(JSON.stringify({role:index%2?'assistant':'user',content:contents[index]})),cipher.final(),cipher.getAuthTag()]);
 insert.run(id,encrypted);
}
db.exec('PRAGMA cache_size=1;BEGIN IMMEDIATE');for(let i=5;i<35;i++)insert.run(i,Buffer.alloc(16384));
key.fill(0);process.kill(process.pid,'SIGKILL');
"#;
    pub struct Fixture { files: Vec<(String,Vec<u8>)> }
    fn snapshot_one(root:&Path,id:&str)->Result<Vec<(String,Vec<u8>)>,String> {
        let dir=root.join(id).join("assistant");
        let mut names=fs::read_dir(&dir).map_err(|_|"fixture read failed")?.map(|e|e.map(|v|v.file_name().to_string_lossy().into_owned())).collect::<Result<Vec<_>,_>>().map_err(|_|"fixture read failed")?;
        names.sort();
        let expected = if id==ID { vec!["conversations.sqlite","conversations.sqlite-shm","conversations.sqlite-wal","master.key"] }
            else {vec!["conversations.sqlite","conversations.sqlite-journal","master.key"]};
        if names!=expected {return Err("fixture layout failed".into());}
        names.into_iter().map(|name| {
            use std::os::unix::fs::MetadataExt;
            let path=dir.join(&name);let stat=fs::symlink_metadata(&path).map_err(|_|"fixture stat failed")?;
            if !stat.is_file()||stat.nlink()!=1||stat.mode()&0o777!=0o600||stat.uid()!=unsafe{libc::geteuid()}||stat.len()>2*1024*1024 {return Err("fixture safety failed".into());}
            let bytes=fs::read(path).map_err(|_|"fixture read failed")?;
            if name=="conversations.sqlite-journal" && (bytes.len()<=512 || !bytes.starts_with(&[0xd9,0xd5,0x05,0xf9,0x20,0xa1,0x63,0xd7])) {return Err("fixture hot journal failed".into());}
            Ok((format!("{id}/{name}"),bytes))
        }).collect()
    }
    fn snapshot(root:&Path)->Result<Vec<(String,Vec<u8>)>,String> {
        let mut files=snapshot_one(root,ID)?;files.extend(snapshot_one(root,JOURNAL_ID)?);Ok(files)
    }
    impl Fixture {
        pub fn create(base:&Path,node:&Path)->Result<Self,String> {
            let lease=crate::isolation::Lease::acquire(base)?;
            if !node.is_absolute()||!node.is_file(){return Err("absolute Node runtime required".into());}
            // Two closed compile-time choices; no renderer/environment script input.
            let journal=SCRIPT.replace(ID,JOURNAL_ID)
                .replace("PRAGMA journal_mode=WAL;PRAGMA wal_autocheckpoint=0","PRAGMA journal_mode=DELETE;PRAGMA synchronous=FULL")
                .replace("synthetic committed WAL history","synthetic committed journal history");
            let deadline=Instant::now()+Duration::from_secs(3);
            for script in [SCRIPT,journal.as_str()] {
            let mut child=crate::sidecar_process::spawn(node,script,Some(&lease)).map_err(|_|"fixture spawn failed")?;
            child.stdin.take();
            loop {
                match child.try_wait().map_err(|_|"fixture reap failed")? {
                    Some(status) if status.signal()==Some(libc::SIGKILL)=>break,
                    Some(_)=>return Err("fixture crash failed".into()),
                    None if Instant::now()<deadline=>thread::sleep(Duration::from_millis(5)),
                    None=>return Err("fixture deadline".into()),
                }
            }
            }
            Ok(Self{files:snapshot(&lease.root)?})
        }
        pub fn unchanged(&self,base:&Path)->bool {
            crate::isolation::Lease::acquire(base).is_ok_and(|lease|snapshot(&lease.root).is_ok_and(|files|files==self.files))
        }
    }
    #[cfg(test)] mod tests {
        use super::*;
        #[test] fn hot_journal_fixture_is_real_and_mutation_is_detected() {
            let area=crate::isolation::tests::Area::new();let node=std::env::var_os("MOSS_T1_NODE").unwrap();
            let fixture=Fixture::create(&area.0,Path::new(&node)).unwrap();
            assert_eq!(fixture.files.len(),7);assert!(fixture.unchanged(&area.0));
            let path=area.0.join("dev.starcore.moss.t1-sandbox").join(JOURNAL_ID).join("assistant/conversations.sqlite-journal");
            let mut bytes=fs::read(&path).unwrap();bytes[0]^=1;fs::write(path,bytes).unwrap();assert!(!fixture.unchanged(&area.0));
        }
        #[test] fn real_crash_fixture_is_exclusive_and_detects_source_changes() {
            let area=crate::isolation::tests::Area::new();let node=std::env::var_os("MOSS_T1_NODE").unwrap();
            let fixture=Fixture::create(&area.0,Path::new(&node)).unwrap();assert!(fixture.unchanged(&area.0));
            assert!(Fixture::create(&area.0,Path::new(&node)).is_err());assert!(fixture.unchanged(&area.0));
            let path=area.0.join("dev.starcore.moss.t1-sandbox").join(ID).join("assistant/master.key");
            fs::write(path,[0u8;32]).unwrap();assert!(!fixture.unchanged(&area.0));
        }
    }
}
#[cfg(target_os="macos")]
pub use platform::*;
