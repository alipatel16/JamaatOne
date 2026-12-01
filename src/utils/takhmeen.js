const { canAccessAccounts } = require("./userRoles");

function isFmbCategory(category) {
  return category?.isActive !== false && /\bfmb\b/i.test(String(category?.categoryName || ""));
}

function fmbCategoriesForUser(user, categories) {
  const fmb = categories.filter(isFmbCategory);
  return canAccessAccounts(user) ? fmb : [];
}

function validateTakhmeen(form, categories, banks, paidAmount = 0) {
  if (!form.muminId) return "Select a Mumin.";
  if (!categories.some(item => String(item.categoryId) === String(form.categoryId))) return "Select an accessible FMB category.";
  if (!banks.some(item => String(item.bankAccountId) === String(form.bankAccountId))) return "Select a bank account tagged with this category.";
  const amount = Number(form.niyatAmount);
  if (!Number.isFinite(amount) || amount <= 0) return "Enter a valid niyat amount.";
  if (amount < Number(paidAmount)) return "Niyat amount cannot be less than the amount already paid.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(form.fromDate) || !/^\d{4}-\d{2}-\d{2}$/.test(form.toDate)) return "Select both period dates.";
  if (form.toDate < form.fromDate) return "To date cannot be before from date.";
  if (String(form.remarks || "").trim().length > 500) return "Remarks must be 500 characters or fewer.";
  return "";
}

function takhmeenStartYear(item) {
  return String(item?.fromDate || "").match(/^([1-9]\d{3})-\d{2}-\d{2}(?=[T ]|$)/)?.[1] || "";
}

function takhmeenInYear(item, year) {
  return Boolean(year) && takhmeenStartYear(item) === String(year);
}

function takhmeenYears(items) {
  return [...new Set(items.map(takhmeenStartYear).filter(Boolean))].sort((a, b) => Number(b) - Number(a));
}

function matchesTakhmeenPayer(item, form) {
  return Boolean(item?.takhmeenId && form.muminId && form.categoryId) &&
    String(item.muminId) === String(form.muminId) && String(item.categoryId) === String(form.categoryId);
}

function toPaise(value) {
  if (value == null || (typeof value !== "number" && !/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(String(value).trim()))) return NaN;
  const paise = Math.round(Number(value) * 100);
  return Number(value) >= 0 && Number.isSafeInteger(paise) ? paise : NaN;
}

function validateTakhmeenPayment(form, item, amounts) {
  if (!matchesTakhmeenPayer(item, form) || String(item.takhmeenId) !== String(form.takhmeenId)) {
    return "Select a Takhmeen for this member and category.";
  }
  if (/^cancell?ed$/i.test(String(item.status || "").trim())) return "This Takhmeen has been cancelled.";
  const niyat = toPaise(item.niyatAmount);
  const paid = toPaise(item.paidAmount);
  const remaining = Math.min(toPaise(item.remainingAmount), niyat - paid);
  if (!Number.isFinite(remaining)) return "Unable to confirm the remaining Takhmeen balance.";
  if (remaining <= 0) return "This Takhmeen has no remaining balance.";
  const lines = amounts.map(toPaise);
  const total = lines.reduce((sum, line) => sum + line, 0);
  if (!lines.length || lines.some(line => !Number.isSafeInteger(line) || line <= 0) || !Number.isSafeInteger(total)) {
    return "Enter valid payment amounts with up to two decimal places.";
  }
  if (total > remaining) {
    const amount = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(remaining / 100);
    return `Payment exceeds the remaining Takhmeen amount of ${amount}.`;
  }
  return "";
}

module.exports = { isFmbCategory, fmbCategoriesForUser, validateTakhmeen, takhmeenStartYear, takhmeenInYear, takhmeenYears, matchesTakhmeenPayer, validateTakhmeenPayment };
