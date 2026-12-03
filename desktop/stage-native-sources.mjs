// Offline archive staging for review. Does not install, extract, execute or publish.
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync,realpathSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const SOURCE='registry+https://github.com/rust-lang/crates.io-index';
const sha=b=>createHash('sha256').update(b).digest('hex');
const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b);
function read(path,max){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=fstatSync(fd);if(!s.isFile()||s.size<1||s.size>max)throw Error('source input size/type invalid');
  const b=Buffer.alloc(s.size+1);let n=0,r;while(n<b.length&&(r=readSync(fd,b,n,b.length-n,null)))n+=r;
  if(n!==s.size)throw Error('source input changed');return b.subarray(0,n);
 }finally{closeSync(fd);}
}
// Restricted reader for the generated lock format used here, not a TOML parser.
// Identity/checksum lines must use the exact simple quoted syntax. Unknown
// sections, escaped values or duplicate identity fields fail closed.
export function sourceLockEntries(bytes){
 const text=decode(bytes);if(!/^version = 4$/m.test(text)||text.length>4*1024*1024)throw Error('unsupported source lock');
 const blocks=text.split(/^\[\[package\]\]\r?$/m);if(blocks.length<2)throw Error('missing lock packages');
 const header=blocks[0].split(/\r?\n/).filter(line=>line.trim()&&!line.startsWith('#'));
 if(header.length!==1||header[0]!=='version = 4')throw Error('unsupported lock header');
 const entries=new Map();
 for(const block of blocks.slice(1)){
  if(/^\s*\[/m.test(block))throw Error('unsupported lock section');
  const fields={};for(const line of block.split(/\r?\n/)){
   if(!/^\s*(name|version|source|checksum)\s*=/.test(line))continue;
   const m=/^(name|version|source|checksum) = "([^"\\\r\n]+)"$/.exec(line);
   if(!m||Object.hasOwn(fields,m[1]))throw Error('ambiguous lock identity');fields[m[1]]=m[2];
  }
  if(!/^[-A-Za-z0-9_]+$/.test(fields.name??'')||!/^[-A-Za-z0-9.+]+$/.test(fields.version??''))throw Error('invalid lock identity');
  const key=fields.name+'@'+fields.version;if(entries.has(key))throw Error('duplicate lock package');entries.set(key,fields);
 }
 return entries;
}
export function stageNativeSources(inventoryPath,lockPath,cachePath){
 const inventoryBytes=read(inventoryPath,16*1024*1024),inventory=JSON.parse(decode(inventoryBytes));
 const lock=read(lockPath,4*1024*1024),entries=sourceLockEntries(lock);
 if(inventory.schema!==1||inventory.target!=='aarch64-apple-darwin'||inventory.scope!=='cargo-resolve-including-build-dependencies-not-link-map'||inventory.acceptance!=='inventory-only-not-distribution-clearance'||inventory.complete!==false||inventory.lockSha256!==sha(lock)||!Array.isArray(inventory.dependencies)||!inventory.dependencies.length||inventory.dependencies.length>2000)throw Error('source inventory mismatch');
 if(!isAbsolute(cachePath)||lstatSync(cachePath).isSymbolicLink()||!lstatSync(cachePath).isDirectory())throw Error('unsafe source cache');
 const cache=realpathSync(cachePath),seen=new Set();let total=0;const selected=[];
 // Validate all mappings before creating output; never interpret inventory paths.
 for(const p of inventory.dependencies){
  const key=p.name+'@'+p.version,entry=entries.get(key);
  if(seen.has(key)||p.source!==SOURCE||!entry||entry.source!==SOURCE||!/^[a-f0-9]{64}$/.test(entry.checksum??'')||typeof p.license!=='string'||p.license.length>512)throw Error('source mapping mismatch');
  seen.add(key);selected.push({name:entry.name,version:entry.version,source:SOURCE,declaredLicense:p.license,sha256:entry.checksum});
 }
 selected.sort((a,b)=>a.name.localeCompare(b.name,'en')||a.version.localeCompare(b.version,'en'));
 const directory=mkdtempSync(join(tmpdir(),'moss-native-sources-'));
 try{
  mkdirSync(join(directory,'archives'),{mode:0o700});const archives=[];
  for(const p of selected){
   const filename=p.name+'-'+p.version+'.crate',bytes=read(join(cache,filename),16*1024*1024);
   total+=bytes.length;if(total>128*1024*1024)throw Error('source total limit');
   if(sha(bytes)!==p.sha256)throw Error('source archive checksum mismatch');
   writeFileSync(join(directory,'archives',filename),bytes,{flag:'wx',mode:0o600});
   archives.push({...p,bytes:bytes.length,path:'archives/'+filename});
  }
  writeFileSync(join(directory,'sources.json'),JSON.stringify({schema:1,target:inventory.target,scope:inventory.scope,inventorySha256:sha(inventoryBytes),lockSha256:sha(lock),acceptance:'locked-archive-staging-not-source-obligation-clearance',complete:false,published:false,provenance:'local-archives-matched-to-project-lock-not-publisher-authentication',limitations:['Inventory membership is supplied; this tool does not independently resolve Cargo.','Archives are not extracted or compared with build-cache files; local modifications and patches are not represented.','Recipient access, product notices, modifications, build correspondence and all license obligations require review.'],archives},null,2)+'\n',{flag:'wx',mode:0o600});
  return directory;
 }catch(error){try{rmSync(directory,{recursive:true,force:true});}catch{/* owned residue may remain */}throw error;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv.length!==4||process.argv[2]!=='--inventory')throw Error('explicit inventory required');
  const cargo=process.env.CARGO_HOME||(process.env.HOME?join(process.env.HOME,'.cargo'):'');if(!isAbsolute(cargo))throw Error('absolute cargo home required');
  console.log('NATIVE_SOURCES_STAGED '+stageNativeSources(resolve(process.argv[3]),join(ROOT,'desktop/src-tauri/Cargo.lock'),join(cargo,'registry/cache/index.crates.io-1949cf8c6b5b557f')));
 }catch{console.error('NATIVE_SOURCES_FAILED');process.exitCode=1;}
}
