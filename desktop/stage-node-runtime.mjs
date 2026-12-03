// Offline, explicit artifact preparation only. Never installs, signs, downloads
// or enables the product's release runtime. Hash pins were checked against the
// official Node HTTPS SHASUMS256.txt; this is not detached-signature verification.
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {constants,openSync,closeSync,fstatSync,readSync,writeFileSync,mkdtempSync,chmodSync,rmSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export const NODE_RUNTIME=Object.freeze({
 version:'24.15.0',platform:'darwin',arch:'arm64',
 archive:'node-v24.15.0-darwin-arm64.tar.xz',
 archiveSha256:'af5cfaeafe603aaf7599f287fd9d100bb41f16794f49788fa59dd3f25546930f',
 binarySha256:'3200fbd9f7fd4410426dd541e10d1ab829d3472f270d743c7fabd1696c03fe32',
 licenseSha256:'4573185d56580da2b890ba34a85a409257640f1c5632eade4300137266194d18',
 checksums:'https://nodejs.org/dist/v24.15.0/SHASUMS256.txt',
});
export function checkedRuntimeCommand(result){
 if(result.error||result.signal||result.status!==0)throw new Error('runtime command failed');
 return result.stdout;
}
function run(command,args,options={}){
 return checkedRuntimeCommand(spawnSync(command,args,{env:{},encoding:null,timeout:10000,maxBuffer:128*1024*1024,...options}));
}
function readRuntimeFile(path,maximum){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const stat=fstatSync(fd);
  if(!stat.isFile()||stat.size<1||stat.size>maximum)throw new Error('invalid runtime file');
  const bytes=Buffer.alloc(stat.size);let offset=0;
  while(offset<bytes.length){const n=readSync(fd,bytes,offset,bytes.length-offset,null);if(!n)throw new Error('runtime file changed');offset+=n;}
  if(readSync(fd,Buffer.alloc(1),0,1,null)!==0)throw new Error('runtime file changed');
  return bytes;
 }finally{closeSync(fd);}
}
export function readPinnedFile(path,expected,maximum){
 const bytes=readRuntimeFile(path,maximum);
 if(createHash('sha256').update(bytes).digest('hex')!==expected)throw new Error('runtime hash mismatch');
 return bytes;
}
export function runtimeManifest(){return {schema:1,...NODE_RUNTIME,acceptance:'offline-staged-only',installed:false,signedByProduct:false};}
export function validateRuntimeManifest(manifest){
 if(JSON.stringify(manifest)!==JSON.stringify(runtimeManifest()))throw new Error('invalid runtime manifest');
 return manifest;
}
export function readRuntimeManifest(path){
 // Apply the same opened-descriptor/type/size/link checks before decoding.
 // Fatal UTF-8 prevents replacement characters from hiding invalid input bytes.
 const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(readRuntimeFile(path,4096));
 return validateRuntimeManifest(JSON.parse(text));
}
export function verifyRuntime(directory){
 const binary=join(directory,'node'),license=join(directory,'LICENSE');
 readPinnedFile(binary,NODE_RUNTIME.binarySha256,128*1024*1024);
 readPinnedFile(license,NODE_RUNTIME.licenseSha256,1024*1024);
 const expected=readRuntimeManifest(join(directory,'manifest.json'));
 return {binary,license,...expected};
}
export function stageNodeRuntime(archive){
 if(process.platform!==NODE_RUNTIME.platform||process.arch!==NODE_RUNTIME.arch)throw new Error('runtime platform not supported');
 // Verify bytes before invoking any archive parser; never extract a user path
 // tree. Private immutable-input snapshot closes the archive-path swap window.
 const bytes=readPinnedFile(archive,NODE_RUNTIME.archiveSha256,64*1024*1024);
 const directory=realpathSync(mkdtempSync(join(tmpdir(),'moss-node-runtime-')));
 try{
  chmodSync(directory,0o700);
  const snapshot=join(directory,'archive.tar.xz');writeFileSync(snapshot,bytes,{flag:'wx',mode:0o600});
  for(const [member,name,mode,hash,max] of [
   ['bin/node','node',0o700,NODE_RUNTIME.binarySha256,128*1024*1024],
   ['LICENSE','LICENSE',0o600,NODE_RUNTIME.licenseSha256,1024*1024],
  ]){
   const output=run('/usr/bin/tar',['-xOf',snapshot,`node-v24.15.0-darwin-arm64/${member}`],{maxBuffer:max});
   const path=join(directory,name);writeFileSync(path,output,{flag:'wx',mode});readPinnedFile(path,hash,max);
  }
  rmSync(snapshot);
  const binary=join(directory,'node');
  const output=run(binary,['--input-type=module','-e',"import {DatabaseSync} from 'node:sqlite'; const db=new DatabaseSync(':memory:'); db.close(); console.log(JSON.stringify([process.versions.node,process.platform,process.arch]));"],{cwd:directory,maxBuffer:4096});
  if(String(output).trim()!==JSON.stringify([NODE_RUNTIME.version,NODE_RUNTIME.platform,NODE_RUNTIME.arch]))throw new Error('runtime capability mismatch');
  writeFileSync(join(directory,'manifest.json'),JSON.stringify(runtimeManifest())+'\n',{flag:'wx',mode:0o600});
  verifyRuntime(directory);return directory;
 }catch(error){try{rmSync(directory,{recursive:true,force:true});}catch{/* report original error; owned residue may remain */}throw error;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv.length!==4)throw new Error('explicit --archive or --verify required');
  if(process.argv[2]==='--archive')console.log('NODE_RUNTIME_STAGED '+stageNodeRuntime(resolve(process.argv[3])));
  else if(process.argv[2]==='--verify'){verifyRuntime(resolve(process.argv[3]));console.log('NODE_RUNTIME_VERIFIED (offline integrity only; not distribution acceptance)');}
  else throw new Error('unsupported runtime operation');
 }catch{console.error('NODE_RUNTIME_FAILED');process.exitCode=1;}
}
