import { getAnalyticsConfig } from '../../server/analytics/config.js';
import { allowMethod, readJson, sendError, sendJson } from '../../server/analytics/http.js';
import { recordVisit } from '../../server/analytics/storage.js';
import { createVisitFromRequest } from '../../server/analytics/visits.js';

export default async function handler(req, res) {
  const config = getAnalyticsConfig();
  try {
    if (!allowMethod(req, res, 'POST')) return;
    if (!config.trackingEnabled || !config.available) {
      sendJson(res, 202, { ok: true, skipped: true });
      return;
    }
    const body = await readJson(req);
    const { skipped, visit } = createVisitFromRequest(req, body, config);
    if (skipped) {
      sendJson(res, 202, { ok: true, skipped: true });
      return;
    }
    const returning = await recordVisit(config, visit);
    sendJson(res, 201, { ok: true, skipped: false, returning });
  } catch (error) {
    sendError(res, error);
  }
}
