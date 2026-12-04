// Explicit offline inventory, never a legal clearance or distribution permit.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {openSync,closeSync,fstatSync,readSync,constants,mkdirSync,readdirSync,lstatSync,realpathSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {dirname,join,resolve,relative,isAbsolute,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const TARGET='aarch64-apple-darwin';
const SOURCE='registry+https://github.com/rust-lang/crates.io-index';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const decode=bytes=>new TextDecoder('utf-8',{fatal:true}).decode(bytes);
const NAME=/^(licen[sc]es?|copying|notices?|copyrights?)([._-]|$)/i;
function bounded(path,maximum){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const stat=fstatSync(fd);if(!stat.isFile()||stat.size===0||stat.size>maximum)throw new Error('license input size/type invalid');
  const bytes=Buffer.alloc(stat.size+1);let n=0,read;
  while(n<bytes.length&&(read=readSync(fd,bytes,n,bytes.length-n,null))!==0)n+=read;
  if(n!==stat.size)throw new Error('license input changed');return bytes.subarray(0,n);
 }finally{closeSync(fd);}
}
function member(root,name){
 if(typeof name!=='string'||!name||isAbsolute(name)||name.split(/[\\/]/).some(p=>!p||p==='.'||p==='..'))throw new Error('unsafe license member');
 let path=root;for(const part of name.split('/')){path=join(path,part);if(lstatSync(path).isSymbolicLink())throw new Error('linked license member');}
 if(relative(root,path).startsWith('..'+sep))throw new Error('license member escaped');return path;
}
// Source text stays byte-exact and separate from JSON metadata. No source code,
// absolute cache paths, package scripts or private workspace files are exported.
export function collectNativeLicenses(metadata,cacheRoot,supplementRoot=null){
 if(!metadata||metadata.version!==1||!Array.isArray(metadata.packages)||!Array.isArray(metadata.resolve?.nodes)||metadata.packages.length>2000)throw new Error('invalid cargo metadata');
 const cache=realpathSync(cacheRoot),packages=new Map();
 for(const p of metadata.packages){if(packages.has(p.id))throw new Error('duplicate package');packages.set(p.id,p);}
 const root=packages.get(metadata.resolve.root);if(!root||root.name!=='moss-desktop-probe'||root.source!==null)throw new Error('unexpected workspace root');
 const selected=new Set(metadata.resolve.nodes.map(n=>n.id));if(selected.size!==metadata.resolve.nodes.length||!selected.has(root.id))throw new Error('invalid resolve graph');
 for(const node of metadata.resolve.nodes){if(!packages.has(node.id)||!Array.isArray(node.dependencies)||node.dependencies.some(id=>!selected.has(id)))throw new Error('incomplete resolve graph');}
 const supplements=supplementRoot?JSON.parse(decode(bounded(member(supplementRoot,'manifest.json'),128*1024))):null;
 if(supplements&&(supplements.schema!==1||supplements.acceptance!=='version-pinned-upstream-materials-not-distribution-clearance'||!Array.isArray(supplements.dependencies)||supplements.dependencies.length>100))throw new Error('invalid supplements');
 const supplementKeys=new Set();for(const entry of supplements?.dependencies??[]){const key=entry.name+'@'+entry.version;if(supplementKeys.has(key))throw new Error('duplicate supplement');supplementKeys.add(key);}
 const rows=[],texts=new Map();let total=0;
 for(const id of [...selected].sort()){
  const p=packages.get(id);if(id===root.id)continue;
  if(p.source!==SOURCE||!/^[-a-zA-Z0-9_]+$/.test(p.name)||!/^[-a-zA-Z0-9.+]+$/.test(p.version))throw new Error('unsupported dependency source');
  const base=dirname(p.manifest_path);const rel=relative(cache,base);
  if(!rel||rel.startsWith('..'+sep)||isAbsolute(rel))throw new Error('dependency outside cargo cache');
  const verifiedBase=member(cache,rel);if(realpathSync(verifiedBase)!==resolve(base)||!lstatSync(base).isDirectory())throw new Error('unsafe crate directory');
  // Inventory local license-named files; hashes are observations, not registry authentication.
  const candidates=[];let entries=0;
  function walk(dir,prefix='',depth=0,inLicense=false){
   if(depth>20)throw new Error('crate depth limit');
   for(const name of readdirSync(dir).sort()){
    if(++entries>20000)throw new Error('crate entry limit');
    const path=join(dir,name),stat=lstatSync(path),rel=prefix+name;
    if(stat.isSymbolicLink()||(!stat.isDirectory()&&!stat.isFile()))throw new Error('unsafe crate entry');
    const selected=inLicense||NAME.test(name);
    if(stat.isDirectory())walk(path,rel+'/',depth+1,selected);else if(selected)candidates.push(rel);
   }
  }
  walk(base);
  if(p.license_file&&!candidates.includes(p.license_file))candidates.push(p.license_file);
  if(candidates.length>100)throw new Error('license count limit');
  const files=[];
  for(const name of candidates.sort()){
   const bytes=bounded(member(base,name),1024*1024),expected=sha(bytes);
   decode(bytes);total+=bytes.length;if(total>32*1024*1024)throw new Error('license total limit');
   texts.set(expected,bytes);files.push({path:name,sha256:expected,bytes:bytes.length,text:`texts/${expected}.txt`});
  }
  const upstreamMaterials=[];
  const supplement=supplements?.dependencies.find(s=>s.name===p.name&&s.version===p.version);
  if(supplement){
   const vcs=JSON.parse(decode(bounded(member(base,'.cargo_vcs_info.json'),16384)));
   // One reviewed archive omits repository metadata. Do not mutate that field
   // or infer a repository for other versions: bind its exact manifest bytes
   // to the independently checked Git tree at the archive's own revision.
   const binding=supplement.repositoryBinding;
   let repository=p.repository;
   if(binding!==undefined){
    if(p.name!=='libappindicator-sys'||p.version!=='0.9.0'||p.repository!==null||supplement.repository!==null||p.license!=='Apache-2.0 OR MIT'||supplement.revision!=='eafd1e3682a1247f595410266091e9684021cb6f'||supplement.pathInVcs!=='sys'||Object.keys(binding??{}).sort().join(',')!=='blob,bytes,path,repository,sha256,upstreamPath'||Object.entries({repository:'https://github.com/tauri-apps/libappindicator-rs',path:'Cargo.toml.orig',upstreamPath:'sys/Cargo.toml',sha256:'ffa544131659aeeff24cdf56faf7f89e0dcd4e1eb0f6e03b1616436eab4bc815',blob:'8cc6e196b2eef71bedbc00bf5b51ac2770d21353',bytes:356}).some(([key,value])=>binding?.[key]!==value))throw new Error('unsupported repository binding');
    const source=bounded(member(base,binding.path),16384);
    if(source.length!==binding.bytes||sha(source)!==binding.sha256||createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex')!==binding.blob)throw new Error('repository binding source mismatch');
    repository=binding.repository;
   }
   if(supplement.license!==p.license||supplement.repository!==p.repository||!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)||!/^[a-f0-9]{40}$/.test(supplement.revision)||supplement.revision!==vcs.git?.sha1||supplement.pathInVcs!==vcs.path_in_vcs||!Array.isArray(supplement.files)||!supplement.files.length||supplement.files.length>10)throw new Error('supplement version provenance mismatch');
   for(const file of supplement.files){
    if(!['license-text','declaration-only'].includes(file.kind)||!/^[a-f0-9]{64}$/.test(file.sha256))throw new Error('invalid supplement file');
    const bytes=bounded(member(supplementRoot,file.file),1024*1024);decode(bytes);
    if(sha(bytes)!==file.sha256||bytes.length!==file.bytes)throw new Error('supplement text mismatch');
    let origin;
    if(Object.hasOwn(file,'authority')){
     // Only the canonical MPL text explicitly referenced by selectors is supported.
     // No template substitution, network fetching or implicit license choice.
     if(p.name!=='selectors'||!['0.38.0','0.41.0'].includes(p.version)||p.license!=='MPL-2.0'||file.kind!=='license-text'||file.authority!=='https://www.mozilla.org/media/MPL/2.0/index.txt'||file.sha256!=='3f3d9e0024b1921b067d6f7f88deb4a60cbe7a78e76c64e3f1d7fc3b779b9d04'||Object.hasOwn(file,'blob')||Object.hasOwn(file,'upstreamPath'))throw new Error('unsupported license authority');
     const declaration=file.declaration;
     if(!declaration||declaration.path!=='lib.rs'||!/^[a-f0-9]{64}$/.test(declaration.sha256)||typeof declaration.prefix!=='string'||declaration.prefix.length>4096||!declaration.prefix.includes('https://mozilla.org/MPL/2.0/'))throw new Error('invalid license declaration');
     const source=bounded(member(base,declaration.path),1024*1024);
     if(sha(source)!==declaration.sha256||!decode(source).startsWith(declaration.prefix+'\n\n'))throw new Error('license declaration mismatch');
     origin={authority:file.authority,declaration:{...declaration},obligations:'MPL-source-availability-notices-and-distribution-review-pending'};
    }else{
     if(!/^[a-f0-9]{40}$/.test(file.blob)||typeof file.upstreamPath!=='string'||!/^[A-Za-z0-9_.-]+$/.test(file.upstreamPath))throw new Error('invalid supplement file');
     const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
     if(blob!==file.blob)throw new Error('supplement text mismatch');
     origin={path:file.upstreamPath,blob:file.blob};
    }
    total+=bytes.length;if(total>32*1024*1024)throw new Error('license total limit');texts.set(file.sha256,bytes);
    upstreamMaterials.push({kind:file.kind,repository, ...(binding?{repositoryBinding:{...binding}}:{}),revision:supplement.revision,pathInVcs:supplement.pathInVcs,...origin,sha256:file.sha256,bytes:bytes.length,text:'texts/'+file.sha256+'.txt'});
   }
  }
  rows.push({name:p.name,version:p.version,source:p.source,license:p.license??null,licenseFile:p.license_file??null,files,upstreamMaterials,review:files.length||upstreamMaterials.some(f=>f.kind==='license-text')?'text-collected-review-required':'missing-license-text'});
 }
 rows.sort((a,b)=>a.name.localeCompare(b.name,'en')||a.version.localeCompare(b.version,'en'));
 return {inventory:{schema:1,target:TARGET,scope:'cargo-resolve-including-build-dependencies-not-link-map',acceptance:'inventory-only-not-distribution-clearance',complete:false,textProvenance:'local-cargo-cache-not-registry-authenticated',dependencies:rows},texts};
}
export function auditNativeLicenses(){
 const result=spawnSync('cargo',['metadata','--manifest-path',join(ROOT,'desktop/src-tauri/Cargo.toml'),'--format-version','1','--locked','--offline','--filter-platform',TARGET],{cwd:ROOT,encoding:'utf8',timeout:60000,maxBuffer:16*1024*1024});
 if(result.error||result.signal||result.status!==0)throw new Error('offline cargo metadata failed');
 const cargoHome=process.env.CARGO_HOME||(process.env.HOME?join(process.env.HOME,'.cargo'):'');
 if(!isAbsolute(cargoHome))throw new Error('absolute cargo cache required');
 const collected=collectNativeLicenses(JSON.parse(result.stdout),join(cargoHome,'registry/src'),join(ROOT,'licenses/native-supplements'));
 const lock=bounded(join(ROOT,'desktop/src-tauri/Cargo.lock'),4*1024*1024);
 const directory=mkdtempSync(join(tmpdir(),'moss-native-licenses-'));
 return writeCollection(directory,collected,sha(lock));
}
export function writeCollection(directory,{inventory,texts},lockSha256){
 try{
  mkdirSync(join(directory,'texts'),{mode:0o700});
  for(const [hash,bytes]of texts)writeFileSync(join(directory,'texts',hash+'.txt'),bytes,{flag:'wx',mode:0o600});
  writeFileSync(join(directory,'inventory.json'),JSON.stringify({...inventory,lockSha256},null,2)+'\n',{flag:'wx',mode:0o600});
  return directory;
 }catch(error){try{rmSync(directory,{recursive:true,force:true});}catch{}throw error;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==3||process.argv[2]!=='--offline')throw new Error('explicit offline mode required');console.log('NATIVE_LICENSE_INVENTORY '+auditNativeLicenses());}
 catch{console.error('NATIVE_LICENSE_INVENTORY_FAILED');process.exitCode=1;}
}
