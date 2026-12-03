// A repeated storage query may return the same ID. Identity alone is not proof
// that this click completed: require a newer committed event revision and ACK.
export async function queryStorageCommit(document, wait) {
  const node = document.querySelector('[data-request-storage]');
  const button = document.querySelector('[data-storage-query]');
  if (!node || !button || button.disabled) throw new Error('storage control unavailable');
  const before = node.dataset.storageRevision;
  button.click();
  await wait(() => node.dataset.storageRevision !== before
    && /^service-[A-Za-z0-9]{6}$/.test(node.textContent) && !button.disabled);
  return node.textContent;
}
