// Root-level package notices from actual esbuild inputs; not legal clearance.
import {constants,openSync,closeSync,fstatSync,readSync,lstatSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

export function frontendPackagePaths(metafile) {
  const inputs=Object.keys(metafile.inputs);
  if(inputs.length>10000)throw Error('frontend notice input limit');
  const paths=new Set();
  for(const path of inputs){
    if(!path.startsWith('node_modules/'))continue;
    if(path.includes('\\')||/[\x00-\x1f\x7f]/.test(path)||path.split('/').some(p=>!p||p==='.'||p==='..'))throw Error('frontend notice path invalid');
    const parts=path.split('/'),last=parts.lastIndexOf('node_modules');
    const end=last+1+(parts[last+1]?.startsWith('@')?2:1);
    if(end>=parts.length)throw Error('frontend notice package invalid');
    paths.add(parts.slice(0,end).join('/'));
  }
  return [...paths].sort();
}

export function collectFrontendNotices(root,metafile) {
  let total=0;
  const inputs=[],sections=[];
  function safe(path){
    let current=root;
    for(const part of path.split('/')){current=join(current,part);if(lstatSync(current).isSymbolicLink())throw Error('frontend notice link rejected');}
    return current;
  }
  function read(path){
    const fd=openSync(safe(path),constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
    try{
      const s=fstatSync(fd);
      if(!s.isFile()||!s.size||s.size>1024*1024)throw Error('frontend notice file invalid');
      total+=s.size;if(total>16*1024*1024)throw Error('frontend notice total exceeded');
      const b=Buffer.alloc(s.size+1);let n=0,k;
      while(n<b.length&&(k=readSync(fd,b,n,b.length-n,null))!==0)n+=k;
      if(n!==s.size)throw Error('frontend notice changed');
      inputs.push(path);
      return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b.subarray(0,n));
    }finally{closeSync(fd);}
  }
  for(const path of frontendPackagePaths(metafile)){
    const pkg=JSON.parse(read(path+'/package.json'));
    if(typeof pkg.name!=='string'||typeof pkg.version!=='string'||typeof pkg.license!=='string'||[pkg.name,pkg.version,pkg.license].some(s=>!s||s.length>512||/[\x00-\x1f\x7f]/.test(s)))throw Error('frontend notice manifest invalid');
    const entries=readdirSync(safe(path));
    if(entries.length>20000)throw Error('frontend notice directory limit');
    const names=entries.filter(n=>/^(licen[sc]es?|copying|notices?|copyrights?)([._-]|$)/i.test(n)).sort();
    if(!names.length||names.length>100)throw Error('frontend notices missing or excessive');
    // Keep all root alternatives/declarations as separate attributed raw text sections.
    const texts=names.map(name=>({name,text:read(path+'/'+name)}));
    sections.push(`## ${pkg.name}@${pkg.version}\n\nPackage path: ${path}\nDeclared license: ${pkg.license}\n\n`+texts.map(({name,text})=>`### ${name}\n\n${text}\n`).join('\n'));
  }
  if(!sections.length)throw Error('frontend package notices missing');
  return {text:sections.join('\n'),inputs};
}
