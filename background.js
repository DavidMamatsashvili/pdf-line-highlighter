chrome.action.onClicked.addListener((tab) => {
  const source = tab.url && /^(https?):/i.test(tab.url) ? tab.url : '';
  const viewer = new URL(chrome.runtime.getURL('index.html'));
  if (source) viewer.searchParams.set('source', source);
  // Native browser PDF viewers are protected pages. Replace the current tab so
  // reading stays in the same tab, while Back returns to the original PDF.
  chrome.tabs.update(tab.id, { url: viewer.toString() });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== 'load-pdf-url') return;
  fetch(message.url)
    .then((response) => {
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      return response.arrayBuffer();
    })
    .then((data) => sendResponse({ ok: true, data }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});
