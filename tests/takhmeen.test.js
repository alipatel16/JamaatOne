const test = require("node:test");
const assert = require("node:assert/strict");
const { isFmbCategory, fmbCategoriesForUser, validateTakhmeen, validateTakhmeenPayment, takhmeenInYear } = require("../src/utils/takhmeen");
const { takhmeenReceiptHtml } = require("../src/utils/takhmeenReceipt");
const categories = [
  { categoryId: 1, categoryName: "FMB" },
  { categoryId: 2, categoryName: "Madrasa" },
  { categoryId: 3, categoryName: "FMB", isActive: false }
];
test("FMB matching uses category text and excludes inactive and other categories", () => {
  assert.equal(isFmbCategory({ categoryName: " fmb " }), true);
  assert.equal(isFmbCategory(categories[1]), false);
  assert.equal(isFmbCategory(categories[2]), false);
});
test("committee access follows the accessible category response and ordinary members are excluded", () => {
  assert.deepEqual(fmbCategoriesForUser({ role: "COMMITTEE_MEMBER" }, [categories[1]]), []);
  assert.deepEqual(fmbCategoriesForUser({ role: "COMMITTEE_MEMBER" }, [categories[0]]), [categories[0]]);
  assert.deepEqual(fmbCategoriesForUser({ role: "USER" }, categories), []);
  assert.deepEqual(fmbCategoriesForUser({ role: "FMB_USER" }, categories), []);
  assert.deepEqual(fmbCategoriesForUser({ roles: [{ roleName: "FMB_User" }, { roleName: "Committee_Member" }] }, categories), [categories[0]]);
  assert.deepEqual(fmbCategoriesForUser({ role: "AAMIL" }, categories), [categories[0]]);
});
test("the supplied Committee_Member role sees Takhmeen when the category API returns FMB", () => {
  const user = { userId: 4, roleName: "Committee_Member", jamaatId: 1 };
  const accessibleCategories = [{ categoryId: 2, jamaatId: 1, categoryName: "FMB", isActive: true }];
  assert.deepEqual(fmbCategoriesForUser(user, accessibleCategories), accessibleCategories);
  assert.deepEqual(fmbCategoriesForUser(user, [{ categoryId: 3, categoryName: "Madrasa", isActive: true }]), []);
  assert.deepEqual(fmbCategoriesForUser(user, [{ ...accessibleCategories[0], isActive: false }]), []);
});
test("validates pledge dates, linked bank and amount already paid", () => {
  const form = { muminId: "1", categoryId: "1", bankAccountId: "4", niyatAmount: "40000", fromDate: "2026-10-21", toDate: "2027-10-20" };
  assert.equal(validateTakhmeen(form, [categories[0]], [{ bankAccountId: 4 }]), "");
  assert.notEqual(validateTakhmeen({ ...form, toDate: "2026-01-01" }, [categories[0]], [{ bankAccountId: 4 }]), "");
  assert.notEqual(validateTakhmeen(form, [categories[0]], [], 0), "");
  assert.notEqual(validateTakhmeen(form, [categories[0]], [{ bankAccountId: 4 }], 45000), "");
});

test("single and split payments cannot exceed the latest remaining Takhmeen balance", () => {
  const pledge = { takhmeenId: 15, muminId: 534, categoryId: 2, niyatAmount: 20000, paidAmount: 10000, remainingAmount: 10000 };
  const form = { takhmeenId: "15", muminId: "534", categoryId: "2" };
  assert.match(validateTakhmeenPayment(form, pledge, [20000.01]), /exceeds/i);
  assert.match(validateTakhmeenPayment(form, pledge, [5000, 5000.01]), /exceeds/i);
  assert.equal(validateTakhmeenPayment(form, pledge, [4000.01, 5999.99]), "");
  assert.match(validateTakhmeenPayment(form, { ...pledge, remainingAmount: 0 }, [1]), /balance/i);
  assert.match(validateTakhmeenPayment(form, { ...pledge, status: "Cancelled" }, [1]), /cancelled/i);
  assert.match(validateTakhmeenPayment(form, { ...pledge, muminId: 535 }, [10]), /select/i);
  assert.match(validateTakhmeenPayment(form, { ...pledge, remainingAmount: null }, [10]), /balance/i);
});

test("a Takhmeen belongs to the Gregorian year its pledge period starts in", () => {
  const pledge = { fromDate: "2026-12-20T12:00:00Z", toDate: "2027-12-19T12:00:00Z" };
  assert.equal(takhmeenInYear(pledge, "2026"), true);
  assert.equal(takhmeenInYear(pledge, "2027"), false);
});

test("the printable receipt carries the household count and all linked transactions safely", () => {
  const html = takhmeenReceiptHtml({
    takhmeenId: 12, muminName: "<Member>", familyMemberCount: 4, jamaatName: "Viramgam",
    fromDate: "2026-12-20", toDate: "2027-12-19", niyatAmount: 20000, paidAmount: 10000, remainingAmount: 10000,
    history: [{ receiptNo: "JF-012", transactionDate: "2027-01-01", paymentMethodName: "Cash", paymentReference: "Ref & 1" }]
  }, "2026");
  for (const text of ["2026 Takhmeen receipt", "Family members</dt><dd>4", "JF-012", "2027-01-01", "Cash", "Ref &amp; 1", "&lt;Member&gt;", "20,000.00"]) assert.ok(html.includes(text), text);
  assert.ok(!html.includes("<Member>"));
});
