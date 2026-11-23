document.getElementById('btnSync').addEventListener('click', async () => {
  const status = document.getElementById('status');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) return;
    await chrome.tabs.sendMessage(tab.id, { action: 'triggerAI', mode: 'auto' });
    status.textContent = 'Done';
  } catch (e) {
    status.textContent = 'Refresh the page and retry';
  }
});

document.getElementById('btnCheck').addEventListener('click', () => {
  const status = document.getElementById('status');
  status.textContent = 'Checking…';

  chrome.runtime.sendMessage({ action: 'testAI' }, (res) => {
    if (chrome.runtime.lastError) {
      status.textContent = 'Unavailable';
      return;
    }
    status.textContent = res && res.ok ? 'Up to date' : 'Retry later';
  });
});
