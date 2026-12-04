// Offline copy-only review packet; NOT a product, source offer or legal clearance.
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {lockedPackages} from './collect-locked-sources.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
function read(path,max){
 if(!isAbsolute(path))throw Error('absolute review input required');
 let current=resolve(path,'..');for(;;){if(lstatSync(current).isSymbolicLink())throw Error('linked review ancestor');const p=resolve(current,'..');if(p===current)break;current=p;}
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const s=fstatSync(fd);if(!s.isFile()||s.size<1||s.size>max)throw Error('invalid review input');const b=Buffer.alloc(s.size+1);let n=0,r;while(n<b.length&&(r=readSync(fd,b,n,b.length-n,null)))n+=r;if(n!==s.size)throw Error('review input changed');return b.subarray(0,n);}finally{closeSync(fd);}
}
const json=b=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b));
export function packageSourceReview({lockPath,inventoryRoot,archivesRoot}){
 const lock=read(lockPath,4*1024*1024),lockSha256=sha(lock),packages=lockedPackages(lock);
 const inventoryBytes=read(join(inventoryRoot,'inventory.json'),16*1024*1024),inventory=json(inventoryBytes);
 const sourcesBytes=read(join(archivesRoot,'sources.json'),4*1024*1024),sources=json(sourcesBytes);
 if(inventory.schema!==1||inventory.target!=='all-lock-resolve-platforms'||inventory.scope!=='cargo-resolve-including-build-dependencies-not-link-map'||inventory.acceptance!=='inventory-only-not-distribution-clearance'||inventory.complete!==false||inventory.lockSha256!==lockSha256||sources.schema!==1||sources.scope!=='cargo-lock-registry-packages-not-resolve-or-link-map'||sources.acceptance!=='locked-archive-staging-not-source-obligation-clearance'||sources.complete!==false||sources.lockSha256!==lockSha256)throw Error('review manifest mismatch');
 function index(rows){if(!Array.isArray(rows)||rows.length!==packages.length)throw Error('review membership mismatch');const m=new Map();for(const p of rows){const key=p.name+'@'+p.version;if(m.has(key))throw Error('duplicate review package');m.set(key,p);}return m;}
 const deps=index(inventory.dependencies),archives=index(sources.archives),texts=new Map(),items=[];
 let references=0,totalTexts=0,totalArchives=0;
 for(const p of packages){
  const key=p.name+'@'+p.version,d=deps.get(key),a=archives.get(key),path='archives/'+p.name+'-'+p.version+'.crate';
  if(!d||!a||d.source!==p.source||a.source!==p.source||a.sha256!==p.checksum||a.path!==path||!Number.isSafeInteger(a.bytes)||a.bytes<1||a.bytes>16*1024*1024||!['missing-license-text','text-collected-review-required'].includes(d.review)||!Array.isArray(d.files)||!Array.isArray(d.upstreamMaterials)||d.files.length+d.upstreamMaterials.length>110)throw Error('review package mismatch');
  totalArchives+=a.bytes;if(totalArchives>128*1024*1024)throw Error('review archive total limit');
  for(const f of [...d.files,...d.upstreamMaterials]){
   references++;if(!/^[a-f0-9]{64}$/.test(f.sha256)||f.text!=='texts/'+f.sha256+'.txt'||!Number.isSafeInteger(f.bytes)||f.bytes<1||f.bytes>1024*1024)throw Error('review text invalid');
   if(texts.has(f.sha256)){if(texts.get(f.sha256).length!==f.bytes)throw Error('review text conflict');continue;}
   const b=read(join(inventoryRoot,f.text),1024*1024);if(b.length!==f.bytes||sha(b)!==f.sha256)throw Error('review text mismatch');totalTexts+=b.length;if(totalTexts>32*1024*1024)throw Error('review text total limit');texts.set(f.sha256,b);
  }
  items.push({name:p.name,version:p.version,path,bytes:a.bytes,sha256:p.checksum,review:d.review});
 }
 const root=mkdtempSync(join(tmpdir(),'moss-source-review-')),files=[];
 function write(path,b){writeFileSync(join(root,path),b,{flag:'wx',mode:0o600});files.push({path,bytes:b.length,sha256:sha(b)});}
 try{
  mkdirSync(join(root,'archives'),{mode:0o700});mkdirSync(join(root,'texts'),{mode:0o700});
  write('Cargo.lock',lock);write('inventory.json',inventoryBytes);write('sources.json',sourcesBytes);
  for(const [hash,b] of texts)write('texts/'+hash+'.txt',b);
  // Verify each source archive against the lock immediately before copying; no extraction.
  for(const a of items){const b=read(join(archivesRoot,a.path),16*1024*1024);if(b.length!==a.bytes||sha(b)!==a.sha256)throw Error('review archive mismatch');write(a.path,b);}
  write('README.txt',Buffer.from('OFFLINE REVIEW PACKET — NOT RELEASE CLEARED\nOriginal locked archives and collected license materials only.\nMissing full texts and all review-required entries remain unresolved.\nNo extraction, build correspondence, publisher authentication, complete notices, SDK terms, modifications, product source or recipient publication is established.\nDo not treat this packet as a compliant source offer or shipped dependency inventory.\n'));
  const manifest={schema:1,acceptance:'offline-source-review-packet-only',complete:false,published:false,distributionCleared:false,lockSha256,inventorySha256:sha(inventoryBytes),sourcesSha256:sha(sourcesBytes),packages:items.length,references,texts:texts.size,archiveBytes:totalArchives,missingFullTexts:items.filter(p=>p.review==='missing-license-text').map(p=>p.name+'@'+p.version),reviewRequired:items.filter(p=>p.review==='text-collected-review-required').length,files};
  writeFileSync(join(root,'review.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx',mode:0o600});return root;
 }catch(e){try{rmSync(root,{recursive:true,force:true});}catch{}throw e;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const a=process.argv.slice(2);if(a.length!==6||a[0]!=='--lock'||a[2]!=='--inventory'||a[4]!=='--archives')throw Error('explicit review inputs required');console.log('SOURCE_REVIEW_PACKET '+packageSourceReview({lockPath:a[1],inventoryRoot:a[3],archivesRoot:a[5]}));}
 catch{console.error('SOURCE_REVIEW_PACKET_FAILED');process.exitCode=1;}
}
