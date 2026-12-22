import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { beforeEach, test } from 'node:test';
import track from '../../api/analytics/track.js';
import login from '../../api/admin/login.js';
import logout from '../../api/admin/logout.js';
import session from '../../api/admin/session.js';
import stats from '../../api/admin/stats.js';
import { resetMemoryVisits } from '../../server/analytics/memory-store.js';
import { resetLoginRateLimits } from '../../server/analytics/rate-limit.js';

const PASSWORD = 'unit-api-password';

beforeEach(() => {
  process.env.VERCEL = '';
  process.env.ANALYTICS_STORAGE = 'memory';
  process.env.ANALYTICS_ENABLED = 'true';
  process.env.ANALYTICS_ALLOW_TEST_HEADERS = 'true';
  process.env.ANALYTICS_ALLOW_TEST_RESET = 'true';
  process.env.ADMIN_PASSWORD = PASSWORD;
  process.env.ADMIN_SESSION_SECRET = 'unit-api-session-secret-not-for-production';
  process.env.ADMIN_SESSION_HOURS = '1';
  resetMemoryVisits();
  resetLoginRateLimits();
});

async function call(handler, { method = 'GET', url = '/', headers = {}, body } = {}) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]);
  req.method = method;
  req.url = url;
  req.headers = { host: 'localhost', ...headers };
  req.socket = { remoteAddress: '127.0.0.1' };
  const res = {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name] = value; },
    end(chunk = '') { this.body = String(chunk); },
  };
  await handler(req, res);
  return { status: res.statusCode, headers: res.headers, body: res.body ? JSON.parse(res.body) : null };
}

const jsonHeaders = { 'content-type': 'application/json', origin: 'http://localhost' };
const credentials = (password = PASSWORD) => ({ method: 'POST', url: '/api/admin/login', headers: jsonHeaders, body: { password } });

async function authenticatedCookie() {
  const response = await call(login, credentials());
  assert.equal(response.status, 200);
  return response.headers['Set-Cookie'].split(';')[0];
}

test('track, login and stats enforce authentication and preserve returning visits', async () => {
  const visit = { visitorId: 'visitor-0001', sessionId: 'session-0001', page: '/' };
  const first = await call(track, {
    method: 'POST', url: '/api/analytics/track', body: visit,
    headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0 Safari/537.36', 'x-analytics-test-country': 'BY' },
  });
  assert.equal(first.status, 201);
  assert.equal(first.body.returning, false);
  const second = await call(track, {
    method: 'POST', url: '/api/analytics/track', body: { ...visit, sessionId: 'session-0002' },
    headers: { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 (iPhone) Safari/605.1.15', 'x-analytics-test-country': 'BY' },
  });
  assert.equal(second.body.returning, true);

  assert.equal((await call(stats, { url: '/api/admin/stats?days=7' })).status, 401);
  const cookie = await authenticatedCookie();
  const response = await call(stats, { url: '/api/admin/stats?days=7', headers: { cookie } });
  assert.equal(response.status, 200);
  assert.equal(response.body.stats.totals.visits, 2);
  assert.equal(response.body.stats.totals.visitors, 1);
  assert.equal(response.body.stats.totals.returningVisitors, 1);
  assert.equal(response.body.stats.recentVisits[0].country, 'Беларусь');
  assert.doesNotMatch(JSON.stringify(response.body), /visitor-0001|unit-api-session-secret/);
  assert.equal((await call(stats, { url: '/api/admin/stats?days=14', headers: { cookie } })).status, 400);

  const out = await call(logout, { method: 'POST', url: '/api/admin/logout', headers: jsonHeaders, body: {} });
  assert.match(out.headers['Set-Cookie'], /Max-Age=0/);
});

test('login rejects bad passwords, cross-origin requests and repeated guessing', async () => {
  assert.equal((await call(login, credentials('wrong'))).status, 401);
  assert.equal((await call(login, { ...credentials(), headers: { ...jsonHeaders, origin: 'https://evil.example' } })).status, 403);
  resetLoginRateLimits();
  for (let attempt = 0; attempt < 5; attempt += 1) {
    assert.equal((await call(login, credentials('wrong'))).status, 401);
  }
  const limited = await call(login, credentials());
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error, 'too_many_attempts');
  assert.ok(Number(limited.headers['Retry-After']) > 0);
});

test('session config is public-safe and unavailable storage skips tracking cleanly', async () => {
  const current = await call(session, { url: '/api/admin/session' });
  assert.equal(current.status, 200);
  assert.equal(current.body.authenticated, false);
  assert.equal(current.body.config.adminConfigured, true);
  assert.doesNotMatch(JSON.stringify(current.body), new RegExp(PASSWORD));

  process.env.ANALYTICS_STORAGE = 'supabase';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  delete process.env.SUPABASE_SECRET_KEY;
  const skipped = await call(track, {
    method: 'POST', url: '/api/analytics/track', headers: { 'content-type': 'application/json' },
    body: { visitorId: 'visitor-0001', sessionId: 'session-0001' },
  });
  assert.equal(skipped.status, 202);
  assert.equal(skipped.body.skipped, true);
  assert.equal((await call(login, credentials())).status, 200);
});

test('login is closed when ADMIN_PASSWORD is missing', async () => {
  process.env.ADMIN_PASSWORD = '';
  const response = await call(login, credentials());
  assert.equal(response.status, 503);
  assert.equal(response.body.error, 'admin_not_configured');
});
