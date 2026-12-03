// A predicate may reject an unexpected committed state. Catch it both during
// initial evaluation and MutationObserver delivery; never strand the Promise.
export function waitForRequestCommit(document, predicate, {
  Observer = MutationObserver, schedule = setTimeout, cancel = clearTimeout,
} = {}) {
  return new Promise((resolve, reject) => {
    let timer, settled = false;
    const observer = new Observer(check);
    function finish(error) {
      if (settled) return;
      settled = true; observer.disconnect(); cancel(timer);
      if (error) reject(error); else resolve();
    }
    function check() {
      if (settled) return;
      try { if (predicate()) finish(); } catch (error) { finish(error); }
    }
    observer.observe(document.documentElement, { subtree: true, attributes: true, childList: true, characterData: true });
    timer = schedule(() => finish(new Error('request commit timeout')), 4000);
    check();
  });
}
