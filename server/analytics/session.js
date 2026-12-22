import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

const COOKIE_NAME = 'that4you_admin';
const SESSION_VERSION = 'v1';

function safeEqual(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function parseCookies(header = '') {
  return header.split(';').reduce((cookies, part) => {
    const separator = part.indexOf('=');
    if (separator < 1) return cookies;
    const key = part.slice(0, separator).trim();
    try {
      cookies[key] = decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      // Ignore malformed cookies rather than failing the whole request.
    }
    return cookies;
  }, {});
}

function sign(value, secret) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

function passwordFingerprint(config) {
  return sign(`password:${config.adminPassword}`, config.sessionSecret).slice(0, 32);
}

export function createSessionToken(config, now = Date.now()) {
  if (!config.adminConfigured || !config.adminPassword) throw new Error('Admin authentication is not configured');
  const payload = `${SESSION_VERSION}.${now}.${randomUUID()}.${passwordFingerprint(config)}`;
  return `${Buffer.from(payload).toString('base64url')}.${sign(payload, config.sessionSecret)}`;
}

export function verifySessionToken(token, config, now = Date.now()) {
  if (!token || !config.adminConfigured || !config.adminPassword) return false;
  try {
    const [encodedPayload, suppliedSignature, extra] = token.split('.');
    if (!encodedPayload || !suppliedSignature || extra) return false;
    const payload = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const [version, issuedAt, nonce, fingerprint, extraPart] = payload.split('.');
    const issued = Number(issuedAt);
    const maxAge = config.sessionHours * 3600000;
    if (version !== SESSION_VERSION || extraPart || !nonce || !Number.isSafeInteger(issued) || issued > now + 60000 || now - issued > maxAge) return false;
    const expectedSignature = sign(payload, config.sessionSecret);
    return safeEqual(suppliedSignature, expectedSignature) && safeEqual(fingerprint, passwordFingerprint(config));
  } catch {
    return false;
  }
}

export function isAdminRequest(req, config) {
  return verifySessionToken(parseCookies(req.headers.cookie)[COOKIE_NAME], config);
}

function isSecureRequest(req, config) {
  const host = String(req.headers.host || '');
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
  return req.headers['x-forwarded-proto'] === 'https' || req.socket?.encrypted === true || (config.isVercel && !isLocal);
}

export function sessionCookie(token, req, config) {
  const maxAge = config.sessionHours * 3600;
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${isSecureRequest(req, config) ? '; Secure' : ''}`;
}

export function clearedSessionCookie(req, config) {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${isSecureRequest(req, config) ? '; Secure' : ''}`;
}

export function passwordMatches(candidate, expected) {
  if (!expected || typeof candidate !== 'string' || candidate.length > 256) return false;
  const candidateHash = createHmac('sha256', 'password-check').update(candidate).digest();
  const expectedHash = createHmac('sha256', 'password-check').update(expected).digest();
  return timingSafeEqual(candidateHash, expectedHash);
}
