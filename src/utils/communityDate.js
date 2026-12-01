const jamaatFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit"
});

function dateOnly(value) {
  return String(value || "").match(/^\d{4}-\d{2}-\d{2}(?=T|$)/)?.[0] || "";
}

function communityToday(now = new Date()) {
  const parts = Object.fromEntries(jamaatFormatter.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

module.exports = { dateOnly, communityToday };
