import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,symlinkSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {collectFrontendNotices,frontendPackagePaths} from '../desktop/frontend-notices.mjs';
import {buildFrontend,root} from '../desktop/build-frontend.mjs';
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'moss-notices-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const path='node_modules/@scope/pkg',pkg=join(dir,path);mkdirSync(pkg,{recursive:true});
 writeFileSync(join(pkg,'package.json'),JSON.stringify({name:'@scope/pkg',version:'1.0.0',license:'MIT OR Apache-2.0'}));
 writeFileSync(join(pkg,'LICENSE-MIT'),'raw copyright\r\nMIT terms\r\n');writeFileSync(join(pkg,'NOTICE'),'notice unchanged\n');
 return{dir,pkg,meta:{inputs:{[path+'/index.js']:{},[path+'/other.js']:{}}}};
}
test('notices deduplicate actual scoped/nested package inputs and preserve alternatives and bytes',t=>{
 const f=fixture(t),r=collectFrontendNotices(f.dir,f.meta);
 assert.equal(r.inputs.length,3);assert.equal(r.text.split('## @scope/pkg@').length,2);
 assert.ok(r.text.includes('MIT OR Apache-2.0'));assert.ok(r.text.includes('raw copyright\r\nMIT terms\r\n'));assert.ok(r.text.includes('notice unchanged\n'));
 assert.deepEqual(frontendPackagePaths({inputs:{'node_modules/x/node_modules/@s/y/a.js':{}}}),['node_modules/x/node_modules/@s/y']);
});
test('notices fail closed on missing files, links, invalid encoding, oversized text and unsafe paths',t=>{
 const f=fixture(t),license=join(f.pkg,'LICENSE-MIT');
 writeFileSync(license,Buffer.from([255]));assert.throws(()=>collectFrontendNotices(f.dir,f.meta));
 writeFileSync(license,Buffer.alloc(1024*1024+1));assert.throws(()=>collectFrontendNotices(f.dir,f.meta),/file invalid/);
 rmSync(license);symlinkSync('package.json',license);assert.throws(()=>collectFrontendNotices(f.dir,f.meta),/link rejected/);
 rmSync(license);rmSync(join(f.pkg,'NOTICE'));assert.throws(()=>collectFrontendNotices(f.dir,f.meta),/missing/);
 for(const p of ['node_modules/x/../y.js','node_modules/x/line\nx','node_modules/@s'])assert.throws(()=>frontendPackagePaths({inputs:{[p]:{}}}));
});
test('actual preview and probe artifacts carry every graph package and all root notice text',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'moss-notice-build-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));
 for(const probe of [false,true]){
  const out=join(dir,probe?'probe':'preview'),result=await buildFrontend(out,{probe});
  const text=readFileSync(join(out,'THIRD_PARTY_LICENSES.txt'),'utf8');
  const paths=frontendPackagePaths(result.metafile);
  for(const path of paths){const p=JSON.parse(readFileSync(join(root,path,'package.json')));assert.ok(text.includes(`## ${p.name}@${p.version}\n`));}
  for(const name of ['framer-motion','motion-dom','motion-utils']){assert.equal(paths.includes('node_modules/'+name),probe);if(probe)assert.ok(text.includes(readFileSync(join(root,'node_modules',name,'LICENSE.md'),'utf8')));else assert.ok(!text.includes(`## ${name}@`));}
  for(const path of result.noticeInputs.filter(p=>!p.endsWith('package.json')))assert.ok(text.includes(readFileSync(join(root,path),'utf8')),path);
  if(probe){assert.ok(text.includes('### LICENSE-APACHE-2.0'));assert.ok(text.includes('### LICENSE.spdx'));}
 }
});
