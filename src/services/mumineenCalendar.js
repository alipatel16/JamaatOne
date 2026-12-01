const HijriDate = require("../vendor/mumineenCalendar/hijriDate");
const miqaats = require("../vendor/mumineenCalendar/miqaats.json");

const byHijriDay = new Map();
for (const { month, date, miqaats: events } of miqaats) {
  const key = `${month}:${date}`;
  byHijriDay.set(key, [...(byHijriDay.get(key) || []), ...events]);
}

function localIso(date) {
  const pad = value => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function localNoon(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function calendarDay(hijri, date) {
  const { year, month, day } = hijri;
  return {
    iso: localIso(date), date, hijriYear: year, hijriMonth: month, hijriDay: day,
    hijriMonthName: HijriDate.getMonthName(month),
    events: (byHijriDay.get(`${month}:${day}`) || []).filter(event => !event.year || event.year <= year)
  };
}

function getMumineenDay(iso) {
  const date = localNoon(iso);
  return calendarDay(HijriDate.fromGregorian(date), date);
}

function getMumineenMonth(year, month) {
  return Array.from({ length: HijriDate.daysInMonth(year, month) }, (_, index) => {
    const hijri = new HijriDate(year, month, index + 1);
    const date = hijri.toGregorian();
    date.setHours(12);
    return calendarDay(hijri, date);
  });
}

function upcomingMumineenEvents(startIso, upcomingDays = 30) {
  const date = localNoon(startIso);
  const days = [];
  for (let offset = 0; offset <= upcomingDays; offset += 1) {
    const day = calendarDay(HijriDate.fromGregorian(date), new Date(date));
    if (day.events.length) days.push(day);
    date.setDate(date.getDate() + 1);
  }
  return days;
}

module.exports = { getMumineenDay, getMumineenMonth, upcomingMumineenEvents };
