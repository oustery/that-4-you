import { randomUUID } from 'node:crypto';

const DAY_MS = 86_400_000;
const MAX_LOCAL_VISITS = 10_000;
const visits = globalThis.__that4youAnalyticsVisits ||= [];

const clampDays = (days) => Math.min(365, Math.max(7, Number(days) || 30));
const startOfToday = (now = Date.now()) => {
  const date = new Date(now);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
};
const isoDay = (timestamp) => new Date(timestamp).toISOString().slice(0, 10);

function aggregateBy(rows, key, includeNull = false) {
  const groups = new Map();
  for (const row of rows) {
    const value = row[key];
    if (!includeNull && value == null) continue;
    if (!groups.has(value)) groups.set(value, { rows: [], visitors: new Set() });
    const group = groups.get(value);
    group.rows.push(row);
    group.visitors.add(row.visitorId);
  }
  return [...groups.entries()].map(([name, group]) => ({
    name,
    visits: group.rows.length,
    visitors: group.visitors.size,
  })).sort((a, b) => b.visits - a.visits || String(a.name).localeCompare(String(b.name)));
}

export function recordMemoryVisit(visit) {
  const returning = visits.some((row) => row.visitorId === visit.visitorId);
  visits.push({
    id: randomUUID(),
    ...visit,
    visitedAt: new Date().toISOString(),
    isReturning: returning,
  });
  if (visits.length > MAX_LOCAL_VISITS) visits.splice(0, visits.length - MAX_LOCAL_VISITS);
  return returning;
}

export function getMemoryStats(requestedDays = 30, now = Date.now()) {
  const days = clampDays(requestedDays);
  const today = startOfToday(now);
  const since = today - (days - 1) * DAY_MS;
  const filtered = visits.filter((row) => Date.parse(row.visitedAt) >= since);
  const daily = Array.from({ length: days }, (_, index) => {
    const start = since + index * DAY_MS;
    const rows = filtered.filter((row) => {
      const time = Date.parse(row.visitedAt);
      return time >= start && time < start + DAY_MS;
    });
    return {
      date: isoDay(start),
      visits: rows.length,
      visitors: new Set(rows.map((row) => row.visitorId)).size,
    };
  });
  const countryStats = aggregateBy(filtered, 'countryCode').map(({ name, ...rest }) => ({ code: name, ...rest }));

  return {
    rangeDays: days,
    generatedAt: new Date(now).toISOString(),
    totals: {
      visits: filtered.length,
      visitors: new Set(filtered.map((row) => row.visitorId)).size,
      returningVisitors: new Set(filtered.filter((row) => row.isReturning).map((row) => row.visitorId)).size,
      countries: new Set(filtered.map((row) => row.countryCode).filter(Boolean)).size,
      today: filtered.filter((row) => Date.parse(row.visitedAt) >= today).length,
      last7Days: filtered.filter((row) => Date.parse(row.visitedAt) >= today - 6 * DAY_MS).length,
    },
    daily,
    countries: countryStats,
    devices: aggregateBy(filtered, 'deviceType', true),
    browsers: aggregateBy(filtered, 'browser'),
    recentVisits: [...visits].sort((a, b) => Date.parse(b.visitedAt) - Date.parse(a.visitedAt)).slice(0, 50).map((row) => ({
      id: row.id,
      visitorId: row.visitorId,
      visitedAt: row.visitedAt,
      countryCode: row.countryCode,
      deviceType: row.deviceType,
      browser: row.browser,
      os: row.os,
      page: row.page,
      isReturning: row.isReturning,
    })),
  };
}

export function resetMemoryVisits() {
  visits.length = 0;
}
