const { collectPages } = require("./collectPages");
const { dateOnly } = require("./communityDate");

function announcementPayload(value, day) {
  const announcement = String(value || "").trim();
  if (!announcement) throw new Error("Enter an announcement.");
  if (announcement.length > 4000) throw new Error("Announcement must be 4,000 characters or fewer.");
  const date = dateOnly(day);
  const timestamp = date && new Date(`${date}T12:00:00.000Z`);
  if (date !== day || !timestamp || !Number.isFinite(timestamp.getTime()) || dateOnly(timestamp.toISOString()) !== date) {
    throw new Error("Select a valid announcement date.");
  }
  return { announcement, announcementDate: timestamp.toISOString() };
}
function newestAnnouncements(items) {
  return [...(items || [])].sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0) || Number(b.announcementId) - Number(a.announcementId));
}
async function announcementsForDay(load, day, isActive) {
  const records = await collectPages(load, { include: item => dateOnly(item?.announcementDate) === day, isActive });
  return newestAnnouncements(records);
}

module.exports = { announcementPayload, newestAnnouncements, announcementsForDay };
