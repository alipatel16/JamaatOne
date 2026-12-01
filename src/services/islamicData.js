const SALAAT_URL = "https://mumineen.org/api/v1/salaat";
const pad = value => String(value).padStart(2, "0");

function toIsoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function fromIsoDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function deviceTimeZone() {
  return new Intl.DateTimeFormat().resolvedOptions().timeZone || "Etc/UTC";
}

async function getSalaat({ start, end, latitude, longitude, timezone, signal }, request) {
  // Some browsers report the older alias, which Mumineen.org rejects.
  const apiTimeZone = timezone === "Asia/Calcutta" ? "Asia/Kolkata" : timezone;
  const params = new URLSearchParams({ start, latitude: String(latitude), longitude: String(longitude), timezone: apiTimeZone });
  if (end) params.set("end", end);
  const response = await request(`${SALAAT_URL}?${params}`, { headers: { Accept: "application/json" }, signal });
  if (!response.ok) throw new Error("Mumineen.org couldn’t load the prayer timings. Please try again.");
  const body = await response.json();
  if (!body?.data || typeof body.data !== "object" || Array.isArray(body.data)) {
    throw new Error("Mumineen.org returned an invalid prayer schedule.");
  }
  return body.data;
}

async function getPrayerTimes({ date, ...location }, request = fetch) {
  const rows = await getSalaat({ ...location, start: date }, request);
  if (!rows[date]) throw new Error("No prayer timings were returned for this date.");
  return { date, timings: rows[date] };
}

async function getPrayerCalendar({ date, ...location }, request = fetch) {
  const month = date.slice(0, 7);
  const last = fromIsoDate(`${month}-01`);
  last.setMonth(last.getMonth() + 1, 0);
  const rows = await getSalaat({ ...location, start: `${month}-01`, end: toIsoDate(last) }, request);
  const dates = Object.keys(rows).filter(day => day.startsWith(`${month}-`)).sort();
  if (!dates.length) throw new Error("No prayer timings were returned for this month.");
  return dates.map(day => ({ date: day, timings: rows[day] }));
}

function prayerTime(value) {
  const match = /^(\d{4}-\d{2}-\d{2})[ T]([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(String(value || ""));
  if (!match) return null;
  const [, date, hour, minute] = match;
  return { date, time: `${hour}:${minute}`, minutes: Number(hour) * 60 + Number(minute) };
}

function clockInZone(now, timeZone) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  });
  const parts = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) % 24 * 60 + Number(parts.minute) };
}

function nearestPrayer(items, now) {
  const totalMinutes = item => Date.parse(`${item.date}T00:00:00Z`) / 60_000 + item.minutes;
  const current = totalMinutes(now);
  let nearest = null;
  let distance = Infinity;
  for (const item of items) {
    const delta = Math.abs(totalMinutes(item) - current);
    if (delta < distance) {
      distance = delta;
      nearest = item;
    }
  }
  return nearest;
}

module.exports = { toIsoDate, fromIsoDate, deviceTimeZone, getPrayerTimes, getPrayerCalendar, prayerTime, clockInZone, nearestPrayer };
