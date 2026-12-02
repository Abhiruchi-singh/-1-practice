const parseContactsPagination = (metadata, pageIndex, pageSize) => {
  const p = metadata?.pagination || {};
  const totalItems = Number(p.totalItems) || 0;
  const currentPage = Number(p.currentPage) || pageIndex;
  const totalPages = totalItems > 0 ? Math.max(1, Math.ceil(totalItems / pageSize)) : 1;
  return { totalItems, currentPage, recordPerPage: pageSize, totalPages };
};

const getVisiblePageNumbers = (currentPage, totalPages, compact = false) => {
  const maxDirect = compact ? 5 : 7;
  if (totalPages <= maxDirect) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = new Set([1, totalPages, currentPage]);
  if (currentPage > 1) pages.add(currentPage - 1);
  if (currentPage < totalPages) pages.add(currentPage + 1);

  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
    if (!compact) pages.add(4);
  }
  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
    if (!compact) pages.add(totalPages - 3);
  }

  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, idx) => {
    if (idx > 0 && page - sorted[idx - 1] > 1) result.push('ellipsis');
    result.push(page);
  });
  return result;
};

const getContactSerialNumber = (index, currentPage, pageSize, usePaginatedSerial) =>
  usePaginatedSerial ? (currentPage - 1) * pageSize + index + 1 : index + 1;

export {
  parseContactsPagination,
  getVisiblePageNumbers,
  getContactSerialNumber,
};
