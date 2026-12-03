// Bounded projection, not arbitrary database/service event forwarding.
export function validHistoryPage(page) {
  const positive = n => Number.isSafeInteger(n) && n > 0;
  if (!positive(page.before) || !Array.isArray(page.messages) || page.messages.length > 4) return false;
  let previous = 0;
  for (const row of page.messages) {
    if (!row || !positive(row.id) || row.id <= previous || row.id >= page.before || !['user', 'assistant'].includes(row.role) || typeof row.content !== 'string' || Array.from(row.content).length > 1000 || typeof row.truncated !== 'boolean') return false;
    previous = row.id;
  }
  return page.next === null || (page.messages.length === 4 && page.next === page.messages[0].id);
}
