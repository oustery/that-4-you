import { createHmac } from 'node:crypto';

const number = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
let regionNames;
try {
  regionNames = new Intl.DisplayNames(['ru'], { type: 'region' });
} catch {
  regionNames = null;
}

function countryName(code) {
  if (!code) return 'Неизвестно';
  try {
    return regionNames?.of(code) || code;
  } catch {
    return code;
  }
}

function visitorLabel(visitorId, config) {
  const digest = createHmac('sha256', config.sessionSecret).update(`visitor:${visitorId}`).digest('hex');
  return `Гость ${digest.slice(0, 6).toUpperCase()}`;
}

function isoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function presentStats(stats, config) {
  return {
    rangeDays: number(stats.rangeDays) || 30,
    generatedAt: isoDate(stats.generatedAt),
    totals: {
      visits: number(stats.totals?.visits),
      visitors: number(stats.totals?.visitors),
      returningVisitors: number(stats.totals?.returningVisitors),
      countries: number(stats.totals?.countries),
      today: number(stats.totals?.today),
      last7Days: number(stats.totals?.last7Days),
    },
    daily: Array.isArray(stats.daily) ? stats.daily.map((day) => ({
      date: String(day.date),
      visits: number(day.visits),
      visitors: number(day.visitors),
    })) : [],
    countries: Array.isArray(stats.countries) ? stats.countries.map((country) => ({
      code: String(country.code),
      name: countryName(String(country.code)),
      visits: number(country.visits),
      visitors: number(country.visitors),
    })) : [],
    devices: Array.isArray(stats.devices) ? stats.devices.map((device) => ({
      name: String(device.name),
      visits: number(device.visits),
      visitors: number(device.visitors),
    })) : [],
    browsers: Array.isArray(stats.browsers) ? stats.browsers.map((browser) => ({
      name: String(browser.name),
      visits: number(browser.visits),
      visitors: number(browser.visitors),
    })) : [],
    recentVisits: Array.isArray(stats.recentVisits) ? stats.recentVisits.map((visit) => ({
      id: String(visit.id),
      visitor: visitorLabel(String(visit.visitorId), config),
      visitedAt: isoDate(visit.visitedAt),
      countryCode: visit.countryCode ? String(visit.countryCode) : null,
      country: countryName(visit.countryCode),
      deviceType: String(visit.deviceType),
      browser: String(visit.browser),
      os: String(visit.os),
      page: String(visit.page),
      isReturning: Boolean(visit.isReturning),
    })) : [],
  };
}
