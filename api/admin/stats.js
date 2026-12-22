import { getAnalyticsConfig, publicAnalyticsConfig } from '../../server/analytics/config.js';
import { allowMethod, HttpError, sendError, sendJson } from '../../server/analytics/http.js';
import { presentStats } from '../../server/analytics/presenter.js';
import { isAdminRequest } from '../../server/analytics/session.js';
import { getStats } from '../../server/analytics/storage.js';

const RANGES = new Set([7, 30, 90, 365]);

export default async function handler(req, res) {
  const config = getAnalyticsConfig();
  try {
    if (!allowMethod(req, res, 'GET')) return;
    if (!isAdminRequest(req, config)) throw new HttpError(401, 'unauthorized', 'Authentication required');
    const requested = Number(new URL(req.url, 'https://that4you.invalid').searchParams.get('days') || 30);
    if (!RANGES.has(requested)) throw new HttpError(400, 'invalid_range', 'Invalid date range');
    const stats = await getStats(config, requested);
    sendJson(res, 200, {
      ok: true,
      stats: presentStats(stats, config),
      config: publicAnalyticsConfig(config),
    }, { Vary: 'Cookie' });
  } catch (error) {
    sendError(res, error);
  }
}
