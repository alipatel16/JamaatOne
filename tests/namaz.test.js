const test = require("node:test");
const assert = require("node:assert/strict");
const { getPrayerTimes, getPrayerCalendar, prayerTime, nearestPrayer, clockInZone } = require("../src/services/islamicData");

const location = { latitude: 23.12, longitude: 72.03, timezone: "Asia/Kolkata" };
const firstDay = { sihori: "2026-12-01 05:50:00", fajr: "2026-12-01 06:29:00", zawaal: "2026-12-01 12:32:00", nisful_layl: "2026-12-02 00:32:00" };
const secondDay = { fajr: "2026-12-02 06:29:00" };
const fetchRows = (verify, data) => async (url, options) => {
  const request = new URL(url);
  assert.equal(request.origin + request.pathname, "https://mumineen.org/api/v1/salaat");
  assert.deepEqual(options.headers, { Accept: "application/json" });
  for (const [key, value] of Object.entries(location)) assert.equal(request.searchParams.get(key), String(value));
  verify(request.searchParams);
  return { ok: true, json: async () => ({ data }) };
};

test("daily and monthly Namaaz use the provider's dated schedule and time zone", async () => {
  const row = await getPrayerTimes({ ...location, date: "2026-12-01" }, fetchRows(params => {
    assert.equal(params.get("start"), "2026-12-01");
    assert.equal(params.has("end"), false);
  }, { "2026-12-01": firstDay }));
  assert.deepEqual(row, { date: "2026-12-01", timings: firstDay });
  const month = await getPrayerCalendar({ ...location, date: "2024-02-15" }, fetchRows(params => {
    assert.equal(params.get("start"), "2024-02-01");
    assert.equal(params.get("end"), "2024-02-29");
  }, { "2024-02-02": secondDay, "2024-02-01": firstDay, "2024-03-01": {} }));
  assert.deepEqual(month.map(day => day.date), ["2024-02-01", "2024-02-02"]);
});

test("after-midnight provider times retain their date and display without timezone conversion", () => {
  const layl = prayerTime(firstDay.nisful_layl);
  assert.deepEqual(layl, { date: "2026-12-02", time: "00:32", minutes: 32 });
  assert.deepEqual(clockInZone(new Date("2026-12-01T18:29:00Z"), location.timezone), { date: "2026-12-01", minutes: 1439 });
  const selected = nearestPrayer([{ key: "fajr", ...prayerTime(firstDay.fajr) }, { key: "layl", ...layl }], { date: "2026-12-01", minutes: 1439 });
  assert.equal(selected.key, "layl");
  assert.equal(prayerTime("invalid"), null);
});

test("both Namaaz views send Kolkata when the browser reports the Calcutta alias", async () => {
  const browserLocation = { ...location, timezone: "Asia/Calcutta", date: "2026-12-01" };
  const provider = fetchRows(() => {}, { "2026-12-01": firstDay });
  assert.deepEqual(await getPrayerTimes(browserLocation, provider), { date: browserLocation.date, timings: firstDay });
  assert.deepEqual(await getPrayerCalendar(browserLocation, provider), [{ date: browserLocation.date, timings: firstDay }]);
});
