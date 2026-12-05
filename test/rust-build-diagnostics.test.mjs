import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
test('mac Rust build rejects zero-exit broken post-link warnings and keeps explicit unstripped symbols',()=>{
 const output=execFileSync('python3',['-c',`
import sys, subprocess
sys.path.insert(0,'client')
from rust_build import build_rust_host
for message, code, accepted in [('',0,True),('warning: unused variable',0,True),('warning: stripping debug info with rust-objcopy failed',0,False),('Library not loaded: @rpath/libLLVM.dylib',0,False),('error: missing manifest in toolchain',0,False),('',1,False)]:
 def run(args, **kwargs):
  assert args == ['/explicit/cargo','build','--release','--quiet','--locked']
  assert kwargs['env']['CARGO_PROFILE_RELEASE_STRIP'] == 'none'
  assert kwargs['timeout'] == 300
  return subprocess.CompletedProcess(args,code,stdout='',stderr=message)
 try:
  build_rust_host('/explicit/cargo','/synthetic',run=run)
  assert accepted
 except RuntimeError:
  assert not accepted
print('RUST_DIAGNOSTICS_OK')
`],{encoding:'utf8',timeout:5000});assert.match(output,/RUST_DIAGNOSTICS_OK/);
});
test('repository pins local Rust toolchain rather than changing user stable default',()=>{
 const source=readFileSync(new URL('../rust-toolchain.toml',import.meta.url),'utf8');assert.match(source,/channel = "1.100.0"/);assert.match(source,/profile = "minimal"/);
 const build=readFileSync(new URL('../client/build.py',import.meta.url),'utf8');assert.match(build,/build_rust_host\(cargo, root \/ 'rust-host'\)/);
});
