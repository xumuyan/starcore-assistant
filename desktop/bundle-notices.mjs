// Distribution resource check, not license clearance or immutable build proof.
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync} from 'node:fs';
import {join,resolve,parse,relative} from 'node:path';
import {createHash} from 'node:crypto';
export const FRONTEND_NOTICE_RESOURCE='Contents/Resources/THIRD_PARTY_LICENSES.txt';
const MAX=16*1024*1024;
function read(path){
 const absolute=resolve(path);let current=parse(absolute).root;
 for(const part of relative(current,absolute).split('/')){current=join(current,part);if(lstatSync(current).isSymbolicLink())throw Error('notice resource link rejected');}
 const fd=openSync(absolute,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const s=fstatSync(fd);if(!s.isFile()||s.size===0||s.size>MAX)throw Error('notice resource size/type invalid');
  const b=Buffer.alloc(s.size+1);let n=0,k;while(n<b.length&&(k=readSync(fd,b,n,b.length-n,null))!==0)n+=k;
  if(n!==s.size)throw Error('notice resource changed');return b.subarray(0,n);
 }finally{closeSync(fd);}
}
export function verifyBundleNotices(app,source){
 const expected=read(source),actual=read(join(app,FRONTEND_NOTICE_RESOURCE));
 if(!expected.equals(actual))throw Error('notice resource differs from frontend');
 return {path:FRONTEND_NOTICE_RESOURCE,bytes:actual.length,sha256:createHash('sha256').update(actual).digest('hex'),acceptance:'frontend-notice-resource-byte-match-only'};
}
