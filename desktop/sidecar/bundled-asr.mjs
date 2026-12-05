// Lazy capability: construction/startup never loads native code or a model.
// Rust supplies only a fixed, validated application resource path. No fallback
// to cwd, NODE_PATH, user model directories or developer library overrides.
import {pathToFileURL} from 'node:url';
import {isAbsolute,basename} from 'node:path';
export function createBundledASR({entry=process.env.MOSS_ASR_ENTRY,loadModule=url=>import(url)}={}) {
 let owned,loading,retired=false;
 async function get(){
  if(retired)throw Error('audio capability retired');
  if(!loading){
   if(typeof entry!=='string'||!isAbsolute(entry)||basename(entry)!=='asr.mjs')throw Error('bundled audio unavailable');
   loading=Promise.resolve().then(()=>loadModule(pathToFileURL(entry).href)).then(module=>{
    if(typeof module.LocalASR!=='function')throw Error('invalid bundled audio');
    owned=new module.LocalASR();return owned;
   });
  }
  return loading;
 }
 return {
  async load(path){return (await get()).load(path);},
  async transcribe(...args){return (await get()).transcribe(...args);},
  async dispose(){if(retired)return;retired=true;if(loading){try{await loading;}catch{return;}}if(owned)await owned.dispose();},
 };
}
