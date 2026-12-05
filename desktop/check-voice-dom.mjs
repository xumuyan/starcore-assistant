// Actual nonpersistent WKWebView, synthetic events only; no speech/clipboard write; synthetic lifecycle transport.
import {build} from 'esbuild';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
if(process.platform!=='darwin') throw Error('macOS required');
const root=resolve(import.meta.dirname,'..'),dir=mkdtempSync(join(tmpdir(),'moss-voice-dom-'));
try{
 await build({absWorkingDir:root,entryPoints:['test/fixtures/voice-controls-dom.jsx'],outfile:join(dir,'fixture.js'),bundle:true,format:'iife',target:'safari16',define:{'process.env.NODE_ENV':'"production"'}});
 writeFileSync(join(dir,'index.html'),'<meta charset="utf-8"><div id="root"></div><script src="fixture.js"></script>');
 execFileSync('swiftc',['-parse-as-library',join(root,'test/fixtures/voice-controls-webview.swift'),'-o',join(dir,'check')],{timeout:120000,stdio:'pipe'});
 process.stdout.write(execFileSync(join(dir,'check'),[dir],{timeout:30000,encoding:'utf8'}));
}finally{rmSync(dir,{recursive:true,force:true});}
