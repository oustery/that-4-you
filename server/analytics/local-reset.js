import { getAnalyticsConfig } from './config.js';
import { allowMethod, assertSameOrigin, HttpError, sendError, sendJson } from './http.js';
import { resetMemoryVisits } from './memory-store.js';
import { resetLoginRateLimits } from './rate-limit.js';

// Registered by the Vite local API plugin only; there is no Vercel function for this route.
export default async function handler(req, res) {
  try {
    if (!allowMethod(req, res, 'POST')) return;
    assertSameOrigin(req);
    if (!getAnalyticsConfig().allowTestReset) throw new HttpError(404, 'not_found', 'Not found');
    resetMemoryVisits();
    resetLoginRateLimits();
    sendJson(res, 200, { ok: true });
  } catch (error) {
    sendError(res, error);
  }
}
