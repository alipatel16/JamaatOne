const test = require("node:test");
const assert = require("node:assert/strict");
const { getMumineenDay, getMumineenMonth, upcomingMumineenEvents } = require("../src/services/mumineenCalendar");
const { communityToday } = require("../src/utils/communityDate");

test("the app uses the upstream Gregorian conversion and month lengths", () => {
  const day = getMumineenDay("2011-03-25");
  assert.deepEqual([day.hijriYear, day.hijriMonth, day.hijriDay], [1432, 3, 20]);
  assert.equal(getMumineenMonth(1434, 11).length, 30);
  assert.equal(getMumineenMonth(1432, 11).length, 29);
});

test("today and upcoming events use the same days and events as the month view", () => {
  const firstDay = getMumineenMonth(1448, 0)[0];
  const [today, ...upcoming] = upcomingMumineenEvents(firstDay.iso, 10);
  assert.equal(today.iso, firstDay.iso);
  assert.ok(today.events.some(event => event.title === "Hijri New Year"));
  assert.ok(upcoming.some(day => day.events.some(event => event.title === "Yawme Ashura")));
  assert.ok(upcoming.every(day => day.iso > firstDay.iso));
});

test("the community day changes at midnight in Viramgam", () => {
  assert.equal(communityToday(new Date("2026-12-01T18:29:59Z")), "2026-12-01");
  assert.equal(communityToday(new Date("2026-12-01T18:30:00Z")), "2026-12-02");
});
