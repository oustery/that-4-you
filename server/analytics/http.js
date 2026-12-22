export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function sendJson(res, status, payload, extraHeaders = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  res.end(JSON.stringify(payload));
}

export async function readJson(req, limit = 16_384) {
  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new HttpError(415, 'invalid_content_type', 'JSON body required');
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, 'body_too_large', 'Request body is too large');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('Object expected');
    return value;
  } catch {
    throw new HttpError(400, 'invalid_json', 'Invalid JSON body');
  }
}

export function assertSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;
  let parsed;
  try {
    parsed = new URL(String(origin));
  } catch {
    throw new HttpError(403, 'invalid_origin', 'Invalid origin');
  }
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (parsed.host !== host) throw new HttpError(403, 'invalid_origin', 'Cross-origin request rejected');
}

export function allowMethod(req, res, method) {
  if (req.method === method) return true;
  sendJson(res, 405, { ok: false, error: 'method_not_allowed' }, { Allow: method });
  return false;
}

export function sendError(res, error) {
  const status = error instanceof HttpError ? error.status : 500;
  const code = error instanceof HttpError ? error.code : 'internal_error';
  if (!(error instanceof HttpError)) console.error(`[analytics] ${error.name}: ${String(error.message).slice(0, 300)}`);
  sendJson(res, status, { ok: false, error: code });
}
