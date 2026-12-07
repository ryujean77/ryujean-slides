const seoulDate = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Seoul", calendar: "iso8601", year: "numeric", month: "2-digit", day: "2-digit",
});

export function todayInSeoul(now = new Date()) {
  const parts = Object.fromEntries(seoulDate.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function sixMonthsFrom(today = todayInSeoul()) {
  const date = new Date(today);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 7, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.toISOString().slice(0, 10);
}

export function daysRemaining(paidUntil, today = todayInSeoul()) {
  return (Date.parse(paidUntil) - Date.parse(today)) / 86400000;
}
