// Controlled local stdout termination, not a natural parent pipe failure.
import './assistant-broken-output-hook.mjs';
process.stdin.on('data', chunk => {
  if (!chunk.includes(Buffer.from('fixtureCloseOutput'))) return;
  setImmediate(() => {
    if (process.env.MOSS_TEST_OUTPUT_END === 'finish') process.stdout.end();
    else process.stdout.destroy();
  });
});
for (const type of ['finish', 'close']) process.stdout.on(type, () => {
  setImmediate(() => process.stderr.write(JSON.stringify({type:'fixture-output-terminal',terminal:type})+'\n'));
});
