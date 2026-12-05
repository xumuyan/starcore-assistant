// One explicit event consumer. Never retries ambiguous writes or releases native
// ownership on dispose. The caller must close the helper to settle a failure.
export function createDictationPump({invoke,transfer,finish,isIdle,publish,delay=()=>new Promise(r=>setTimeout(r,25))}){
 let pending=false,retired=false,stop=false,owner=null,count=0,ended=false,endCount=null,terminal=false,task=null;
 const emit=value=>{if(!retired)publish(value);};
 async function consume(id){
  if(pending||retired||typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))return false;
  if(terminal||(owner!==null&&owner!==id))return false;
  owner=id;pending=true;stop=false;
  try{
   while(!stop&&!retired){
    if(!isIdle()){await delay();continue;}
    const result=await invoke('voice_next');
    if(!result||typeof result.audioPending!=='boolean'||!Object.hasOwn(result,'event'))throw Error('invalid event');
    if(retired)break;
    const e=result.event;
    if(e!==null){
     if(typeof e!=='object'||Array.isArray(e))throw Error('invalid event object');
     if(['recording','segment','recordingEnded','silence'].includes(e.type)&&e.id!==id)throw Error('missing event identity');
     if(typeof e.type!=='string'||(e.id!==undefined&&e.id!==id))throw Error('event identity mismatch');
     if(['error','cancelled'].includes(e.type))throw Error('capture ended unsuccessfully');
     if(e.type==='silence'){
      if(count||result.audioPending)throw Error('silence after audio');
      terminal=true;emit({phase:'silent',count});return false;
     }
     if(e.type==='recordingEnded'){
      if(ended||!Number.isInteger(e.count)||e.count<1||e.count>8)throw Error('invalid end count');
      ended=true;endCount=e.count;
     }
    }
    if(result.audioPending){
     if(count===8||!await transfer(id))throw Error('transfer unconfirmed');
     count++;emit({phase:'transferred',count});continue;
    }
    // A null read after recordingEnded establishes the event queue was drained.
    // Never finalize on a write receipt or before the last Node request ACK.
    if(!stop&&ended&&!e&&isIdle()){
     if(!count||count!==endCount||!await finish(id,count))throw Error('finish unconfirmed');
     terminal=true;emit({phase:'submitted',count});return true;
    }
    await delay();
   }
   emit({phase:'paused',count});return false;
  }catch{terminal=true;emit({phase:'uncertain',count});return false;}
  finally{pending=false;}
 }
 function run(id){
  if(task)return Promise.resolve(false);
  // Reserve the externally observable lifetime before the first invoke.
  task=Promise.resolve().then(()=>consume(id)).finally(()=>{task=null;});return task;
 }
 return {run,settled:()=>task??Promise.resolve(),pause(){stop=true;},dispose(){retired=true;stop=true;},pending:()=>pending};
}
