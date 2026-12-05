// Explicit local-file inference only. No microphone, playback, model discovery,
// production host or transcript logging. Model authorization belongs to caller.
import {readFileSync,statSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,isAbsolute,join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {buildASR} from './build-asr.mjs';
export function wavePCM(bytes){
 if(bytes.length<12||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WAVE'||bytes.readUInt32LE(4)!==bytes.length-8)throw Error('invalid WAV');
 let format,pcm;
 for(let i=12;i<bytes.length;){
  if(i+8>bytes.length)throw Error('invalid WAV chunk');
  const name=bytes.toString('ascii',i,i+4),size=bytes.readUInt32LE(i+4),end=i+8+size;
  if(end>bytes.length)throw Error('invalid WAV chunk');
  if(name==='fmt '){if(format||size<16)throw Error('invalid WAV format');format=bytes.subarray(i+8,end);}
  if(name==='data'){if(pcm)throw Error('duplicate WAV data');pcm=bytes.subarray(i+8,end);}
  i=end+(size%2);
 }
 if(!format||format.readUInt16LE(0)!==3||format.readUInt16LE(2)!==1||format.readUInt32LE(4)!==16000||format.readUInt32LE(8)!==64000||format.readUInt16LE(12)!==4||format.readUInt16LE(14)!==32)throw Error('requires Float32LE mono 16k WAV');
 if(!pcm||pcm.length<3200||pcm.length>1536000||pcm.length%4)throw Error('invalid PCM length');
 for(let i=0;i<pcm.length;i+=4)if(!Number.isFinite(pcm.readFloatLE(i))||Math.abs(pcm.readFloatLE(i))>2)throw Error('invalid PCM sample');
 return pcm;
}
const normalized=text=>text.normalize('NFKC').replace(/[\p{P}\p{Z}\s]/gu,'');
export async function checkRealASR({model,wav,expected}){
 if(!isAbsolute(model??'')||!isAbsolute(wav??'')||typeof expected!=='string'||!normalized(expected)||expected.length>8000)throw Error('explicit model, WAV and expected text required');
 if(!statSync(model).isFile()||statSync(wav).size>2*1024*1024)throw Error('invalid inference input');
 const pcm=wavePCM(readFileSync(wav));const output=mkdtempSync(join(tmpdir(),'moss-real-asr-'));let asr;
 try{
  await buildASR(output);const {LocalASR}=await import(pathToFileURL(join(output,'asr.mjs')));asr=new LocalASR();
  const start=Date.now(),backend=await asr.load(model),loaded=Date.now();
  const text=await asr.transcribe(pcm.toString('base64'),'沐言');
  if(normalized(text)!==normalized(expected))throw Error('recognition did not match expected text');
  return {matched:true,backend,loadMs:loaded-start,totalMs:Date.now()-start,samples:pcm.length/4};
 }finally{try{await asr?.dispose();}finally{rmSync(output,{recursive:true,force:true});}}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  if(process.argv.length!==5)throw Error('explicit inputs required');
  console.log('REAL_ASR '+JSON.stringify(await checkRealASR({model:process.argv[2],wav:process.argv[3],expected:process.argv[4]})));
 }catch{console.error('REAL_ASR_FAILED');process.exitCode=1;}
}
