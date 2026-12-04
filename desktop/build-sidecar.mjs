import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
export async function bundleSidecarEvidence() {
  const worker = await build({
    absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
    entryPoints: ['desktop/sidecar/restore-worker-entry.mjs'], bundle: true,
    platform: 'node', target: 'node24', format: 'cjs', write: false,
    minify: true, metafile: true, legalComments: 'none',
  });
  for (const output of Object.values(worker.metafile.outputs)) {
    if (output.imports.some(item => !item.path.startsWith('node:'))) throw new Error('unexpected restore worker dependency');
  }
  const result = await build({
    absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
    entryPoints: ['desktop/sidecar/service-bootstrap.mjs'], bundle: true,
    define: { 'import.meta.url': 'undefined', MOSS_RESTORE_WORKER_SOURCE: JSON.stringify(worker.outputFiles[0].text) },
    platform: 'node', target: 'node24', format: 'cjs', write: false,
    minify: true, metafile: true, legalComments: 'none',
  });
  if (worker.warnings.length || result.warnings.length) throw new Error('sidecar bundle warning');
  // Only Node builtins may remain external; never load user-resolvable modules.
  for (const output of Object.values(result.metafile.outputs)) {
    if (output.imports.some(item => !item.path.startsWith('node:'))) throw new Error('unexpected sidecar dependency');
  }
  const code = result.outputFiles[0].text;
  if (Buffer.byteLength(code) > 100_000) throw new Error('sidecar eval budget exceeded');
  return { code, worker, result };
}
export async function bundleSidecar() {
  return (await bundleSidecarEvidence()).code;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('build output required');
  await writeFile(process.argv[2], await bundleSidecar());
}
