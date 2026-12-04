// Scoped observation only: no private workspace enumeration or build attestation.
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {constants,openSync,closeSync,fstatSync,lstatSync,readSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
export const BUILD_INPUTS=Object.freeze(['desktop','src','package.json','package-lock.json']);
function git(args,root){
 const r=spawnSync('git',args,{cwd:root,encoding:'utf8',timeout:30000,maxBuffer:8*1024*1024});
 if(r.error||r.signal||r.status!==0)throw Error('build input git failed');return r.stdout;
}
function inputDigest(root,path){
 if(path.includes('\\')||/[\x00-\x1f\x7f]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..')||!BUILD_INPUTS.some(p=>path===p||(['desktop','src'].includes(p)&&path.startsWith(p+'/'))))throw Error('unsupported build input path');
 let current=root;
 for(const part of path.split('/')){current=join(current,part);if(lstatSync(current).isSymbolicLink())throw Error('unsupported build input');}
 const fd=openSync(current,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const stat=fstatSync(fd);if(!stat.isFile()||stat.size>16*1024*1024)throw Error('unsupported build input');
  const hash=createHash('sha256'),buffer=Buffer.alloc(64*1024);let total=0,n;
  while((n=readSync(fd,buffer,0,Math.min(buffer.length,stat.size-total+1),null))!==0){total+=n;if(total>stat.size)throw Error('build input changed');hash.update(buffer.subarray(0,n));}
  if(total!==stat.size)throw Error('build input changed');return{mode:stat.mode&0o777,digest:hash.digest()};
 }finally{closeSync(fd);}
}
export function buildInputStamp(root=ROOT){
 const commit=git(['rev-parse','HEAD'],root).trim();
 const paths=[...new Set(git(['ls-files','-z','--cached','--others','--exclude-standard','--',...BUILD_INPUTS],root).split('\0').filter(Boolean))].sort();
 if(!paths.length||paths.length>10000)throw Error('build input count invalid');
 const hash=createHash('sha256');
 for(const path of paths){const {mode,digest}=inputDigest(root,path);hash.update(JSON.stringify([path,mode]));hash.update(digest);}
 const dirty=git(['status','--porcelain','--untracked-files=all','--',...BUILD_INPUTS],root).length>0;
 return {commit,dirty,sourceSha256:hash.digest('hex')};
}
