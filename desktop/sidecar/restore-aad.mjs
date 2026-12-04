// Validation-local scratch, consumed synchronously by Decipheriv.setAAD.
// Never share between validations or retain a returned view across another call.
export function createRestoreAAD() {
  const prefix = 'jarvis/v1/message/';
  // Positive safe integer IDs have at most 16 decimal digits.
  const bytes = Buffer.alloc(prefix.length + 16);
  bytes.write(prefix, 0, 'ascii');
  const views = Array.from({ length: 16 }, (_, i) => bytes.subarray(0, prefix.length + i + 1));
  return id => {
    if (!Number.isSafeInteger(id) || id < 1) throw new Error('invalid retained session');
    const decimal = String(id);
    bytes.write(decimal, prefix.length, decimal.length, 'ascii');
    return views[decimal.length - 1];
  };
}
