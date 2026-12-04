// Dedicated child: real installed native binding, synthetic files only.
// Never force exit: the parent observes the actual natural process lifetime.
import assert from 'node:assert/strict';
import {readFileSync, realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, relative, isAbsolute} from 'node:path';
import {createHash} from 'node:crypto';
import {version, libraryPath} from 'transcribe-cpp';
import {LocalASR} from '../src/assistant-asr.mjs';

const root=process.argv[2];
assert.ok(isAbsolute(root));
const provider=dirname(createRequire(import.meta.url).resolve('@transcribe-cpp/darwin-arm64-metal/package.json'));
const library=realpathSync(libraryPath());
const within=relative(realpathSync(provider),library);
assert.ok(within&&!within.startsWith('..')&&!isAbsolute(within),'native library must come from installed provider');
const info=version();assert.equal(typeof info.version,'string');assert.ok(info.version.length>0);
const asr=new LocalASR();
for(const name of ['missing.gguf','invalid.gguf']){
 const file=join(root,name);
 const before=name==='invalid.gguf'?readFileSync(file):null;
 await assert.rejects(asr.load(file),error=>error instanceof Error);
 assert.equal(asr.path,null);assert.equal(asr.session,null);assert.equal(asr.model,null);
 await asr.dispose();
 assert.equal(await asr.exclusive(()=>42),42);
 if(before)assert.deepEqual(readFileSync(file),before);
}
console.log('ASR_NATIVE_FAILURE_CHECK '+JSON.stringify({
 platform:process.platform,arch:process.arch,version:info.version,
 librarySha256:createHash('sha256').update(readFileSync(library)).digest('hex'),
 cases:['missing','invalid'],state:'empty',
}));
