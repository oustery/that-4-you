import { getAnalyticsConfig, publicAnalyticsConfig } from '../../server/analytics/config.js';
import { allowMethod, assertSameOrigin, HttpError, readJson, sendError, sendJson } from '../../server/analytics/http.js';
import { clearLoginFailures, loginRateLimit, recordLoginFailure } from '../../server/analytics/rate-limit.js';
import { createSessionToken, passwordMatches, sessionCookie } from '../../server/analytics/session.js';

export default async function handler(req, res) {
  const config = getAnalyticsConfig();
  try {
    if (!allowMethod(req, res, 'POST')) return;
    assertSameOrigin(req);
    if (!config.adminConfigured) throw new HttpError(503, 'admin_not_configured', 'Admin password is not configured');
    const body = await readJson(req);
    const rate = loginRateLimit(req, config);
    if (!rate.allowed) {
      sendJson(res, 429, { ok: false, error: 'too_many_attempts' }, { 'Retry-After': String(rate.retryAfter) });
      return;
    }
    if (!passwordMatches(body.password, config.adminPassword)) {
      recordLoginFailure(rate.key);
      throw new HttpError(401, 'invalid_credentials', 'Invalid credentials');
    }
    clearLoginFailures(rate.key);
    const token = createSessionToken(config);
    sendJson(res, 200, { ok: true, config: publicAnalyticsConfig(config) }, {
      'Set-Cookie': sessionCookie(token, req, config),
      Vary: 'Cookie',
    });
  } catch (error) {
    sendError(res, error);
  }
}
