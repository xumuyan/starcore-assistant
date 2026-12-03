// Copy-only runtime packaging rehearsal, not a production installer or launcher.
import {spawnSync} from 'node:child_process';
import {lstatSync,readdirSync,mkdtempSync,mkdirSync,writeFileSync,rmSync,realpathSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {hashFile,hashTree,validateIdentity,checkedResult} from './package-probe.mjs';
import {NODE_RUNTIME,verifyRuntime,readPinnedFile,readRuntimeManifest,runtimeManifest} from './stage-node-runtime.mjs';
const APP='MOSS T0 Probe.app';
export const RUNTIME_BINARY='Contents/MacOS/node';
export const RUNTIME_RESOURCES='Contents/Resources/node-runtime';
function run(command,args){return checkedResult(spawnSync(command,args,{env:{},encoding:'utf8',timeout:30000,maxBuffer:1024*1024}));}
// Reject links throughout the input tree, not just the executable. Only the
// isolated probe identity is accepted; this intentionally excludes frameworks
// with symlinks and is not a general-purpose app copier.
export function validateProbeTree(app){
 let count=0;
 function walk(path){
  if(++count>10000)throw new Error('probe tree limit');
  const stat=lstatSync(path);
  if(stat.isSymbolicLink()||(!stat.isDirectory()&&!stat.isFile()))throw new Error('unsafe probe entry');
  if(stat.isDirectory())for(const entry of readdirSync(path))walk(join(path,entry));
 }
 if(!lstatSync(app).isDirectory()||lstatSync(app).isSymbolicLink())throw new Error('probe directory required');
 walk(app);
 for(const path of ['Contents/Info.plist','Contents/MacOS/moss-desktop-probe'])if(!lstatSync(join(app,path)).isFile())throw new Error('probe file required');
}
export function assertRuntimeSlotsEmpty(app){
 for(const path of [RUNTIME_BINARY,RUNTIME_RESOURCES]){
  try{lstatSync(join(app,path));}catch(error){if(error.code==='ENOENT')continue;throw error;}
  throw new Error('runtime destination already exists');
 }
}
export function verifyEmbeddedRuntime(app){
 validateProbeTree(app);
 readPinnedFile(join(app,RUNTIME_BINARY),NODE_RUNTIME.binarySha256,128*1024*1024);
 readPinnedFile(join(app,RUNTIME_RESOURCES,'LICENSE'),NODE_RUNTIME.licenseSha256,1024*1024);
 readRuntimeManifest(join(app,RUNTIME_RESOURCES,'manifest.json'));
 run('/usr/bin/codesign',['--verify','--strict',join(app,RUNTIME_BINARY)]);
 run('/usr/bin/codesign',['--verify','--deep','--strict',app]);
 validateIdentity(JSON.parse(run('/usr/bin/plutil',['-convert','json','-o','-',join(app,'Contents/Info.plist')])));
 return {binarySha256:hashFile(join(app,'Contents/MacOS/moss-desktop-probe')),bundleSha256:hashTree(app)};
}
export function packageRuntimeProbe(source,runtime){
 if(process.platform!=='darwin'||process.arch!=='arm64')throw new Error('runtime package platform unsupported');
 validateProbeTree(source);assertRuntimeSlotsEmpty(source);
 validateIdentity(JSON.parse(run('/usr/bin/plutil',['-convert','json','-o','-',join(source,'Contents/Info.plist')])));
 run('/usr/bin/codesign',['--verify','--deep','--strict',source]);
 verifyRuntime(runtime);
 // Retain the official Node signature and exact pinned bytes. Signing it again
 // would change the hash; product Developer ID re-signing requires a new policy.
 run('/usr/bin/codesign',['--verify','--strict',join(runtime,'node')]);
 const before=hashTree(source),binary=hashFile(join(source,'Contents/MacOS/moss-desktop-probe'));
 const directory=realpathSync(mkdtempSync(join(tmpdir(),'moss-runtime-package-')));
 try{
  const app=join(directory,APP);run('/usr/bin/ditto',[source,app]);
  validateProbeTree(app);assertRuntimeSlotsEmpty(app);
  if(hashTree(app)!==before)throw new Error('probe copy mismatch');
  mkdirSync(join(app,RUNTIME_RESOURCES),{recursive:true,mode:0o700});
  writeFileSync(join(app,RUNTIME_BINARY),readPinnedFile(join(runtime,'node'),NODE_RUNTIME.binarySha256,128*1024*1024),{flag:'wx',mode:0o700});
  writeFileSync(join(app,RUNTIME_RESOURCES,'LICENSE'),readPinnedFile(join(runtime,'LICENSE'),NODE_RUNTIME.licenseSha256,1024*1024),{flag:'wx',mode:0o600});
  readRuntimeManifest(join(runtime,'manifest.json'));
  writeFileSync(join(app,RUNTIME_RESOURCES,'manifest.json'),JSON.stringify(runtimeManifest())+'\n',{flag:'wx',mode:0o600});
  if(hashFile(join(app,'Contents/MacOS/moss-desktop-probe'))!==binary)throw new Error('probe executable changed before seal');
  // Outer sealing can update the main executable signature: record both hashes.
  // Seal only our new outer copy. Never re-sign or update the supplied source.
  run('/usr/bin/codesign',['--force','--sign','-',app]);
  const hashes=verifyEmbeddedRuntime(app);
  if(hashTree(source)!==before)throw new Error('probe source changed');
  verifyRuntime(runtime);
  writeFileSync(join(directory,'packaging.json'),JSON.stringify({schema:1,identity:'dev.starcore.moss.t0-probe',sourceBundleSha256:before,sourceBinarySha256:binary,...hashes,runtime:NODE_RUNTIME,acceptance:'copy-and-ad-hoc-seal-only',sourceProvenance:'supplied-probe-not-current-build-proof',installed:false,launched:false,notarized:false,releaseRuntimeEnabled:false})+'\n',{flag:'wx',mode:0o600});
  return directory;
 }catch(error){try{rmSync(directory,{recursive:true,force:true});}catch{/* owned residue possible; preserve original error */}throw error;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv.length!==6||process.argv[2]!=='--probe'||process.argv[4]!=='--runtime')throw new Error('explicit probe and runtime required');
  console.log('RUNTIME_PROBE_PACKAGED '+packageRuntimeProbe(resolve(process.argv[3]),resolve(process.argv[5])));
 }catch{console.error('RUNTIME_PROBE_PACKAGE_FAILED');process.exitCode=1;}
}
