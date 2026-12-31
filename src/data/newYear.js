const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = 60 * MS_PER_SECOND;
const MS_PER_HOUR = 60 * MS_PER_MINUTE;
const MS_PER_DAY = 24 * MS_PER_HOUR;

// New Year arrives at local midnight on January 1. Keep the just-arrived
// greeting visible for the first hour before switching to the next year.
export function getNewYearTarget(now = new Date()) {
  const justArrived = now.getMonth() === 0 && now.getDate() === 1 && now.getHours() < 1;
  return new Date(justArrived ? now.getFullYear() : now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
}

export function getNewYearCountdown(now = new Date()) {
  const target = getNewYearTarget(now);
  const remaining = Math.max(0, target.getTime() - now.getTime());

  return {
    year: target.getFullYear(),
    celebrating: remaining === 0,
    days: Math.floor(remaining / MS_PER_DAY),
    hours: Math.floor((remaining % MS_PER_DAY) / MS_PER_HOUR),
    minutes: Math.floor((remaining % MS_PER_HOUR) / MS_PER_MINUTE),
    seconds: Math.floor((remaining % MS_PER_MINUTE) / MS_PER_SECOND),
  };
}
