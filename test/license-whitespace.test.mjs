import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

test('only pinned JNI Apache EOF blanks are exempt; upstream bytes and other whitespace checks remain',t=>{
 const root=mkdtempSync(join(tmpdir(),'moss-license-whitespace-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 const git=(...args)=>spawnSync('git',['-c','core.whitespace=blank-at-eol,blank-at-eof,space-before-tab',...args],{cwd:root,encoding:'utf8',timeout:5000});
 assert.equal(git('init','-q').status,0);
 writeFileSync(join(root,'.gitattributes'),readFileSync(new URL('../.gitattributes',import.meta.url)));
 const relative='licenses/native-supplements/jni-license-apache.txt';
 mkdirSync(join(root,'licenses/native-supplements'),{recursive:true});
 const bytes=readFileSync(new URL('../'+relative,import.meta.url));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'c6596eb7be8581c18be736c846fb9173b69eccf6ef94c5135893ec56bd92ba08');
 assert.ok(bytes.toString().endsWith('\n\n'));
 writeFileSync(join(root,relative),bytes);
 assert.equal(git('add','.').status,0);
 assert.equal(git('diff','--cached','--check').status,0);
 // Exact path rule must not hide whitespace errors in other material or code.
 for(const name of ['app.mjs','licenses/native-supplements/other.txt']){
  writeFileSync(join(root,name),'line\n\n');assert.equal(git('add',name).status,0);
  const result=git('diff','--cached','--check');assert.equal(result.status,2);assert.match(result.stdout,/new blank line at EOF/);
  writeFileSync(join(root,name),'line\n');assert.equal(git('add',name).status,0);
 }
 writeFileSync(join(root,relative),Buffer.concat([bytes,Buffer.from('changed  \n')]));
 assert.equal(git('add',relative).status,0);
 const result=git('diff','--cached','--check');assert.equal(result.status,2);assert.match(result.stdout,/trailing whitespace/);
 const attr=git('check-attr','text','whitespace','--',relative);assert.equal(attr.status,0);
 assert.match(attr.stdout,/text: unset/);assert.match(attr.stdout,/whitespace: -blank-at-eof/);
});
