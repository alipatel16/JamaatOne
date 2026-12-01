const { colors } = require("../themeColors");

const escapeHtml = value => String(value == null || value === "" ? "—" : value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const rupees = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" });
const money = value => value == null ? "—" : rupees.format(value);
const day = value => value ? String(value).slice(0, 10) : null;
const lines = fields => fields.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
const actor = (name, its, id) => [name, its && `ITS ${its}`, id != null && `#${id}`].filter(Boolean).join(" · ");
const named = (name, id) => [name, id != null && `#${id}`].filter(Boolean).join(" · ");
const audit = (name, its, id, time) => [actor(name, its, id), time].filter(Boolean).join(" · ");
const supporting = value => value ? `<span class="supporting">${escapeHtml(value)}</span>` : "";

function paymentRow(entry) {
  const receipt = entry.receiptNo || (entry.paymentId != null ? `Payment #${entry.paymentId}` : entry.entryType);
  const ids = [
    entry.receiptNo && entry.paymentId != null ? `Payment #${entry.paymentId}` : null,
    entry.takhmeenHistoryId != null ? `History #${entry.takhmeenHistoryId}` : null
  ].filter(Boolean).join(" · ");
  const transaction = [day(entry.transactionDate), entry.entryType].filter(Boolean).join(" · ");
  const recorded = audit(entry.createdByName, entry.createdByItsNo, entry.createdBy, entry.createdAt);
  return `<tr>
    <td><strong>${escapeHtml(receipt)}</strong>${supporting(transaction)}${supporting(ids)}${supporting(recorded && `Recorded by ${recorded}`)}</td>
    <td><strong>${escapeHtml(named(entry.paymentMethodName, entry.paymentMethodId))}</strong>${supporting(entry.paymentReference && `Ref: ${entry.paymentReference}`)}${supporting(entry.remarks)}</td>
    <td class="numeric"><strong>${escapeHtml(money(entry.paidAmount))}</strong>${supporting(entry.paymentAmount != null && `Payment: ${money(entry.paymentAmount)}`)}</td>
    <td class="numeric"><strong>${escapeHtml(money(entry.currentRemainingAmount))}</strong>${supporting(entry.beforeRemainingAmount != null && `Before: ${money(entry.beforeRemainingAmount)}`)}</td>
  </tr>`;
}

function takhmeenReceiptHtml(record, year) {
  const title = `${year ? `${year} ` : ""}Takhmeen receipt`;
  const history = Array.isArray(record.history) ? record.history : [];
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title><style>
@page { size: A4 portrait; margin: 14mm 15mm; }
* { box-sizing: border-box; }
html { color-scheme: light; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; background: #fff; color: ${colors.text}; font: 10pt/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; overflow-wrap: anywhere; }
@media screen { body { max-width: 180mm; margin: 0 auto; padding: 16px; } }
header { border-top: 5pt solid ${colors.primaryStrong}; border-bottom: 1pt solid ${colors.accent}; padding: 11pt 0 9pt; page-break-inside: avoid; break-inside: avoid; }
.lead { display: table; table-layout: fixed; width: 100%; }
.lead > div { display: table-cell; vertical-align: top; }
.lead .reference { width: 32%; padding-left: 10pt; text-align: right; }
.wordmark { color: ${colors.primaryStrong}; font-size: 10pt; letter-spacing: .075em; font-weight: 850; text-transform: uppercase; }
h1, h2, p, dl, dd { margin: 0; }
h1 { color: ${colors.primaryDark}; font-size: 24pt; line-height: 1.14; margin: 5pt 0 3pt; }
.meta, .reference-caption, .supporting { color: ${colors.textSoft}; font-size: 8.5pt; }
.reference-caption { text-transform: uppercase; letter-spacing: .06em; font-weight: 700; }
.reference-id { color: ${colors.primaryDark}; font-size: 15pt; font-weight: 800; }
.status { display: inline-block; margin-top: 4pt; padding: 2pt 7pt; border: 1px solid ${colors.accent}; border-radius: 10pt; background: ${colors.accentSoft}; color: ${colors.text}; font-size: 8pt; font-weight: 750; }
section { margin-top: 11pt; }
h2 { color: ${colors.primaryStrong}; font-size: 12pt; margin-bottom: 6pt; page-break-after: avoid; break-after: avoid; }
.summary { width: 100%; table-layout: fixed; border-collapse: separate; border-spacing: 0; }
.summary td { width: 33.33%; background: ${colors.surfaceTint}; border-top: 1px solid ${colors.borderStrong}; border-bottom: 1px solid ${colors.borderStrong}; border-right: 1px solid ${colors.borderStrong}; padding: 9pt 8pt; }
.summary td:first-child { border-left: 1px solid ${colors.borderStrong}; border-radius: 8pt 0 0 8pt; }
.summary td:last-child { background: ${colors.primarySoft}; border-radius: 0 8pt 8pt 0; }
.summary td strong { display: block; color: ${colors.primaryDark}; font-size: 15pt; font-variant-numeric: tabular-nums; }
.facts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.facts > div { min-width: 0; padding: 3pt 8pt 3pt 0; border-bottom: 1px solid ${colors.border}; page-break-inside: avoid; break-inside: avoid; }
.audit { page-break-inside: avoid; break-inside: avoid; }
.audit dd { font-size: 9pt; }
dt { color: ${colors.textSoft}; font-size: 8pt; }
dd { white-space: pre-wrap; font-weight: 650; }
.payments { width: 100%; table-layout: fixed; border-collapse: collapse; }
.payments thead { display: table-header-group; }
.payments tr { page-break-inside: avoid; break-inside: avoid; }
.payments th { color: ${colors.primaryDark}; background: ${colors.primarySoft}; border-block: 1px solid ${colors.borderStrong}; font-size: 8.5pt; text-align: left; }
.payments td { border-bottom: 1px solid ${colors.border}; vertical-align: top; }
.payments th, .payments td { padding: 4pt 5pt; }
.payments tr:nth-child(even) td { background: ${colors.surfaceMuted}; }
.payments .numeric { text-align: right; font-variant-numeric: tabular-nums; }
.supporting { display: block; margin-top: 1pt; white-space: pre-wrap; }
</style></head><body>
<header><div class="lead">
  <div><p class="wordmark">JamaatOne · Accounts</p><h1>${escapeHtml(title)}</h1>
  <p class="meta">${escapeHtml(record.jamaatName || "JamaatOne")} · ${escapeHtml(record.categoryName || "FMB")}</p></div>
  <div class="reference"><p class="reference-caption">Takhmeen reference</p><p class="reference-id">#${escapeHtml(record.takhmeenId)}</p>
  ${record.status ? `<p class="status">${escapeHtml(record.status)}</p>` : ""}</div>
</div></header>
<section><h2>Payment summary <span class="meta">(INR)</span></h2>
<table class="summary"><tbody><tr>
  ${[["Niyat amount", record.niyatAmount], ["Total paid", record.paidAmount], ["Remaining balance", record.remainingAmount]].map(([label, value]) =>
    `<td><span class="meta">${label}</span><strong>${escapeHtml(money(value))}</strong></td>`).join("")}
</tr></tbody></table></section>
<section><h2>Member and pledge</h2><dl class="facts">${lines([
  ["Member", record.muminName], ["ITS ID", record.muminItsId], ["Member ID", record.muminId],
  ["Head of family ID", record.hofId], ["Family members", record.familyMemberCount],
  ["Jamaat", named(record.jamaatName, record.jamaatId)], ["Category", named(record.categoryName, record.categoryId)],
  ["Bank account", named(record.bankAccountName, record.bankAccountId)],
  ["Pledge period", `${day(record.fromDate) || "—"} to ${day(record.toDate) || "—"}`],
  ["Remarks", record.remarks]
])}</dl></section>
<section class="audit"><h2>Record history</h2><dl class="facts">${lines([
  ["Created", audit(record.createdByName, record.createdByItsNo, record.createdBy, record.createdAt)],
  ["Last updated", audit(record.updatedByName, record.updatedByItsNo, record.updatedBy, record.updatedAt)],
  ...(record.cancelledAt || record.cancelledBy != null ? [["Cancelled", audit(record.cancelledByName, null, record.cancelledBy, record.cancelledAt)]] : [])
])}</dl></section>
<section><h2>Linked payment history</h2>${history.length ? `<table class="payments">
<colgroup><col style="width:34%"><col style="width:26%"><col style="width:20%"><col style="width:20%"></colgroup>
<thead><tr><th scope="col">Receipt &amp; date <span class="supporting">Takhmeen #${escapeHtml(record.takhmeenId)}</span></th><th scope="col">Method &amp; reference</th><th scope="col" class="numeric">Credited</th><th scope="col" class="numeric">Balance after</th></tr></thead>
<tbody>${history.map(paymentRow).join("")}</tbody></table>` : "<p>No payments linked to this Takhmeen.</p>"}</section>
</body></html>`;
}

module.exports = { takhmeenReceiptHtml };
