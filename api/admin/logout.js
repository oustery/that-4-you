import { getAnalyticsConfig } from '../../server/analytics/config.js';
import { allowMethod, assertSameOrigin, sendError, sendJson } from '../../server/analytics/http.js';
import { clearedSessionCookie } from '../../server/analytics/session.js';

export default async function handler(req, res) {
  const config = getAnalyticsConfig();
  try {
    if (!allowMethod(req, res, 'POST')) return;
    assertSameOrigin(req);
    sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearedSessionCookie(req, config) });
  } catch (error) {
    sendError(res, error);
  }
}
