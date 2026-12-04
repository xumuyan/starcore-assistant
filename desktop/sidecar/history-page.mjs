import { validHistoryQuery } from '../history-query.mjs';
// Bounded projection, not arbitrary database/service event forwarding.
export function validHistoryPage(page) {
  if (page.query !== undefined && (!validHistoryQuery(page.query) || !page.query)) return false;
  const positive = n => Number.isSafeInteger(n) && n > 0;
  if (!positive(page.before) || !Array.isArray(page.messages) || page.messages.length > 4) return false;
  let previous = 0;
  for (const row of page.messages) {
    if (!row || !positive(row.id) || row.id <= previous || row.id >= page.before || !['user', 'assistant'].includes(row.role) || typeof row.content !== 'string' || Array.from(row.content).length > 1000 || typeof row.truncated !== 'boolean') return false;
    previous = row.id;
  }
  if (page.query) return page.next === null || (positive(page.next) && page.next < page.before && (!page.messages.length || page.next <= page.messages[0].id));
  return page.next === null || (page.messages.length === 4 && page.next === page.messages[0].id);
}
