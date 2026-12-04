// Synthetic input transport failure only; ASR queue/memory remain real, with
// the same gated synthetic load used by the output-loss test.
import './assistant-broken-output-hook.mjs';
process.stdin.on('data', chunk => {
  if (!chunk.includes(Buffer.from('fixtureBreakInput'))) return;
  // Run after the host has consumed complete commands in this chunk.
  setImmediate(() => {
    if (process.env.MOSS_TEST_INPUT_FAILURE === 'error') {
      const error = new Error('synthetic input failure'); error.code = 'EIO';
      process.stdin.destroy(error);
    } else process.stdin.destroy();
  });
});
process.stdin.on('close', () => setImmediate(() => process.stderr.write(JSON.stringify({type:'fixture-input-closed'})+'\n')));
