// Explicit current-source debug build + copy-only runtime packaging. No install.
import {spawnSync} from 'node:child_process';
import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {checkedResult,hashFile,assertStableSource,verifyBundle} from './package-probe.mjs';
import {packageRuntimeProbe,verifyEmbeddedRuntime} from './package-runtime-probe.mjs';
import {verifyBundleNotices} from './bundle-notices.mjs';
import {verifyRuntime} from './stage-node-runtime.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const APP='MOSS T0 Probe.app',EXE='Contents/MacOS/moss-desktop-probe';
import {buildInputStamp,BUILD_INPUTS} from './build-input-stamp.mjs';
export {buildInputStamp,BUILD_INPUTS};
function run(command,args,cwd=ROOT,timeout=30000){return checkedResult(spawnSync(command,args,{cwd,encoding:'utf8',timeout,maxBuffer:8*1024*1024}));}
export function buildRuntimeProbe(runtime){
 if(process.platform!=='darwin'||process.arch!=='arm64')throw new Error('build platform unsupported');
 verifyRuntime(runtime);
 const before=buildInputStamp();
 run(process.execPath,[join(ROOT,'node_modules/@tauri-apps/cli/tauri.js'),'build','--debug','--bundles','app'],join(ROOT,'desktop'),20*60*1000);
 const built=join(ROOT,'desktop/src-tauri/target/debug'),buildBinarySha256=hashFile(join(built,'moss-desktop-probe'));
 const intermediate=mkdtempSync(join(tmpdir(),'moss-runtime-build-'));let output;
 try{
  const source=join(intermediate,APP);
  run('/usr/bin/ditto',[join(built,'bundle/macos',APP),source]);
  if(hashFile(join(source,EXE))!==buildBinarySha256)throw new Error('current build copy mismatch');
  run('/usr/bin/codesign',['--force','--sign','-',source]);
  const sealed=verifyBundle(source,hashFile(join(source,EXE)));
  output=packageRuntimeProbe(source,runtime);
  const hashes=verifyEmbeddedRuntime(join(output,APP));
  const frontendNotices=verifyBundleNotices(join(output,APP),join(ROOT,'dist/desktop-probe/THIRD_PARTY_LICENSES.txt'));
  assertStableSource(before,buildInputStamp());
  writeFileSync(join(output,'build.json'),JSON.stringify({schema:1,identity:'dev.starcore.moss.t0-probe',profile:'debug',...before,buildInputScope:BUILD_INPUTS,buildBinarySha256,preRuntimeBinarySha256:sealed.binarySha256,...hashes,frontendNotices,builtAt:new Date().toISOString(),acceptance:'current-source-debug-build-and-local-seal-only',installed:false,launched:false,notarized:false,releaseRuntimeEnabled:false})+'\n',{flag:'wx',mode:0o600});
  return output;
 }catch(error){if(output)try{rmSync(output,{recursive:true,force:true});}catch{/* owned residue possible */}throw error;}
 finally{try{rmSync(intermediate,{recursive:true,force:true});}catch{/* owned residue possible; not source */}}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv.length!==4||process.argv[2]!=='--runtime')throw new Error('explicit runtime required');
  console.log('CURRENT_RUNTIME_PROBE_BUILT '+buildRuntimeProbe(resolve(process.argv[3])));
 }catch{console.error('CURRENT_RUNTIME_PROBE_BUILD_FAILED');process.exitCode=1;}
}
