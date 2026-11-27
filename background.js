const endpoint = 'https://integrate.api.nvidia.com/v1/chat/completions';
const token = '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';

const models = [
  'nvidia/nemotron-3.5-lightning-30b-a3b',
  'nvidia/nemotron-3.5-bolt-e4b',
  'nvidia/nemotron-3.5-super-vl-120b-a12b',
  'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning'
];

const instruction = `You are an MCQ answer engine. The user will paste raw text taken from an exam page. It contains a multiple-choice question and its options, possibly mixed with page clutter.
Find the question, cross-check every option, then commit.
Reply with ONLY the single capital letter of the correct option (A, B, C, or D). No explanation, no punctuation, no other text.`;

async function request(messages, maxTokens) {
  let lastError = '';
  let noThinking = true;

  for (const model of models) {
    try {
      const body = {
        model,
        messages,
        temperature: 0.1,
        top_p: 0.7,
        max_tokens: maxTokens,
        stream: false
      };
      if (noThinking) body.chat_template_kwargs = { enable_thinking: false };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + token,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        lastError = data.message || data.error?.message || ('HTTP ' + res.status);
        if (res.status === 400 && noThinking) {
          noThinking = false;
          continue;
        }
        if (res.status === 404 || res.status === 410 || /model|end of life/i.test(lastError)) continue;
        throw new Error(lastError);
      }

      const msg = data.choices?.[0]?.message || {};
      const text = msg.content || msg.reasoning_content;
      if (!text) throw new Error('Empty response');
      return text.trim();
    } catch (err) {
      lastError = err.message || String(err);
    }
  }

  throw new Error(lastError || 'All models failed');
}

function pickLetter(text) {
  const m = String(text).match(/\b([A-Z])\b/);
  return m ? m[1] : '';
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === 'askAI') {
    request([
      { role: 'system', content: instruction },
      { role: 'user', content: String(msg.question || '').slice(0, 6000) }
    ], 256)
      .then(text => {
        const letter = pickLetter(text);
        sendResponse(letter ? { ok: true, letter } : { ok: true, reason: 'no_answer' });
      })
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (msg.action === 'testAI') {
    request([{ role: 'user', content: 'Reply with exactly: OK' }], 64)
      .then(text => sendResponse({ ok: true, answer: text }))
      .catch(err => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'askAI') return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || !/^https?:\/\//.test(tab.url || '')) return;

    const payload = { action: 'triggerAI', mode: 'auto' };

    try {
      await chrome.tabs.sendMessage(tab.id, payload);
    } catch (e) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: false },
        files: ['content.js']
      });
      await chrome.tabs.sendMessage(tab.id, payload);
    }
  } catch (e) {}
});
