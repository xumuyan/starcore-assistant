import {spawn} from 'node:child_process';
import {isAbsolute} from 'node:path';

// Fixed protocols from the bundled native helper. Opening is irreversible. Wait for close,
// including after abort/error/overflow; killing is not proof of release.
export function resolveDefaultBrowser(options = {}) { return runHelper(options, false); }
export function openDefaultBrowser(options = {}) { return runHelper(options, true); }
function runHelper({helper, signal, launch = spawn}, opening) {
  if (typeof helper !== 'string' || !isAbsolute(helper) || signal?.aborted) return Promise.reject(new Error('default browser unavailable'));
  return new Promise((resolve,reject) => {
    let child, failed=false, killed=false, output='';
    const fail=()=>{
      failed=true;
      if (!opening && !killed && child) { killed=true; try { child.kill('SIGTERM'); } catch { /* Still own actual close. */ } }
    };
    try { child=launch(helper,[opening ? '--open-default-browser' : '--resolve-default-browser'],{shell:false,stdio:['ignore','pipe','ignore']}); }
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
      if(failed || code!==0 || exitSignal || !(opening ? /^opened\n$/ : /^(safari|chrome|firefox|edge|system)\n$/).test(output))reject(new Error('default browser unavailable'));
      else resolve(output.slice(0,-1));
    });
    if (!opening) {
      signal?.addEventListener('abort',fail,{once:true});
      if(signal?.aborted)fail();
    }
  });
}
