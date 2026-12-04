// Exact per-chunk byte count without a JavaScript callback for every byte.
// Newline is one byte, so no cross-chunk state or retained payload is needed.
export function countNewlines(chunk) {
  let count = 0;
  for (let at = chunk.indexOf(10); at !== -1; at = chunk.indexOf(10, at + 1)) count++;
  return count;
}
