// Fixed synthetic expectations, never taken from the recovered payload itself.
export function recoveryHistoryContents(first) {
  return [first, '界'.repeat(1000), '🌌'.repeat(1001),
    ('</script>"' + String.fromCharCode(92, 10, 0x2028, 0x2029) + '<&').repeat(100)];
}
export function assertRecoveryHistory(rows, first) {
  const contents = recoveryHistoryContents(first);
  if (!rows || rows.children.length !== 4) throw new Error('history commit mismatch');
  for (let index = 0; index < 4; index++) {
    const row = rows.children[index], role = index % 2 ? 'assistant' : 'user';
    const text = Array.from(contents[index]);
    const expected = (role === 'user' ? '用户：' : '助理：') + text.slice(0, 1000).join('')
      + (text.length > 1000 ? '（预览已截断，原记录保留）' : '');
    const preview = row.children[0], button = row.children[1];
    if (row.children.length !== 2 || !preview || !button || preview.dataset.historyPreview === undefined
      || button.dataset.historyDetail === undefined || button.textContent !== '分段阅读全文'
      || preview.children.length !== 0 || row.dataset.historyRole !== role || preview.textContent !== expected) {
      throw new Error('history commit mismatch');
    }
  }
}
