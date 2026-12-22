import { HttpError } from './http.js';
import { parseUserAgent } from './user-agent.js';

const ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;

function headerValue(value) {
  return Array.isArray(value) ? value[0] : value;
}

function countryFromRequest(req, config) {
  // Only Vercel's server-set header is trusted in production. The explicit test
  // header exists solely for the local memory-backed harness.
  const value = config.isVercel
    ? headerValue(req.headers['x-vercel-ip-country'])
    : config.allowTestHeaders
      ? headerValue(req.headers['x-analytics-test-country'] || req.headers['x-vercel-ip-country'])
      : null;
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== 'ZZ' ? code : null;
}

function pageFromBody(value) {
  if (value === undefined) return '/';
  if (typeof value !== 'string' || value.length > 500) {
    throw new HttpError(400, 'invalid_page', 'Invalid page');
  }
  let url;
  try {
    url = new URL(value, 'https://that4you.invalid');
  } catch {
    throw new HttpError(400, 'invalid_page', 'Invalid page');
  }
  if (url.origin !== 'https://that4you.invalid') {
    throw new HttpError(400, 'invalid_page', 'Invalid page');
  }
  const page = url.pathname.slice(0, 200) || '/';
  // Admin and API requests are never visits to the public site.
  if (page === '/admin' || page.startsWith('/api/')) return null;
  return page;
}

export function createVisitFromRequest(req, body, config) {
  const { visitorId, sessionId } = body;
  if (typeof visitorId !== 'string' || !ID_PATTERN.test(visitorId)
    || typeof sessionId !== 'string' || !ID_PATTERN.test(sessionId)) {
    throw new HttpError(400, 'invalid_visitor', 'Invalid anonymous identifiers');
  }
  const page = pageFromBody(body.page);
  if (!page) return { skipped: true };
  const { isBot, ...metadata } = parseUserAgent(req.headers['user-agent']);
  if (isBot) return { skipped: true };

  return {
    skipped: false,
    visit: {
      visitorId,
      sessionId,
      countryCode: countryFromRequest(req, config),
      ...metadata,
      page,
    },
  };
}
