import assert from 'node:assert/strict';
import test from 'node:test';
import { getAnalyticsConfig, publicAnalyticsConfig } from '../../server/analytics/config.js';
import {
  createSessionToken,
  clearedSessionCookie,
  passwordMatches,
  sessionCookie,
  verifySessionToken,
} from '../../server/analytics/session.js';

const authConfig = {
  adminConfigured: true,
  adminPassword: 'correct-password',
  sessionSecret: 'unit-test-session-secret',
  sessionHours: 8,
  isVercel: false,
};

test('local analytics defaults to non-persistent storage without a default admin password', () => {
  const config = getAnalyticsConfig({});
  assert.equal(config.mode, 'memory');
  assert.equal(config.available, true);
  assert.equal(config.demoMode, true);
  assert.equal(config.adminConfigured, false);
  assert.equal(config.adminPassword, '');
});

test('Vercel cannot accidentally use process-local memory analytics', () => {
  const config = getAnalyticsConfig({ VERCEL: '1', ANALYTICS_STORAGE: 'memory', ADMIN_PASSWORD: 'secret' });
  assert.equal(config.available, false);
  assert.equal(config.memoryAllowed, false);
  assert.equal(config.demoMode, false);
  assert.equal(getAnalyticsConfig({ VERCEL: '1', ANALYTICS_STORAGE: 'memory', ALLOW_MEMORY_ANALYTICS: 'true' }).available, true);
});

test('Supabase requires both server settings and never exposes them publicly', () => {
  const config = getAnalyticsConfig({
    SUPABASE_URL: 'https://example.supabase.co/',
    SUPABASE_SERVICE_ROLE_KEY: 'server-only-key',
    ADMIN_PASSWORD: 'admin-secret',
    ADMIN_SESSION_SECRET: 'session-secret',
  });
  assert.equal(config.mode, 'supabase');
  assert.equal(config.available, true);
  assert.equal(config.supabaseUrl, 'https://example.supabase.co');
  const publicValue = JSON.stringify(publicAnalyticsConfig(config));
  assert.doesNotMatch(publicValue, /server-only-key|admin-secret|session-secret|supabase\.co/);
  assert.equal(getAnalyticsConfig({ SUPABASE_URL: 'https://example.supabase.co' }).available, false);
});

test('signed admin sessions expire, detect tampering and invalidate after password changes', () => {
  const now = 1_800_000_000_000;
  const token = createSessionToken(authConfig, now);
  assert.equal(verifySessionToken(token, authConfig, now + 1000), true);
  assert.equal(verifySessionToken(token, authConfig, now + 9 * 3600000), false);
  assert.equal(verifySessionToken(`${token.slice(0, -2)}xx`, authConfig, now + 1000), false);
  assert.equal(verifySessionToken(token, { ...authConfig, sessionSecret: 'different' }, now + 1000), false);
  assert.equal(verifySessionToken(token, { ...authConfig, adminPassword: 'new-password' }, now + 1000), false);
  assert.equal(verifySessionToken(token, { ...authConfig, adminConfigured: false }, now + 1000), false);
});

test('admin cookies are HTTP-only, SameSite=Strict and Secure on HTTPS', () => {
  const req = { headers: { host: 'example.com', 'x-forwarded-proto': 'https' } };
  const cookie = sessionCookie('signed-token', req, authConfig);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /Max-Age=28800/);
  assert.match(clearedSessionCookie(req, authConfig), /Max-Age=0/);
  assert.equal(passwordMatches('correct-password', authConfig.adminPassword), true);
  assert.equal(passwordMatches('wrong-password', authConfig.adminPassword), false);
});
