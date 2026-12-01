async function collectPages(load, { include = () => true, isActive = () => true } = {}) {
  const items = [];
  let totalPages = 1;
  for (let page = 1; page <= totalPages && isActive(); page += 1) {
    const result = await load(page);
    if (!isActive()) break;
    if (!Array.isArray(result?.items)) {
      if (result && result.items == null && Number(result.totalCount) === 0) break;
      throw new Error("The server returned an invalid list.");
    }
    items.push(...result.items.filter(include));
    const reportedPages = Number(result.totalPages);
    if (page === 1 && Number.isSafeInteger(reportedPages) && reportedPages > 0) totalPages = reportedPages;
  }
  return items;
}

module.exports = { collectPages };
