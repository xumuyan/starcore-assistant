// Test-only bounded metadata, never protocol contents, arguments or paths.
import {spawnResultDiagnostic} from './spawn-result-diagnostic.mjs';
export function observeProtocolLifecycle(child,{now=()=>performance.now()}={}){
 const start=now();let spawned=false,ready=false,exited=false,closed=false,spawnError=null;
 const onSpawn=()=>{spawned=true;};
 const onError=error=>{spawnError=JSON.parse(spawnResultDiagnostic({error},null)).code;};
 const onExit=()=>{exited=true;};const onClose=()=>{closed=true;};
 child.on('spawn',onSpawn);child.on('error',onError);child.on('exit',onExit);child.on('close',onClose);
 return {
  ready(){ready=true;},
  snapshot(){return {elapsedMs:Math.max(0,Math.round(now()-start)),spawned,ready,exited,closed,spawnError};},
  dispose(){child.removeListener('spawn',onSpawn);child.removeListener('error',onError);child.removeListener('exit',onExit);child.removeListener('close',onClose);},
 };
}
