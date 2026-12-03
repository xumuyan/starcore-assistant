// Explicit lock-wide public archive collection. No extraction, build or shared-cache writes.
import {sourceLockEntries} from './stage-native-sources.mjs';
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync,readdirSync,mkdirSync,writeFileSync,unlinkSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
const SOURCE='registry+https://github.com/rust-lang/crates.io-index';
const MAX=16*1024*1024,TOTAL=128*1024*1024;
const sha=b=>createHash('sha256').update(b).digest('hex');
function read(path,max){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=fstatSync(fd);if(!s.isFile()||s.size<1||s.size>max)throw Error('invalid archive file');const b=Buffer.alloc(s.size+1);let n=0,r;while(n<b.length&&(r=readSync(fd,b,n,b.length-n,null)))n+=r;if(n!==s.size)throw Error('archive changed');return b.subarray(0,n);}finally{closeSync(fd);}
}
function optional(path,max){try{return read(path,max);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
function dir(path){if(!isAbsolute(path)||!lstatSync(path).isDirectory()||lstatSync(path).isSymbolicLink())throw Error('unsafe collection directory');}
export function lockedPackages(bytes){
 const rows=[...sourceLockEntries(bytes).values()].filter(p=>p.source);
 if(!rows.length||rows.length>2000||rows.some(p=>p.source!==SOURCE||!/^[a-f0-9]{64}$/.test(p.checksum??'')))throw Error('unsupported locked source');
 const paths=new Set();for(const p of rows){const name=p.name+'-'+p.version+'.crate';if(paths.has(name))throw Error('ambiguous archive name');paths.add(name);}
 return rows;
}
export async function downloadArchive(p,{request=fetch}={}){
 const url='https://static.crates.io/crates/'+encodeURIComponent(p.name)+'/'+encodeURIComponent(p.name+'-'+p.version+'.crate');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);let reader,response;
 try{
  response=await request(url,{redirect:'error',signal:controller.signal});
  if(response.status!==200||!response.body)throw Error('archive response rejected');
  const length=response.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX))throw Error('archive response size invalid');
  reader=response.body.getReader();const chunks=[];let total=0;
  for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX)throw Error('archive response limit');chunks.push(Buffer.from(value));}
  if(!total||(length!==null&&total!==Number(length)))throw Error('archive response length mismatch');
  const bytes=Buffer.concat(chunks,total);if(sha(bytes)!==p.checksum)throw Error('archive checksum mismatch');return bytes;
 }finally{clearTimeout(timer);controller.abort();if(reader){try{await reader.cancel();}catch{}reader.releaseLock();}else if(response?.body){try{await response.body.cancel();}catch{}}}
}
export async function collectLockedSources({lockPath,cache,output,download=false,request}){
 dir(cache);dir(output);const lock=read(lockPath,4*1024*1024),packages=lockedPackages(lock),lockSha256=sha(lock);
 const marker=Buffer.from(JSON.stringify({schema:1,kind:'moss-lock-archive-collection',lockSha256})+'\n');
 const old=optional(join(output,'collection.json'),4096);
 if(old){if(!old.equals(marker))throw Error('collection lock mismatch');}
 else{if(readdirSync(output).length)throw Error('nonempty unowned collection');writeFileSync(join(output,'collection.json'),marker,{flag:'wx',mode:0o600});}
 if(readdirSync(output).some(n=>!['collection.json','archives','sources.json'].includes(n)))throw Error('unknown collection member');
 try{mkdirSync(join(output,'archives'),{mode:0o700});}catch(e){if(e.code!=='EEXIST')throw e;}dir(join(output,'archives'));
 const allowed=new Set(packages.map(p=>p.name+'-'+p.version+'.crate'));
 if(readdirSync(join(output,'archives')).some(n=>!allowed.has(n)))throw Error('unknown collection archive');
 const rows=[];let total=0;
 for(const p of packages){
  const name=p.name+'-'+p.version+'.crate',path=join(output,'archives',name);
  let bytes=optional(path,MAX),existing=!!bytes;
  if(!bytes)bytes=optional(join(cache,name),MAX);
  if(!bytes){if(!download)throw Error('locked archive unavailable offline');bytes=await downloadArchive(p,{request});}
  if(sha(bytes)!==p.checksum)throw Error('locked archive checksum mismatch');
  total+=bytes.length;if(total>TOTAL)throw Error('archive collection total limit');
  if(!existing){const fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);try{writeFileSync(fd,bytes);}catch(e){try{unlinkSync(path);}catch{}throw e;}finally{closeSync(fd);}}
  rows.push({name:p.name,version:p.version,source:SOURCE,sha256:p.checksum,bytes:bytes.length,path:'archives/'+name,licenseReview:'pending'});
 }
 if(!read(lockPath,4*1024*1024).equals(lock))throw Error('source lock changed');
 const manifest=Buffer.from(JSON.stringify({schema:1,target:'aarch64-apple-darwin',scope:'cargo-lock-registry-packages-not-resolve-or-link-map',lockSha256,acceptance:'locked-archive-staging-not-source-obligation-clearance',complete:false,published:false,built:false,provenance:'archives-matched-to-project-lock-not-publisher-authentication',limitations:['Includes all registry entries in the lock, not an independently resolved or linked package set.','License expressions, notices and full texts for the expanded set require separate inventory.','No extraction, executable-mode restoration, build attestation or recipient publication.','Verified archive files survive failure for explicit resume; partial collections have no sources.json.','No concurrent writers, ancestor isolation or hard filesystem I/O deadlines.'],archives:rows},null,2)+'\n');
 const previous=optional(join(output,'sources.json'),4*1024*1024);
 if(previous){if(!previous.equals(manifest))throw Error('collection manifest mismatch');}
 else writeFileSync(join(output,'sources.json'),manifest,{flag:'wx',mode:0o600});
 return {packages:rows.length,bytes:total,lockSha256};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const a=process.argv.slice(2);if(![6,7].includes(a.length)||a[0]!=='--lock'||a[2]!=='--cache'||a[4]!=='--output'||(a.length===7&&a[6]!=='--download'))throw Error('explicit paths required');console.log('LOCKED_SOURCES_COLLECTED '+JSON.stringify(await collectLockedSources({lockPath:resolve(a[1]),cache:resolve(a[3]),output:resolve(a[5]),download:a.length===7})));}
 catch{console.error('LOCKED_SOURCES_FAILED');process.exitCode=1;}
}
