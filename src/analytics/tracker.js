const VISITOR_KEY = 'that4you_anonymous_visitor';
const SESSION_KEY = 'that4you_anonymous_session';
const ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;
let fallbackVisitorId = '';
let started = false;

function randomId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (globalThis.crypto?.getRandomValues) {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(18));
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  }
  // Anonymous analytics only; modern browsers always use one of the paths above.
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

function storedId(storageName, key) {
  try {
    const storage = window[storageName];
    const existing = storage.getItem(key);
    if (existing && ID_PATTERN.test(existing)) return existing;
    const created = randomId();
    storage.setItem(key, created);
    return created;
  } catch {
    if (key === VISITOR_KEY) {
      fallbackVisitorId ||= randomId();
      return fallbackVisitorId;
    }
    return randomId();
  }
}

export function trackVisit() {
  if (started || window.location.pathname.replace(/\/+$/, '') === '/admin') return;
  started = true;
  const visitorId = storedId('localStorage', VISITOR_KEY);
  const sessionId = storedId('sessionStorage', SESSION_KEY);

  // keepalive allows the small request to finish during navigation. Failures are
  // deliberately silent: analytics must never interfere with the main site.
  fetch('/api/analytics/track', {
    method: 'POST',
    credentials: 'same-origin',
    keepalive: true,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ visitorId, sessionId, page: window.location.pathname }),
  }).then((response) => response.arrayBuffer()).catch(() => {});
}
