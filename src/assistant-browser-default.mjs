import {spawn} from 'node:child_process';
import {isAbsolute} from 'node:path';

// Fixed protocol from the bundled, read-only native resolver. Wait for close,
// including after abort/error/overflow; killing is not proof of release.
export function resolveDefaultBrowser({helper, signal, launch = spawn} = {}) {
  if (typeof helper !== 'string' || !isAbsolute(helper) || signal?.aborted) return Promise.reject(new Error('default browser unavailable'));
  return new Promise((resolve,reject) => {
    let child, failed=false, killed=false, output='';
    const fail=()=>{
      failed=true;
      if (!killed && child) { killed=true; try { child.kill('SIGTERM'); } catch { /* Still own actual close. */ } }
    };
    try { child=launch(helper,['--resolve-default-browser'],{shell:false,stdio:['ignore','pipe','ignore']}); }
    catch { reject(new Error('default browser unavailable'));return; }
    child.once('error',fail);
    child.stdout.on('error',fail);
    child.stdout.on('data',chunk=>{
      if(failed)return;
      if(output.length+chunk.length>16){fail();return;}
      output+=chunk.toString('utf8');
    });
    child.once('close',(code,exitSignal)=>{
      signal?.removeEventListener('abort',fail);
      if(failed || code!==0 || exitSignal || !/^(safari|chrome|firefox|edge)\n$/.test(output))reject(new Error('default browser unavailable'));
      else resolve(output.slice(0,-1));
    });
    signal?.addEventListener('abort',fail,{once:true});
    if(signal?.aborted)fail();
  });
}
