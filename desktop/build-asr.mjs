// Build fixed macOS ARM64 development resource; no runtime dependency discovery.
import {build} from 'esbuild';
import {readFileSync,mkdirSync,writeFileSync,copyFileSync,chmodSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
export async function buildASR(output){
 if(process.platform!=='darwin'||process.arch!=='arm64')throw Error('ASR resource requires macOS ARM64');
 const root=resolve(import.meta.dirname,'..');
 const packages=['transcribe-cpp','koffi','@koromix/koffi-darwin-arm64','@transcribe-cpp/darwin-arm64-metal'];
 const lock=JSON.parse(readFileSync(join(root,'package-lock.json')));
 for(const name of packages){const dir=join(root,'node_modules',name);if(lstatSync(dir).isSymbolicLink())throw Error('ASR package link');const pkg=JSON.parse(readFileSync(join(dir,'package.json')));if(lock.packages['node_modules/'+name]?.version!==pkg.version)throw Error('ASR package version mismatch');}
 const files=['koffi.node','libggml-base.dylib','libggml-cpu.dylib','libggml-metal.dylib','libggml.dylib','libtranscribe.dylib'];
 const loader=`import {fileURLToPath} from 'node:url';export function resolveLibrary(){const dir=fileURLToPath(new URL('.',import.meta.url));return {libraryPath:fileURLToPath(new URL('./libtranscribe.dylib',import.meta.url)),artifactDir:dir,provider:null,backends:['metal','cpu']}}`;
 const koffi=`import {createRequire} from 'node:module';const native=createRequire(import.meta.url)('./koffi.node');export default native;`;
 const result=await build({absWorkingDir:root,entryPoints:['src/assistant-asr.mjs'],bundle:true,platform:'node',target:'node24',format:'esm',write:false,minify:true,legalComments:'none',plugins:[{name:'fixed-asr-native-paths',setup(b){
  b.onLoad({filter:/transcribe-cpp\/dist\/version\.js$/},()=>({contents:`export function baseVersion(v){return /^\\d+(?:\\.\\d+)*/.exec(v.trim())?.[0]??v.trim()}export const OUR_VERSION=${JSON.stringify(lock.packages['node_modules/transcribe-cpp'].version)};`,loader:'js'}));
  b.onLoad({filter:/transcribe-cpp\/dist\/loader\.js$/},()=>({contents:loader,loader:'js'}));
  b.onResolve({filter:/^koffi$/},()=>({path:'fixed-koffi',namespace:'fixed'}));
  b.onLoad({filter:/.*/,namespace:'fixed'},()=>({contents:koffi,loader:'js'}));
 }}]});
 if(result.warnings.length||result.outputFiles[0].contents.length>512*1024)throw Error('invalid ASR build');
 mkdirSync(output,{recursive:true,mode:0o700});
 writeFileSync(join(output,'asr.mjs'),result.outputFiles[0].contents,{mode:0o600});
 for(const name of files){const source=name==='koffi.node'?join(root,'node_modules/@koromix/koffi-darwin-arm64/darwin_arm64',name):join(root,'node_modules/@transcribe-cpp/darwin-arm64-metal',name);const stat=lstatSync(source);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>32*1024*1024)throw Error('invalid ASR binary');copyFileSync(source,join(output,name));chmodSync(join(output,name),0o600);}
 const licenses=['transcribe-cpp/LICENSE','koffi/LICENSE.txt','@transcribe-cpp/darwin-arm64-metal/licenses/LICENSE','@transcribe-cpp/darwin-arm64-metal/licenses/LICENSE.ggml','@transcribe-cpp/darwin-arm64-metal/licenses/LICENSE.miniz','@transcribe-cpp/darwin-arm64-metal/licenses/LICENSE.silero_vad'];
 writeFileSync(join(output,'THIRD_PARTY_LICENSES.txt'),licenses.map(name=>`\n=== ${name} ===\n`+readFileSync(join(root,'node_modules',name),'utf8')).join(''),{mode:0o600});
 return files;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await buildASR(resolve(process.argv[2]));
