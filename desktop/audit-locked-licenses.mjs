// Explicit offline all-lock inventory from existing Cargo metadata and sources.
// No metadata command, downloads, extraction, builds or shared-cache mutation.
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {sourceLockEntries} from './stage-native-sources.mjs';
import {collectNativeLicenses,writeCollection} from './audit-native-licenses.mjs';
const SOURCE='registry+https://github.com/rust-lang/crates.io-index';
const sha=b=>createHash('sha256').update(b).digest('hex');
function read(path,limit){
 if(!isAbsolute(path))throw Error('absolute inventory input required');
 let current=resolve(path,'..');
 for(;;){if(lstatSync(current).isSymbolicLink())throw Error('linked inventory ancestor');const parent=resolve(current,'..');if(parent===current)break;current=parent;}
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const stat=fstatSync(fd);if(!stat.isFile()||!stat.size||stat.size>limit)throw Error('invalid inventory input');
  const b=Buffer.alloc(stat.size+1);let n=0,r;while(n<b.length&&(r=readSync(fd,b,n,b.length-n,null)))n+=r;
  if(n!==stat.size)throw Error('inventory input changed');return b.subarray(0,n);
 }finally{closeSync(fd);}
}
export function validateLockedMetadata(metadata,lock){
 const entries=sourceLockEntries(lock);
 if(!metadata||metadata.version!==1||!Array.isArray(metadata.packages)||!Array.isArray(metadata.resolve?.nodes)||!metadata.packages.length||metadata.packages.length>2000||metadata.resolve.nodes.length!==metadata.packages.length||entries.size!==metadata.packages.length)throw Error('locked metadata membership mismatch');
 const seen=new Set(),ids=new Set();
 for(const p of metadata.packages){
  const key=p.name+'@'+p.version,e=entries.get(key);
  if(!e||seen.has(key)||typeof p.id!=='string'||ids.has(p.id))throw Error('locked metadata identity mismatch');seen.add(key);ids.add(p.id);
  if(p.id===metadata.resolve.root){if(p.name!=='moss-desktop-probe'||p.source!==null||e.source!==undefined)throw Error('locked workspace mismatch');}
  else if(p.source!==SOURCE||e.source!==SOURCE||!/^[a-f0-9]{64}$/.test(e.checksum??''))throw Error('locked registry mismatch');
 }
 if(!ids.has(metadata.resolve.root)||new Set(metadata.resolve.nodes.map(n=>n.id)).size!==ids.size||metadata.resolve.nodes.some(n=>!ids.has(n.id)||!Array.isArray(n.dependencies)||n.dependencies.some(id=>!ids.has(id))))throw Error('locked resolve mismatch');
}
export function auditLockedLicenses({metadataPath,lockPath,sourceRoot,supplementRoot}){
 for(const path of [sourceRoot,supplementRoot]){
  if(!isAbsolute(path)||lstatSync(path).isSymbolicLink()||!lstatSync(path).isDirectory())throw Error('invalid inventory directory');
 }
 const metadataBytes=read(metadataPath,16*1024*1024),lock=read(lockPath,4*1024*1024);
 const metadata=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(metadataBytes));
 validateLockedMetadata(metadata,lock);
 const collected=collectNativeLicenses(metadata,sourceRoot,supplementRoot);
 collected.inventory={...collected.inventory,target:'all-lock-resolve-platforms',lockMembershipVerified:true,metadataSha256:sha(metadataBytes),archiveIntegrityVerified:false,sourceSnapshotImmutable:false};
 // Never overwrite earlier inventories. Membership/collection fails before output exists.
 const directory=mkdtempSync(join(tmpdir(),'moss-lock-licenses-'));
 try{return writeCollection(directory,collected,sha(lock));}
 catch(error){try{rmSync(directory,{recursive:true,force:true});}catch{}throw error;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const a=process.argv.slice(2);
  if(a.length!==8||a[0]!=='--metadata'||a[2]!=='--lock'||a[4]!=='--sources'||a[6]!=='--supplements')throw Error('explicit inventory inputs required');
  console.log('LOCKED_LICENSE_INVENTORY '+auditLockedLicenses({metadataPath:a[1],lockPath:a[3],sourceRoot:a[5],supplementRoot:a[7]}));
 }catch{console.error('LOCKED_LICENSE_INVENTORY_FAILED');process.exitCode=1;}
}
