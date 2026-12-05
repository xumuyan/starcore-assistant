// Explicit lifecycle only; no automatic startup, capture or hidden retries.
export function createVoiceLifecycle({invoke, publish}) {
 let mounted=true, pending=false;
 let state={phase:'disabled',microphone:false,revision:0};
 const snapshot=()=>({...state,pending});
 const emit=()=>{if(mounted)publish(snapshot());};
 async function run(command){
  if(!mounted||pending||!['voice_open','voice_status','voice_close'].includes(command))return false;
  pending=true;emit();
  try {
   const result=await invoke(command);
   if(command==='voice_close'){
    if(!result||result.open!==false||Object.keys(result).length!==1)throw Error('invalid close receipt');
    state={phase:'disabled',microphone:false,revision:state.revision+1};
   }else{
    if(!result||result.type!=='status'||typeof result.microphone!=='boolean'||result.active!==false||Object.keys(result).some(key=>!['type','microphone','active'].includes(key)))throw Error('invalid status receipt');
    state={phase:'ready',microphone:result.microphone,revision:state.revision+1};
   }
   return true;
  }catch{
   state={...state,phase:'uncertain',revision:state.revision+1};return false;
  }finally{pending=false;emit();}
 }
 return {run,snapshot,dispose(){mounted=false;}};
}
