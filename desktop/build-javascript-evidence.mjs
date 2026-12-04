// Opt-in isolated JS build observation; not a complete build attestation.
import {buildFrontend,noticePackages,licenseFiles,root as ROOT} from './build-frontend.mjs';
import {bundleSidecarEvidence} from './build-sidecar.mjs';
import {version as esbuildVersion} from 'esbuild';
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync,readFileSync,writeFileSync,mkdtempSync,mkdirSync,readdirSync,rmSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
const MAX_FILE=16*1024*1024,MAX_TOTAL=128*1024*1024;
export function observeJavaScriptInputs(root,metafiles){
 const names=[...new Set(metafiles.flatMap(m=>Object.keys(m.inputs)))].sort();
 if(!names.length||names.length>10000)throw Error('JS input count invalid');
 let total=0;
 function read(name){
  if(typeof name!=='string'||isAbsolute(name)||name.includes('\\')||/[\x00-\x1f\x7f]/.test(name)||name.split('/').some(p=>!p||p==='.'||p==='..')||!['desktop/','src/','node_modules/'].some(p=>name.startsWith(p))&&!['package.json','package-lock.json'].includes(name))throw Error('JS input path invalid');
  let path=root;for(const part of name.split('/')){path=join(path,part);if(lstatSync(path).isSymbolicLink())throw Error('JS input link rejected');}
  const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
  try{
   const stat=fstatSync(fd);if(!stat.isFile()||stat.size>MAX_FILE)throw Error('JS input type/size invalid');
   total+=stat.size;if(total>MAX_TOTAL)throw Error('JS input total exceeded');
   const bytes=Buffer.alloc(stat.size+1);let n=0,count;while(n<bytes.length&&(count=readSync(fd,bytes,n,bytes.length-n,null))!==0)n+=count;
   if(n!==stat.size)throw Error('JS input changed');return bytes.subarray(0,n);
  }finally{closeSync(fd);}
 }
 const lockBytes=read('package-lock.json'),lock=JSON.parse(lockBytes);
 if(lock.lockfileVersion!==3||!lock.packages)throw Error('unsupported npm lock');
 const inputs=names.map(path=>{const bytes=read(path);return{path,bytes:bytes.length,sha256:sha(bytes)};});
 const packagePaths=[...new Set(names.filter(p=>p.startsWith('node_modules/')).map(p=>{
  const parts=p.split('/'),last=parts.lastIndexOf('node_modules');return parts.slice(0,last+1+(parts[last+1]?.startsWith('@')?2:1)).join('/');
 }))].sort();
 const packages=packagePaths.map(path=>{
  const bytes=read(path+'/package.json'),pkg=JSON.parse(bytes),pin=lock.packages[path];
  if(!pin||pin.link||pin.version!==pkg.version||typeof pin.integrity!=='string'||!/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(pin.integrity)||typeof pkg.name!=='string')throw Error('npm package lock mismatch');
  return{path,name:pkg.name,version:pkg.version,manifestSha256:sha(bytes),lockIntegrity:pin.integrity,integrityVerified:false};
 });
 return{inputs,packages,packageLockSha256:sha(lockBytes),acceptance:'post-build-esbuild-input-observation-only',concurrentMutationExcluded:false,npmArchiveIntegrityVerified:false};
}
export async function buildJavaScriptEvidence(){
 const output=mkdtempSync(join(tmpdir(),'moss-js-build-'));
 try{
  const frontend=join(output,'frontend');mkdirSync(frontend,{mode:0o700});
  const page=await buildFrontend(frontend,{probe:true});
  const sidecar=await bundleSidecarEvidence();
  writeFileSync(join(output,'service-sidecar.cjs'),sidecar.code,{mode:0o600,flag:'wx'});
  writeFileSync(join(output,'restore-worker.cjs'),sidecar.worker.outputFiles[0].contents,{mode:0o600,flag:'wx'});
  const inputs=observeJavaScriptInputs(ROOT,[page.metafile,sidecar.worker.metafile,sidecar.result.metafile]);
  const artifacts=['service-sidecar.cjs','restore-worker.cjs',...readdirSync(frontend).sort().map(n=>'frontend/'+n)].map(path=>{
   const bytes=readFileSync(join(output,path));return{path,bytes:bytes.length,sha256:sha(bytes)};
  });
  // HTML transformation and notices are outside esbuild's input graph.
  const auxiliary=observeJavaScriptInputs(ROOT,[{inputs:Object.fromEntries(['desktop/frontend/index.html','desktop/build-frontend.mjs','desktop/build-sidecar.mjs','desktop/build-javascript-evidence.mjs',...[...noticePackages,'@tauri-apps/api','motion'].flatMap(name=>['node_modules/'+name+'/package.json','node_modules/'+name+'/'+(licenseFiles[name]??'LICENSE')])].map(p=>[p,{}]))}]);
  const graphs=[['frontend',page.metafile],['restore-worker',sidecar.worker.metafile],['sidecar',sidecar.result.metafile]].map(([name,meta])=>({name,inputs:Object.keys(meta.inputs).sort(),outputs:Object.values(meta.outputs).map(o=>({bytes:o.bytes,inputs:o.inputs,imports:o.imports}))}));
  const evidence={schema:1,tools:{node:process.version,esbuild:esbuildVersion,binaryHashesVerified:false},graphs,...inputs,auxiliaryInputs:auxiliary.inputs,auxiliaryPackages:auxiliary.packages,artifacts,scope:'frontend-and-sidecar-only',nativeBuild:false,installed:false,complete:false};
  writeFileSync(join(output,'evidence.json'),JSON.stringify(evidence,null,2)+'\n',{mode:0o600,flag:'wx'});return output;
 }catch(e){rmSync(output,{recursive:true,force:true});throw e;}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{if(process.argv.length!==3||process.argv[2]!=='--isolated')throw Error('explicit isolated build required');console.log('JS_BUILD_EVIDENCE '+await buildJavaScriptEvidence());}
 catch{console.error('JS_BUILD_EVIDENCE_FAILED');process.exitCode=1;}
}
