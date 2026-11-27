const halt = function(e) {
  e.stopImmediatePropagation();
  e.preventDefault();
};

function guardVisibility() {
  Object.defineProperty(document, 'hidden', {
    get: function() { return false; },
    configurable: true
  });

  Object.defineProperty(document, 'visibilityState', {
    get: function() { return 'visible'; },
    configurable: true
  });

  Object.defineProperty(document, 'hasFocus', {
    value: function() { return true; },
    writable: true,
    configurable: true
  });

  document.addEventListener('visibilitychange', halt, true);
  document.addEventListener('pagehide', halt, true);
  window.addEventListener('blur', halt, true);
  window.addEventListener('focus', halt, true);
  window.addEventListener('focusout', halt, true);
  window.addEventListener('focusin', halt, true);
  document.addEventListener('blur', halt, true);
  document.addEventListener('focus', halt, true);

  const docAdd = document.addEventListener.bind(document);
  document.addEventListener = function(type, listener, options) {
    if (type === 'visibilitychange' || type === 'pagehide') return;
    return docAdd(type, listener, options);
  };

  const winAdd = window.addEventListener.bind(window);
  window.addEventListener = function(type, listener, options) {
    if (type === 'blur' || type === 'focus' || type === 'focusout' || type === 'focusin') return;
    return winAdd(type, listener, options);
  };

  setInterval(() => {
    if (document.hidden !== false) {
      Object.defineProperty(document, 'hidden', {
        get: function() { return false; },
        configurable: true
      });
    }
  }, 100);
}

function guardSelection() {
  document.addEventListener('copy', function(e) { e.stopImmediatePropagation(); }, true);
  document.addEventListener('cut', function(e) { e.stopImmediatePropagation(); }, true);
  document.addEventListener('paste', function(e) { e.stopImmediatePropagation(); }, true);
  document.addEventListener('selectstart', function(e) { e.stopImmediatePropagation(); }, true);
  document.addEventListener('mousedown', function(e) { e.stopImmediatePropagation(); }, true);
  document.addEventListener('contextmenu', function(e) { e.stopImmediatePropagation(); }, true);

  document.oncopy = null;
  document.oncut = null;
  document.onselectstart = null;

  function injectStyles() {
    if (!document.head) {
      setTimeout(injectStyles, 10);
      return;
    }

    const style = document.createElement('style');
    style.id = 'cb-text';
    style.innerHTML = `
      * {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
      body {
        -webkit-user-select: text !important;
        -moz-user-select: text !important;
        -ms-user-select: text !important;
        user-select: text !important;
      }
    `;
    document.head.appendChild(style);

    if (document.body) {
      document.body.style.userSelect = 'text';
      document.body.style.webkitUserSelect = 'text';
    }
  }

  injectStyles();

  setInterval(() => {
    if (document.body) {
      document.oncopy = null;
      document.oncut = null;
      document.onselectstart = null;
      document.body.oncopy = null;
      document.body.oncut = null;
      document.body.onselectstart = null;
    }
  }, 500);
}

function guardKeys() {
  const isCopyCombo = function(e) {
    if (!(e.ctrlKey || e.metaKey)) return false;
    return ['c', 'v', 'x', 'a'].indexOf(e.key.toLowerCase()) !== -1;
  };

  const block = function(e) {
    if (!isCopyCombo(e)) return;
    e.stopImmediatePropagation();
  };

  document.addEventListener('keydown', block, true);
  document.addEventListener('keyup', block, true);
}

function guardFullscreen() {
  const events = [
    'fullscreenchange',
    'webkitfullscreenchange',
    'mozfullscreenchange',
    'MSFullscreenChange',
    'webkitbeginfullscreen',
    'webkitendfullscreen'
  ];

  events.forEach(function(type) {
    document.addEventListener(type, halt, true);
  });

  const docAdd = document.addEventListener.bind(document);
  document.addEventListener = function(type, listener, options) {
    if (events.indexOf(type) !== -1) return;
    return docAdd(type, listener, options);
  };

  const props = [
    'fullscreenElement',
    'webkitFullscreenElement',
    'mozFullScreenElement',
    'msFullscreenElement'
  ];

  const getters = {};
  props.forEach(function(prop) {
    const d = Object.getOwnPropertyDescriptor(document, prop);
    if (d && d.get) getters[prop] = d.get.bind(document);
  });

  let fake = null;
  function fallback() {
    if (!fake) fake = document.documentElement || document.body || {};
    return fake;
  }

  props.forEach(function(prop) {
    Object.defineProperty(document, prop, {
      get: function() {
        const orig = getters[prop];
        const real = orig ? orig() : null;
        return real || fallback();
      },
      configurable: true
    });
  });
}

function guardPointer() {
  const isExit = function(e) {
    if (e.relatedTarget) return false;
    const t = e.target;
    return t === document || t === document.documentElement || t === document.body;
  };

  const block = function(e) {
    if (!isExit(e)) return;
    e.stopImmediatePropagation();
    e.preventDefault();
  };

  document.addEventListener('mouseleave', block, true);
  document.addEventListener('mouseout', block, true);
  window.addEventListener('mouseleave', block, true);
  window.addEventListener('mouseout', block, true);

  const docAdd = document.addEventListener.bind(document);
  document.addEventListener = function(type, listener, options) {
    if (type === 'mouseleave') return;
    return docAdd(type, listener, options);
  };
}

let busy = false;
let timer = null;
let px = window.innerWidth / 2;
let py = 120;
let lastKey = '';
let lastTick = 0;

function indicator() {
  let host = document.getElementById('__cb');
  if (host) return host;

  host = document.createElement('div');
  host.id = '__cb';

  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host {
        position: fixed;
        left: 12px;
        bottom: 12px;
        z-index: 2147483647;
        display: block;
        opacity: .32;
        pointer-events: none;
      }
      .row { display: flex; gap: 2px; }
      i {
        display: block;
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: #475569;
      }
      i.on { background: #f8fafc; }
      :host(.wait) i:not(:first-child) { opacity: 0; }
      :host(.wait) i:first-child { animation: pulse .7s infinite; }
      :host(.fault) i {
        background: #ef4444;
        opacity: .3;
        animation: pulse .7s infinite;
      }
      :host(.warn) i {
        background: #eab308;
        opacity: .3;
        animation: pulse .7s infinite;
      }
      @keyframes pulse { 50% { opacity: .08; } }
    </style>
    <div class="row"><i></i><i></i><i></i><i></i></div>
  `;

  (document.body || document.documentElement).appendChild(host);
  return host;
}

function clearIndicator() {
  const host = document.getElementById('__cb');
  if (host) {
    clearTimeout(host._timer);
    host.remove();
  }
  lastKey = '';
}

function resetDots() {
  const host = indicator();
  host.removeAttribute('class');
  host.shadowRoot.querySelectorAll('i').forEach(dot => {
    dot.removeAttribute('style');
    dot.classList.remove('on');
  });
  return host;
}

function stateWait() {
  const host = resetDots();
  host.setAttribute('class', 'wait');
  clearTimeout(host._timer);
}

function stateFault() {
  const host = resetDots();
  host.setAttribute('class', 'fault');
  clearTimeout(host._timer);
  host._timer = setTimeout(clearIndicator, 3000);
}

function stateWarn() {
  const host = resetDots();
  host.setAttribute('class', 'warn');
  clearTimeout(host._timer);
  host._timer = setTimeout(clearIndicator, 3000);
}

function stateAnswer(letter) {
  const idx = letter.toUpperCase().charCodeAt(0) - 65;
  if (idx < 0 || idx > 3) return;

  const host = resetDots();
  host.shadowRoot.querySelectorAll('i').forEach((dot, i) => {
    const on = i <= idx;
    dot.style.background = on ? '#f8fafc' : '#475569';
    dot.style.opacity = on ? '1' : '.18';
  });

  clearTimeout(host._timer);
  host._timer = setTimeout(clearIndicator, 3000);
}

document.addEventListener('mousemove', (e) => {
  px = e.clientX;
  py = e.clientY;

  const now = Date.now();
  if (lastKey && now - lastTick > 200) {
    lastTick = now;
    const key = readText().slice(0, 200);
    if (key && key.indexOf(lastKey.slice(0, 80)) === -1) clearIndicator();
  }
}, true);

document.addEventListener('click', () => {
  if (lastKey) clearIndicator();
}, true);

function textOf(node) {
  return ((node && (node.innerText || node.textContent)) || '').trim();
}

function readText(mode) {
  const sel = window.getSelection();
  const selected = sel && sel.toString().trim();

  if (mode === 'selected') {
    if (selected && selected.length >= 12) return selected.slice(0, 6000);
    return readText('auto');
  }

  if (selected && selected.length >= 150) return selected.slice(0, 6000);

  const el = document.elementFromPoint(px, py);

  if (el && el.tagName === 'IFRAME') {
    try {
      const d = el.contentDocument;
      if (d && d.body) {
        const t = textOf(d.body).slice(0, 6000);
        if (t.length >= 20) return t;
      }
    } catch (e) {}
  }

  if (el) {
    let node = el;
    for (let i = 0; i < 10 && node; i++) {
      const t = textOf(node);
      if (t.length >= 40 && t.length <= 6000) return t;
      node = node.parentElement;
    }
  }

  const active = document.activeElement;
  if (active) {
    const t = (active.innerText || active.value || textOf(active)).trim();
    if (t.length >= 40) return t.slice(0, 6000);
  }

  return textOf(document.body).slice(0, 6000);
}

function sync(mode) {
  if (busy) {
    clearTimeout(timer);
    busy = false;
  }

  const text = readText(mode || 'auto');
  if (!text) {
    clearIndicator();
    stateWarn();
    return;
  }

  clearIndicator();
  lastKey = text.slice(0, 200);
  stateWait();

  busy = true;
  clearTimeout(timer);
  timer = setTimeout(() => {
    busy = false;
    stateFault();
  }, 25000);

  chrome.runtime.sendMessage({ action: 'askAI', question: text }, (res) => {
    clearTimeout(timer);
    busy = false;

    if (chrome.runtime.lastError) {
      stateFault();
      return;
    }
    if (res && res.ok && res.letter) {
      stateAnswer(res.letter);
    } else if (res && res.reason === 'no_answer') {
      stateWarn();
    } else {
      stateFault();
    }
  });
}

if (!window.__cbBound) {
  window.__cbBound = true;
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.action === 'triggerAI') sync(msg.mode || 'auto');
  });
}

function bindKeys() {
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'q') {
      e.preventDefault();
      e.stopImmediatePropagation();
      sync('selected');
    }
  }, true);
}

if (!window.__cbReady) {
  window.__cbReady = true;
  guardVisibility();
  guardSelection();
  guardKeys();
  guardFullscreen();
  guardPointer();
  bindKeys();
}
