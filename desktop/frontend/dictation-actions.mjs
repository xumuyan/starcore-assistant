// Write receipts are not execution receipts. Cancellation closes/reaps the native
// helper, but Node stop acceptance is still not an ASR settlement guarantee.
export function createDictationActions({invoke,retire,stopNode,publish}){
 let task=null,finishSent=false,cancelled=false,alive=true;
 const emit=phase=>{if(alive)publish(phase);};
 function run(kind){
  if(!alive||!['finish','cancel'].includes(kind))return Promise.resolve(false);
  if(task){
   if(kind==='cancel'&&!cancelled)return task.then(()=>run('cancel'));
   return task;
  }
  if(cancelled||(kind==='finish'&&finishSent))return Promise.resolve(false);
  if(kind==='cancel')cancelled=true;
  const operation=async()=>{
   try{
    if(kind==='finish'){
     // Even an ambiguous finish is not retried against the same session.
     finishSent=true;
     const r=await invoke('voice_send',{action:{type:'finish'}});
     if(r?.accepted!==true)throw Error('unconfirmed finish');
     emit('finish-written');return true;
    }
    // Retire the consumer before issuing either stop. Do not skip Node cleanup
    // when native close fails; wait all outcomes rather than Promise.all fail-fast.
    const consumer=Promise.resolve().then(()=>retire());
    const results=await Promise.allSettled([
     Promise.resolve().then(()=>invoke('voice_close')),
     Promise.resolve().then(()=>stopNode()),consumer
    ]);
    const [native,node,drained]=results;
    if(drained.status!=='fulfilled'||native.status!=='fulfilled'||native.value?.open!==false||Object.keys(native.value).length!==1||node.status!=='fulfilled'||node.value!==true)throw Error('unconfirmed cancellation');
    emit('native-closed-node-stop-requested');return true;
   }catch{emit('uncertain');return false;}
  };
  task=Promise.resolve().then(operation).finally(()=>{task=null;});return task;
 }
 return {run,pending:()=>task!==null,dispose(){alive=false;}};
}
