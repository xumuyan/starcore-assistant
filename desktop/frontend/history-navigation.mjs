// Cursor-only navigation: retain one displayed page, never a transcript cache.
// Feed only history events admitted by the session controller. Failed/cancelled
// requests do not call accept, so neither the page nor its return path advances.
export function createHistoryNavigation() {
  let page = null, trail = [], truncated = false;
  const limit = 64;
  function snapshot() {
    return Object.freeze({ page, newer: trail.at(-1) ?? null, depth: trail.length, truncated });
  }
  function reset() { page = null; trail = []; truncated = false; return snapshot(); }
  function accept(event) {
    if (page && event.session === page.session && event.revision <= page.revision) return snapshot();
    if (!page || (event.query ?? '') !== (page.query ?? '') || event.session !== page.session || event.before === Number.MAX_SAFE_INTEGER) { trail = []; truncated = false; }
    else if (event.before === trail.at(-1)) trail.pop();
    else if (event.before === page.next && event.before < page.before) {
      // Preserve unrestricted older browsing. Only the oldest return cursor is
      // evicted, never a database record or the current page.
      if (trail.length === limit) { trail.shift(); truncated = true; }
      trail.push(page.before);
    } else if (event.before !== page.before) { trail = []; truncated = false; }
    page = event;
    return snapshot();
  }
  return { accept, reset, snapshot };
}
