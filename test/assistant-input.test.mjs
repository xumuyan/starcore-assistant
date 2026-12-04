import test from 'node:test';
import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {createInterface} from 'node:readline';
import {createAssistantInput} from '../src/assistant-input.mjs';

function collect(factory,chunks){
 const stream=new PassThrough(),input=factory(stream),lines=[];
 input.on('line',line=>lines.push(line));
 return new Promise(resolve=>{input.on('close',()=>resolve(lines));for(const chunk of chunks)stream.write(chunk);stream.end();});
}
test('bounded input matches readline UTF8 CR LF CRLF and final fragment at every split',async()=>{
 const bytes=Buffer.from('合成🙂\r\n\r\nalpha\rbeta\n\n尾🙂');
 const expected=await collect(stream=>createInterface({input:stream,crlfDelay:Infinity}),[bytes]);
 for(let at=0;at<=bytes.length;at++)assert.deepEqual(await collect(createAssistantInput,[bytes.subarray(0,at),bytes.subarray(at)]),expected);
 assert.deepEqual(await collect(createAssistantInput,[...bytes].map(byte=>Buffer.from([byte]))),expected);
});
test('input length uses UTF16 units and accepts exact limit, drops only oversized line',async()=>{
 assert.deepEqual(await collect(stream=>createAssistantInput(stream,{limit:4}),[Buffer.from('🙂🙂\n12345\r\nok\n')]),['🙂🙂','ok']);
});
test('unterminated oversized input is discarded without retaining fragments and recovers after delimiter',()=>{
 const stream=new PassThrough(),input=createAssistantInput(stream,{limit:8192}),lines=[];input.on('line',line=>lines.push(line));
 for(let i=0;i<8192;i++)stream.write('x');
 assert.equal(input.bufferedLength,8192);assert.ok(input.bufferedSegments<=3);
 stream.write('y');assert.equal(input.bufferedLength,0);assert.equal(input.bufferedSegments,0);
 for(let i=0;i<100;i++)stream.write(Buffer.alloc(4096,120));
 assert.equal(input.bufferedLength,0);assert.equal(input.bufferedSegments,0);assert.deepEqual(lines,[]);
 stream.write('\r');stream.write('\nnext\n');assert.deepEqual(lines,['next']);stream.end();
});
test('oversized EOF fragment never becomes a line',async()=>{
 assert.deepEqual(await collect(stream=>createAssistantInput(stream,{limit:4}),[Buffer.from('ok\n12345')]),['ok']);
});
test('stop discards pending UTF8 and all remaining lines even inside the current chunk',async()=>{
 const stream=new PassThrough(),input=createAssistantInput(stream),lines=[];let closes=0;
 input.on('line',line=>{lines.push(line);input.stop();});input.on('close',()=>closes++);
 stream.write('first\nsecond\npartial');assert.deepEqual(lines,['first']);assert.equal(input.bufferedLength,0);
 const closed=new Promise(resolve=>input.once('close',resolve));
 stream.write(Buffer.from([0xf0,0x9f]));stream.end();await closed;assert.equal(input.bufferedLength,0);
 assert.equal(closes,1);assert.equal(stream.listenerCount('data'),0);
});
test('invalid and incomplete UTF8 preserve readline replacement behavior',async()=>{
 const chunks=[Buffer.from([0xff,0x0a,0xf0,0x9f])];
 assert.deepEqual(await collect(createAssistantInput,chunks),await collect(stream=>createInterface({input:stream,crlfDelay:Infinity}),chunks));
});
