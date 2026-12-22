export function parseUserAgent(value = '') {
  // Parse immediately and never persist the original User-Agent string.
  const ua = String(value).slice(0, 500);
  let os = 'Unknown';
  let browser = 'Unknown';
  let deviceType = ua ? 'desktop' : 'unknown';

  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/CrOS/i.test(ua)) os = 'ChromeOS';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/SamsungBrowser\//i.test(ua)) browser = 'Samsung Internet';
  else if (/Firefox\/|FxiOS\//i.test(ua)) browser = 'Firefox';
  else if (/CriOS\/|Chrome\/|Chromium\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua)) browser = 'Safari';

  if (/iPad|Tablet/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua))) deviceType = 'tablet';
  else if (/Android/i.test(ua) && !/Mobile/i.test(ua)) deviceType = 'tablet';
  else if (/iPhone|iPod|Mobile/i.test(ua)) deviceType = 'mobile';

  return {
    os,
    browser,
    deviceType,
    isBot: /bot|crawler|spider|slurp/i.test(ua),
  };
}
