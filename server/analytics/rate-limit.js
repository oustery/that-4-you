import { createHmac } from 'node:crypto';

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const attempts = globalThis.__that4youAdminAttempts ||= new Map();

function requestKey(req, config) {
  // A keyed digest permits transient throttling without retaining a raw IP.
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0];
  return createHmac('sha256', config.sessionSecret).update(ip.trim()).digest('hex');
}

export function loginRateLimit(req, config, now = Date.now()) {
  const key = requestKey(req, config);
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) return { allowed: true, key, retryAfter: 0 };
  if (current.count >= MAX_FAILURES) {
    return { allowed: false, key, retryAfter: Math.ceil((current.resetAt - now) / 1000) };
  }
  return { allowed: true, key, retryAfter: 0 };
}

export function recordLoginFailure(key, now = Date.now()) {
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  else current.count += 1;
}

export function clearLoginFailures(key) {
  attempts.delete(key);
}

export function resetLoginRateLimits() {
  attempts.clear();
}
