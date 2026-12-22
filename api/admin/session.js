import { getAnalyticsConfig, publicAnalyticsConfig } from '../../server/analytics/config.js';
import { allowMethod, sendError, sendJson } from '../../server/analytics/http.js';
import { isAdminRequest } from '../../server/analytics/session.js';

export default async function handler(req, res) {
  const config = getAnalyticsConfig();
  try {
    if (!allowMethod(req, res, 'GET')) return;
    sendJson(res, 200, {
      ok: true,
      authenticated: isAdminRequest(req, config),
      config: publicAnalyticsConfig(config),
    }, { Vary: 'Cookie' });
  } catch (error) {
    sendError(res, error);
  }
}
