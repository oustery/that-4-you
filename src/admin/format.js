export const DEVICE_LABELS = {
  desktop: 'Компьютер',
  mobile: 'Телефон',
  tablet: 'Планшет',
  unknown: 'Неизвестно',
};

const numberFormatter = new Intl.NumberFormat('ru-RU');
const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'medium',
  timeStyle: 'short',
});
const dayFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export const formatNumber = (value) => numberFormatter.format(Number(value) || 0);
export const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date);
};
export const formatDay = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : dayFormatter.format(date);
};
export const percent = (value, total) => total ? Math.round((Number(value) / Number(total)) * 100) : 0;
