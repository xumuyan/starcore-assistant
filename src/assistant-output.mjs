import {finished} from 'node:stream/promises';

// The host calls this only after stopping admission and settling every producer.
// finish means writable completion, not parent ACK, UI paint or user reading.
export async function finishAssistantOutput(output) {
  const completion = finished(output, {readable: false, cleanup: true});
  try { output.end(); }
  catch (error) {
    // Observe a later stream rejection even when end itself throws.
    completion.catch(() => {});
    throw error;
  }
  await completion;
}
