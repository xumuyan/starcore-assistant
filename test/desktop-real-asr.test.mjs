import {spawnResultDiagnostic} from '../test-helpers/spawn-result-diagnostic.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {wavePCM,checkRealASR} from '../desktop/check-real-asr.mjs';
function wave(){const b=Buffer.alloc(44+3200);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(3,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(64000,28);b.writeUInt16LE(4,32);b.writeUInt16LE(32,34);b.write('data',36);b.writeUInt32LE(3200,40);return b;}
test('explicit inference WAV decoder accepts only bounded Float32 mono 16k',()=>{
 assert.equal(wavePCM(wave()).length,3200);
 for(const change of [b=>b.writeUInt16LE(1,20),b=>b.writeUInt16LE(2,22),b=>b.writeUInt32LE(48000,24),b=>b.writeUInt32LE(999999,40),b=>b.writeFloatLE(NaN,44),b=>b.writeFloatLE(3,44),b=>b.writeUInt32LE(0,4)]){const b=wave();change(b);assert.throws(()=>wavePCM(b));}
 assert.throws(()=>wavePCM(Buffer.alloc(0)));
});
test('real inference never discovers models or accepts implicit/empty arguments',async()=>{
 for(const args of [{},{model:'relative',wav:'/x',expected:'a'},{model:'/x',wav:'/y',expected:'。'}])await assert.rejects(checkRealASR(args),/explicit/);
 const r=spawnSync(process.execPath,['desktop/check-real-asr.mjs'],{encoding:'utf8',timeout:5000});assert.equal(r.status,1);assert.equal(r.stdout,'');assert.equal(r.stderr.trim(),'REAL_ASR_FAILED');
});
test('local model weights remain ignored without ignoring the model instructions',()=>{
 const r=spawnSync('git',['check-ignore','models/example.gguf'],{encoding:'utf8',timeout:3000});assert.equal(r.status,0,spawnResultDiagnostic(r,3000));
 const ignore=readFileSync('.gitignore','utf8');assert.ok(ignore.includes('/models/*.gguf'));assert.ok(!ignore.includes('/models/\n'));
});
