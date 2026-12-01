import { apiRequest, liveApiRequest } from "./client";
import { endpoints, liveEndpoints } from "./endpoints";

function withOptionalQuery(path, values = {}) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const query = params.toString();
  if (!query) return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${query}`;
}

function withOptionalJamaat(path, jamaatId) {
  return withOptionalQuery(path, { jamaatId });
}

function normalizeDayBookPayload(payload) {
  const fieldValues = Array.isArray(payload?.fieldValues)
    ? payload.fieldValues
        .filter(item => item && item.fieldId != null)
        .map(item => ({
          fieldId: Number(item.fieldId),
          value: item.value == null ? null : String(item.value)
        }))
    : [];

  return {
    entryType: payload?.entryType || null,
    categoryId: Number(payload?.categoryId),
    subCategoryId: payload?.subCategoryId ? Number(payload.subCategoryId) : null,
    amount: Number(payload?.amount),
    paymentMethodId: Number(payload?.paymentMethodId),
    paymentReferenceNo: payload?.paymentReferenceNo || null,
    remarks: payload?.remarks || null,
    transactionDate: payload?.transactionDate || null,
    bankAccountId: Number(payload?.bankAccountId),
    fieldValues
  };
}

function normalizeTakhmeenLink(payload) {
  const considerTakhmeen = payload?.considerTakhmeen === true;
  const takhmeenId = Number(payload?.takhmeenId);
  return { considerTakhmeen, ...(considerTakhmeen && Number.isSafeInteger(takhmeenId) && takhmeenId > 0 ? { takhmeenId } : {}) };
}

function normalizePaymentPayload(payload, includeMuminId) {
  const fieldValues = Array.isArray(payload?.fieldValues)
    ? payload.fieldValues
        .filter(item => item && item.fieldId != null)
        .map(item => ({
          fieldId: Number(item.fieldId),
          value: item.value == null ? null : String(item.value)
        }))
    : [];

  return {
    ...(includeMuminId ? { muminId: Number(payload?.muminId) } : {}),
    ...(includeMuminId ? normalizeTakhmeenLink(payload) : {}),
    categoryId: Number(payload?.categoryId),
    subCategoryId: payload?.subCategoryId ? Number(payload.subCategoryId) : null,
    amount: Number(payload?.amount),
    paymentMethodId: Number(payload?.paymentMethodId),
    paymentReference: payload?.paymentReference || null,
    remarks: payload?.remarks || null,
    transactionDate: payload?.transactionDate || null,
    bankAccountId: Number(payload?.bankAccountId),
    fieldValues
  };
}

function normalizeReceiptPayload(payload) {
  const fieldValues = Array.isArray(payload?.fieldValues)
    ? payload.fieldValues
        .filter(item => item && item.fieldId != null)
        .map(item => ({
          fieldId: Number(item.fieldId),
          value: item.value == null ? null : String(item.value)
        }))
    : [];

  const lines = Array.isArray(payload?.lines)
    ? payload.lines
        .filter(Boolean)
        .map(item => ({
          paymentMethodId: Number(item.paymentMethodId),
          amount: Number(item.amount),
          paymentReference: String(item.paymentReference || "").trim() || null,
          chequeNo: String(item.chequeNo || "").trim() || null,
          drawerBank: String(item.drawerBank || "").trim() || null,
          remarks: String(item.remarks || "").trim() || null
        }))
    : [];

  return {
    muminId: Number(payload?.muminId),
    categoryId: Number(payload?.categoryId),
    subCategoryId: payload?.subCategoryId ? Number(payload.subCategoryId) : null,
    bankAccountId: Number(payload?.bankAccountId),
    transactionDate: payload?.transactionDate || null,
    remarks: payload?.remarks || null,
    fieldValues,
    lines,
    ...normalizeTakhmeenLink(payload)
  };
}

function normalizeTakhmeenPayload(payload, creating) {
  return {
    ...(creating ? { muminId: Number(payload.muminId), categoryId: Number(payload.categoryId) } : {}),
    fromDate: payload.fromDate,
    toDate: payload.toDate,
    niyatAmount: Number(payload.niyatAmount),
    bankAccountId: Number(payload.bankAccountId),
    remarks: String(payload.remarks || "").trim() || null
  };
}

function normalizeBankAccountBasePayload(payload) {
  return {
    bankAccountName: payload?.bankAccountName || null,
    bankName: payload?.bankName || null,
    bankAccountNumber: payload?.bankAccountNumber || null,
    accountHolderName: payload?.accountHolderName || null,
    ifscCode: payload?.ifscCode || null,
    branchName: payload?.branchName || null,
    remarks: payload?.remarks || null,
    categoryIds: Array.isArray(payload?.categoryIds)
      ? payload.categoryIds.map(value => Number(value)).filter(Number.isFinite)
      : []
  };
}

function normalizeCreateBankAccountPayload(payload) {
  return {
    ...normalizeBankAccountBasePayload(payload),
    openingBalance: Number(payload?.openingBalance || 0),
    accountCode: payload?.accountCode ? String(payload.accountCode).trim() : null,
    startingReceiptNo: Number(payload?.startingReceiptNo),
    startingVoucherNo: Number(payload?.startingVoucherNo)
  };
}

function normalizeUpdateBankAccountPayload(payload) {
  return normalizeBankAccountBasePayload(payload);
}

function normalizeBankDepositPayload(payload) {
  return {
    paymentMethodId: Number(payload?.paymentMethodId),
    bankAccountId: Number(payload?.bankAccountId),
    amount: Number(payload?.amount),
    depositDate: payload?.depositDate || null,
    depositReferenceNo: payload?.depositReferenceNo || null,
    remarks: payload?.remarks || null,
    ...(Array.isArray(payload?.chequeIds)
      ? { chequeIds: payload.chequeIds.map(Number) }
      : {})
  };
}

export const accountsApi = {
  getCashTransfers(filters = {}) {
    const { pageNumber = 1, pageSize = 20, userId, fromUserId, toUserId, bankAccountId, fromDate, toDate } = filters;
    return liveApiRequest(withOptionalQuery(liveEndpoints.accounts.cashTransfers, {
      pageNumber, pageSize, userId, fromUserId, toUserId, bankAccountId, fromDate, toDate
    }));
  },
  getCashTransfer(id) { return liveApiRequest(liveEndpoints.accounts.cashTransferById(id)); },
  getUserHoldings(id) { return liveApiRequest(liveEndpoints.accounts.userHoldings(id)); },
  createCashTransfer(payload) {
    return liveApiRequest(liveEndpoints.accounts.cashTransfers, { method: "POST", body: {
      fromUserId: Number(payload.fromUserId), toUserId: Number(payload.toUserId), bankAccountId: Number(payload.bankAccountId),
      cashAmount: Number(payload.cashAmount || 0), chequeIds: (payload.chequeIds || []).map(Number),
      remarks: String(payload.remarks || "").trim() || null
    } });
  },
  getTakhmeen(filters = {}) {
    const { pageNumber = 1, pageSize = 20, jamaatId, muminId, categoryId, status, fromDate, toDate, hasRemaining, search } = filters;
    return liveApiRequest(withOptionalQuery(liveEndpoints.accounts.takhmeen, {
      pageNumber, pageSize, jamaatId, muminId, categoryId, status, fromDate, toDate, hasRemaining, search
    }));
  },
  getTakhmeenById(id) {
    return liveApiRequest(liveEndpoints.accounts.takhmeenById(id));
  },
  createTakhmeen(payload) {
    return liveApiRequest(liveEndpoints.accounts.takhmeen, { method: "POST", body: normalizeTakhmeenPayload(payload, true) });
  },
  updateTakhmeen(id, payload) {
    return liveApiRequest(liveEndpoints.accounts.takhmeenById(id), { method: "PUT", body: normalizeTakhmeenPayload(payload, false) });
  },
  deleteTakhmeen(id) {
    return liveApiRequest(liveEndpoints.accounts.takhmeenById(id), { method: "DELETE" });
  },
  // Published payment configuration APIs.
  getPaymentCategories(jamaatId) {
    return liveApiRequest(
      withOptionalJamaat(liveEndpoints.accounts.paymentCategories, jamaatId)
    );
  },
  getPaymentCategory(categoryId) {
    return liveApiRequest(liveEndpoints.accounts.paymentCategoryById(categoryId));
  },
  createPaymentCategory(payload) {
    const body =
      payload && typeof payload === "object"
        ? {
            jamaatId: Number(payload.jamaatId),
            name: String(payload.name || "").trim()
          }
        : { name: String(payload || "").trim() };
    return liveApiRequest(liveEndpoints.accounts.paymentCategories, {
      method: "POST",
      body
    });
  },
  updatePaymentCategory(categoryId, payload) {
    return liveApiRequest(liveEndpoints.accounts.paymentCategoryById(categoryId), {
      method: "PUT",
      body: { name: payload.name, isActive: Boolean(payload.isActive) }
    });
  },
  deletePaymentCategory(categoryId) {
    return liveApiRequest(liveEndpoints.accounts.paymentCategoryById(categoryId), {
      method: "DELETE"
    });
  },

  getPaymentSubCategories(jamaatId, entryType) {
    return liveApiRequest(
      withOptionalQuery(liveEndpoints.accounts.paymentSubCategories, {
        jamaatId,
        entryType
      })
    );
  },
  getPaymentSubCategoriesByCategory(categoryId, entryType) {
    return liveApiRequest(
      withOptionalQuery(
        liveEndpoints.accounts.paymentSubCategoriesByCategory(categoryId),
        { entryType }
      )
    );
  },
  getPaymentSubCategory(subCategoryId) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentSubCategoryById(subCategoryId)
    );
  },
  createPaymentSubCategory(categoryId, name, entryType) {
    return liveApiRequest(liveEndpoints.accounts.paymentSubCategories, {
      method: "POST",
      body: {
        categoryId: Number(categoryId),
        name,
        entryType: entryType || null
      }
    });
  },
  updatePaymentSubCategory(subCategoryId, payload) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentSubCategoryById(subCategoryId),
      {
        method: "PUT",
        body: {
          categoryId: Number(payload.categoryId),
          name: payload.name,
          isActive: Boolean(payload.isActive),
          entryType: payload.entryType || null
        }
      }
    );
  },
  deletePaymentSubCategory(subCategoryId) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentSubCategoryById(subCategoryId),
      { method: "DELETE" }
    );
  },

  getPaymentFields(jamaatId) {
    return liveApiRequest(
      withOptionalJamaat(liveEndpoints.accounts.paymentFields, jamaatId)
    );
  },
  getPaymentFieldsBySubCategory(subCategoryId) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentFieldsBySubCategory(subCategoryId)
    );
  },
  getPaymentField(fieldId) {
    return liveApiRequest(liveEndpoints.accounts.paymentFieldById(fieldId));
  },
  createPaymentField(payload) {
    return liveApiRequest(liveEndpoints.accounts.paymentFields, {
      method: "POST",
      body: {
        subCategoryId: Number(payload.subCategoryId),
        fieldName: payload.fieldName,
        fieldKey: payload.fieldKey,
        fieldType: payload.fieldType,
        isRequired: Boolean(payload.isRequired),
        displayOrder: Number(payload.displayOrder || 0)
      }
    });
  },
  updatePaymentField(fieldId, payload) {
    return liveApiRequest(liveEndpoints.accounts.paymentFieldById(fieldId), {
      method: "PUT",
      body: {
        subCategoryId: Number(payload.subCategoryId),
        fieldName: payload.fieldName,
        fieldKey: payload.fieldKey,
        fieldType: payload.fieldType,
        isRequired: Boolean(payload.isRequired),
        displayOrder: Number(payload.displayOrder || 0),
        isActive: Boolean(payload.isActive)
      }
    });
  },
  deletePaymentField(fieldId) {
    return liveApiRequest(liveEndpoints.accounts.paymentFieldById(fieldId), {
      method: "DELETE"
    });
  },

  getPaymentMethods() {
    return liveApiRequest(liveEndpoints.accounts.paymentMethods);
  },
  getPaymentMethod(paymentMethodId) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentMethodById(paymentMethodId)
    );
  },
  createPaymentMethod(name) {
    return liveApiRequest(liveEndpoints.accounts.paymentMethods, {
      method: "POST",
      body: { name }
    });
  },
  updatePaymentMethod(paymentMethodId, payload) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentMethodById(paymentMethodId),
      {
        method: "PUT",
        body: { name: payload.name, isActive: Boolean(payload.isActive) }
      }
    );
  },
  deletePaymentMethod(paymentMethodId) {
    return liveApiRequest(
      liveEndpoints.accounts.paymentMethodById(paymentMethodId),
      { method: "DELETE" }
    );
  },

  getPayments(filters = {}) {
    return liveApiRequest(liveEndpoints.accounts.pagedPayments(filters));
  },
  getPayment(paymentId) {
    return liveApiRequest(liveEndpoints.accounts.paymentById(paymentId));
  },
  createPayment(payload) {
    return liveApiRequest(liveEndpoints.accounts.payments, {
      method: "POST",
      body: normalizePaymentPayload(payload, true)
    });
  },
  updatePayment(paymentId, payload) {
    return liveApiRequest(liveEndpoints.accounts.paymentById(paymentId), {
      method: "PUT",
      body: normalizePaymentPayload(payload, false)
    });
  },
  refundPayment(paymentId) {
    return liveApiRequest(liveEndpoints.accounts.refundPayment(paymentId), {
      method: "PUT"
    });
  },
  getPaymentLogs(paymentId) {
    return liveApiRequest(liveEndpoints.accounts.paymentLogs(paymentId));
  },
  createReceipt(payload) {
    return liveApiRequest(liveEndpoints.accounts.receipts, {
      method: "POST",
      body: normalizeReceiptPayload(payload)
    });
  },
  getReceiptById(receiptId) {
    return liveApiRequest(liveEndpoints.accounts.receiptById(receiptId));
  },
  refundReceipt(receiptId) {
    return liveApiRequest(liveEndpoints.accounts.refundReceipt(receiptId), {
      method: "PUT"
    });
  },
  getMuminLedger(muminId, pageNumber = 1, pageSize = 20) {
    return liveApiRequest(
      liveEndpoints.accounts.muminLedger(muminId, pageNumber, pageSize)
    );
  },

  // Published Day Book APIs.
  getDaybook(filters = {}) {
    return liveApiRequest(liveEndpoints.accounts.pagedDaybook(filters));
  },
  getDaybookEntry(dayBookId) {
    return liveApiRequest(liveEndpoints.accounts.daybookById(dayBookId));
  },
  createDaybookEntry(payload) {
    return liveApiRequest(liveEndpoints.accounts.daybook, {
      method: "POST",
      body: normalizeDayBookPayload(payload)
    });
  },
  updateDaybookEntry(dayBookId, payload) {
    return liveApiRequest(liveEndpoints.accounts.daybookById(dayBookId), {
      method: "PUT",
      body: normalizeDayBookPayload(payload)
    });
  },
  deleteDaybookEntry(dayBookId) {
    return liveApiRequest(liveEndpoints.accounts.daybookById(dayBookId), {
      method: "DELETE"
    });
  },
  refundDaybookEntry(dayBookId) {
    return liveApiRequest(liveEndpoints.accounts.refundDaybook(dayBookId), {
      method: "PUT"
    });
  },
  getDaybookLogs(dayBookId) {
    return liveApiRequest(liveEndpoints.accounts.daybookLogs(dayBookId));
  },

  // Published bank account, deposit and summary APIs.
  getBankAccounts() {
    return liveApiRequest(liveEndpoints.accounts.bankAccounts);
  },
  getBankAccount(bankAccountId) {
    return liveApiRequest(liveEndpoints.accounts.bankAccountById(bankAccountId));
  },
  createBankAccount(payload) {
    return liveApiRequest(liveEndpoints.accounts.bankAccounts, {
      method: "POST",
      body: normalizeCreateBankAccountPayload(payload)
    });
  },
  updateBankAccount(bankAccountId, payload) {
    return liveApiRequest(liveEndpoints.accounts.bankAccountById(bankAccountId), {
      method: "PUT",
      body: normalizeUpdateBankAccountPayload(payload)
    });
  },
  deleteBankAccount(bankAccountId) {
    return liveApiRequest(liveEndpoints.accounts.bankAccountById(bankAccountId), {
      method: "DELETE"
    });
  },

  getBankDeposits(filters = {}) {
    return liveApiRequest(liveEndpoints.accounts.pagedDeposits(filters));
  },
  getCheques(filters = {}) {
    const { pageNumber = 1, pageSize = 20, status, bankAccountId,
      bankDepositId, dayBookId, search, fromDate, toDate, holderUserId, mine } = filters;
    return liveApiRequest(withOptionalQuery(liveEndpoints.accounts.cheques, {
      pageNumber, pageSize, status, bankAccountId, bankDepositId, dayBookId,
      search, fromDate, toDate, holderUserId, mine
    }));
  },
  getBankDeposit(bankDepositId) {
    return liveApiRequest(liveEndpoints.accounts.depositById(bankDepositId));
  },
  createBankDeposit(payload) {
    return liveApiRequest(liveEndpoints.accounts.deposits, {
      method: "POST",
      body: normalizeBankDepositPayload(payload)
    });
  },
  updateBankDeposit(bankDepositId, payload) {
    return liveApiRequest(liveEndpoints.accounts.depositById(bankDepositId), {
      method: "PUT",
      body: normalizeBankDepositPayload(payload)
    });
  },
  deleteBankDeposit(bankDepositId) {
    return liveApiRequest(liveEndpoints.accounts.depositById(bankDepositId), {
      method: "DELETE"
    });
  },
  getBankDepositLogs(bankDepositId) {
    return liveApiRequest(liveEndpoints.accounts.depositLogs(bankDepositId));
  },
  getCashSummary(filters = {}) {
    return liveApiRequest(liveEndpoints.accounts.cashSummary(filters));
  },
  getCollectionSummary(filters = {}) {
    return liveApiRequest(liveEndpoints.accounts.collectionSummary(filters));
  },
  // Compatibility alias for callers from the previous collection-summary implementation.
  getMyCollectionSummary(filters = {}) {
    return liveApiRequest(liveEndpoints.accounts.collectionSummary(filters));
  },

  // Legacy aliases retained for older callers.
  getMyPayments() {
    return apiRequest(endpoints.myPayments);
  },
  getReceipt(paymentId) {
    return apiRequest(endpoints.paymentReceipt(paymentId));
  },
  getLedgers() {
    return apiRequest(endpoints.ledgers);
  },
  getUserLedger(muminId, pageNumber = 1, pageSize = 20) {
    return liveApiRequest(
      liveEndpoints.accounts.muminLedger(muminId, pageNumber, pageSize)
    );
  }
};
