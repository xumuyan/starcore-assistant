import test from 'node:test';
import assert from 'node:assert/strict';
import { createProtocolOutput } from '../test-helpers/protocol-output.mjs';
const session='00000000-0000-4000-8000-000000000001';
const ready=`SESSION_READY 1 ${session}\n`;
const response=JSON.stringify({session,sequence:1,event:{content:'合成🙂字幕'}})+'\n';

test('partial session and JSON prefixes never qualify as complete responses',()=>{
 for(const line of [ready,response])for(let at=1;at<Buffer.byteLength(line);at++){
  const output=createProtocolOutput(),bytes=Buffer.from(line);
  output.append(bytes.subarray(0,at));assert.deepEqual(output.lines(),[]);
  output.append(bytes.subarray(at));assert.deepEqual(output.lines(),[line.slice(0,-1)]);assert.equal(output.text(),line);
 }
});
test('bytewise UTF8 and multiple lines retain exact text and omit incomplete EOF suffix',()=>{
 const output=createProtocolOutput(),complete=ready+response+'PONG 2\n',suffix='SESSION_READY 3 ';
 for(const byte of Buffer.from(complete+suffix))output.append(Buffer.from([byte]));
 assert.deepEqual(output.lines(),[ready.slice(0,-1),response.slice(0,-1),'PONG 2']);
 assert.equal(output.text(),complete+suffix);
 assert.deepEqual(JSON.parse(output.lines()[1]).event,{content:'合成🙂字幕'});
});
test('an incomplete UTF8 suffix cannot enter a completed protocol line',()=>{
 const output=createProtocolOutput();output.append(Buffer.from('PONG 1\n'));output.append(Buffer.from([0xe5,0x90]));
 assert.deepEqual(output.lines(),['PONG 1']);assert.equal(output.text(),'PONG 1\n');
 output.append(Buffer.from([0x88,10]));assert.deepEqual(output.lines(),['PONG 1','合']);
});
