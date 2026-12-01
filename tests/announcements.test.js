const test = require("node:test");
const assert = require("node:assert/strict");
const { announcementPayload, newestAnnouncements, announcementsForDay } = require("../src/utils/announcements");
const { timePickerDate, selectedTime } = require("../src/utils/timePicker");

test("announcements send the selected date and enforce the 4000-character limit", () => {
  assert.deepEqual(announcementPayload("  Salaam\nNew community update  ", "2026-12-01"), { announcement: "Salaam\nNew community update", announcementDate: "2026-12-01T12:00:00.000Z" });
  assert.throws(() => announcementPayload(" \n "), /announcement/i);
  assert.equal(announcementPayload("a".repeat(4000), "2026-12-01").announcement.length, 4000);
  assert.throws(() => announcementPayload("a".repeat(4001)), /4,000/);
  assert.throws(() => announcementPayload("Valid", "2026-02-30"), /date/i);
});
test("directory ordering is newest first and keeps older announcements", () => {
  const items = [{ announcementId: 1, createdAt: "2020-01-01", announcement: "Old but not deleted" }, { announcementId: 2, createdAt: "2026-10-29", announcement: "New" }];
  const result = newestAnnouncements(items);
  assert.deepEqual(result.map(item => item.announcementId), [2, 1]);
  assert.equal(items[0].announcementId, 1);
});
test("dashboard filters by announcement date only, even across source pages", async () => {
  const pages = [
    [{ announcementId: 1, announcementDate: "2026-11-30T12:00:00Z", createdAt: "2026-12-01" }, { announcementId: 2, createdAt: "2026-12-01" }],
    [{ announcementId: 3, announcementDate: "2026-12-01T12:00:00Z", createdAt: "2026-11-25" }, { announcementId: 4, announcementDate: "2026-12-02" }]
  ];
  const items = await announcementsForDay(async page => ({ items: pages[page - 1], totalPages: 2 }), "2026-12-01");
  assert.deepEqual(items.map(item => item.announcementId), [3]);
});
test("clock selections preserve HH:mm wall time without UTC conversion", () => {
  assert.equal(selectedTime(new Date(2026, 9, 29, 0, 5)), "00:05");
  assert.equal(selectedTime(new Date(2026, 9, 29, 13, 9)), "13:09");
  const date = timePickerDate("23:45", new Date(2026, 9, 29, 11, 0));
  assert.equal(date.getHours(), 23); assert.equal(date.getMinutes(), 45);
  assert.equal(selectedTime(timePickerDate("", new Date(2026, 9, 29, 11, 25))), "11:25");
});
