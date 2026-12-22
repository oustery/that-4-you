import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { getMemoryStats, recordMemoryVisit, resetMemoryVisits } from '../../server/analytics/memory-store.js';
import { presentStats } from '../../server/analytics/presenter.js';
import { parseUserAgent } from '../../server/analytics/user-agent.js';
import { createVisitFromRequest } from '../../server/analytics/visits.js';

const visit = (visitorId, sessionId, overrides = {}) => ({
  visitorId,
  sessionId,
  countryCode: 'BY',
  deviceType: 'desktop',
  browser: 'Chrome',
  os: 'Windows',
  page: '/',
  ...overrides,
});

beforeEach(() => resetMemoryVisits());

test('User-Agent is reduced to device, browser and OS categories', () => {
  assert.deepEqual(parseUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'), {
    os: 'iOS', browser: 'Safari', deviceType: 'mobile', isBot: false,
  });
  assert.equal(parseUserAgent('Mozilla/5.0 (Linux; Android 15; Tablet) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36').deviceType, 'tablet');
  assert.equal(parseUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0').browser, 'Edge');
  assert.equal(parseUserAgent('GoogleBot/2.1').isBot, true);
});

test('visit creation ignores client-supplied geography and strips URLs and raw User-Agent', () => {
  const rawUa = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36';
  const result = createVisitFromRequest({
    headers: { 'user-agent': rawUa, 'x-analytics-test-country': 'by', 'x-vercel-ip-country': 'US' },
  }, {
    visitorId: 'visitor-0001', sessionId: 'session-0001', page: '/?email=private@example.com', countryCode: 'US',
  }, { isVercel: false, allowTestHeaders: true });
  assert.equal(result.skipped, false);
  assert.equal(result.visit.countryCode, 'BY');
  assert.equal(result.visit.page, '/');
  assert.equal(result.visit.deviceType, 'desktop');
  assert.doesNotMatch(JSON.stringify(result.visit), /private@example|Mozilla|Windows NT|US/);

  const production = createVisitFromRequest({ headers: { 'user-agent': rawUa, 'x-analytics-test-country': 'US', 'x-vercel-ip-country': 'BY' } }, {
    visitorId: 'visitor-0001', sessionId: 'session-0001',
  }, { isVercel: true, allowTestHeaders: true });
  assert.equal(production.visit.countryCode, 'BY');
  const untrusted = createVisitFromRequest({ headers: { 'user-agent': rawUa, 'x-vercel-ip-country': 'BY' } }, {
    visitorId: 'visitor-0001', sessionId: 'session-0001',
  }, { isVercel: false, allowTestHeaders: false });
  assert.equal(untrusted.visit.countryCode, null);
});

test('invalid IDs, external URLs, admin pages and bots are not recorded', () => {
  const config = { isVercel: false, allowTestHeaders: true };
  assert.throws(() => createVisitFromRequest({ headers: {} }, { visitorId: 'short', sessionId: 'session-0001' }, config), /Invalid anonymous/);
  assert.throws(() => createVisitFromRequest({ headers: {} }, { visitorId: 'visitor-0001', sessionId: 'session-0001', page: 'https://evil.example/' }, config), /Invalid page/);
  assert.equal(createVisitFromRequest({ headers: {} }, { visitorId: 'visitor-0001', sessionId: 'session-0001', page: '/admin' }, config).skipped, true);
  assert.equal(createVisitFromRequest({ headers: { 'user-agent': 'GoogleBot' } }, { visitorId: 'visitor-0001', sessionId: 'session-0001' }, config).skipped, true);
});

test('memory store distinguishes new and returning visitors and aggregates daily totals', () => {
  assert.equal(recordMemoryVisit(visit('visitor-0001', 'session-0001')), false);
  assert.equal(recordMemoryVisit(visit('visitor-0001', 'session-0002', { deviceType: 'mobile', browser: 'Safari', os: 'iOS' })), true);
  assert.equal(recordMemoryVisit(visit('visitor-0002', 'session-0003', { countryCode: 'US' })), false);
  const stats = getMemoryStats(7);
  assert.equal(stats.daily.length, 7);
  assert.deepEqual(stats.totals, {
    visits: 3, visitors: 2, returningVisitors: 1, countries: 2, today: 3, last7Days: 3,
  });
  assert.equal(stats.daily.reduce((sum, day) => sum + day.visits, 0), 3);
  assert.equal(stats.recentVisits.length, 3);

  const presented = presentStats(stats, { sessionSecret: 'presentation-test-secret' });
  assert.equal(presented.recentVisits.length, 3);
  assert.match(presented.recentVisits[0].visitor, /^Гость [A-F0-9]{6}$/);
  assert.equal(presented.recentVisits.find((row) => row.countryCode === 'BY').country, 'Беларусь');
  assert.doesNotMatch(JSON.stringify(presented), /visitor-0001|visitor-0002|session-0001/);
});
