import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { getVisiblePageNumbers } from '../utils/pagination';
import { formatAllContactsText } from '../utils/allContactsText';

const ContactsPagination = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  loading,
  onPageChange,
}) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);

  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const isLargePageCount = totalPages > 10;
  const visiblePages = getVisiblePageNumbers(currentPage, totalPages, isLargePageCount);

  const navBtnClass =
    'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#e9edef] bg-white text-[#111b21] transition-colors hover:bg-[#f0f2f5] disabled:opacity-40 disabled:cursor-not-allowed';

  const pageBtnClass = (page) =>
    `shrink-0 min-w-[32px] h-8 px-2 rounded-lg text-[12px] font-semibold transition-colors border disabled:opacity-40 ${
      page === currentPage
        ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
        : 'bg-white text-[#111b21] border-[#e9edef] hover:bg-[#f0f2f5]'
    }`;

  const renderPageButtons = () =>
    visiblePages.map((page, idx) =>
      page === 'ellipsis' ? (
        <span key={`ellipsis-${idx}`} className="px-0.5 text-[12px] text-[#94a3b8] select-none shrink-0">
          …
        </span>
      ) : (
        <button
          key={page}
          type="button"
          onClick={() => onPageChange(page)}
          disabled={loading}
          aria-label={ac('pagination.pageN', { page })}
          aria-current={page === currentPage ? 'page' : undefined}
          className={pageBtnClass(page)}
        >
          {page}
        </button>
      ),
    );

  return (
    <div className="border-t border-[#e9edef] bg-[#f8fafc] px-3 sm:px-4 py-3.5 space-y-3">
      <p className="text-[11px] sm:text-[12px] font-medium text-[#667781] text-center sm:text-left">
        {ac('pagination.showing', { from: startItem, to: endItem, total: totalItems })}
      </p>

      {isLargePageCount ? (
        <>
          {/* Compact controls on small screens when many pages */}
          <div className="flex sm:hidden items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label={ac('pagination.previous')}
              className={navBtnClass}
            >
              <ChevronLeft size={16} />
            </button>
            <div className="flex flex-col items-center min-w-0 px-1">
              <span className="text-[12px] font-semibold text-[#111b21]">
                {ac('pagination.pageOf', { page: currentPage, totalPages })}
              </span>
              <span className="text-[10px] text-[#94a3b8] truncate max-w-[160px]">
                {startItem}–{endItem}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              aria-label={ac('pagination.next')}
              className={navBtnClass}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Scrollable page strip on sm+, full buttons on lg+ */}
          <div className="hidden sm:flex items-center justify-end gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1 || loading}
              aria-label={ac('pagination.previous')}
              className={navBtnClass}
            >
              <ChevronLeft size={16} />
            </button>

            <div className="flex items-center gap-1 overflow-x-auto max-w-full px-0.5 py-0.5 lg:overflow-visible lg:flex-wrap lg:justify-end">
              <span className="lg:hidden shrink-0 text-[11px] font-semibold text-[#667781] px-1">
                {currentPage}/{totalPages}
              </span>
              {renderPageButtons()}
            </div>

            <button
              type="button"
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages || loading}
              aria-label={ac('pagination.next')}
              className={navBtnClass}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1 || loading}
            aria-label={ac('pagination.previous')}
            className={navBtnClass}
          >
            <ChevronLeft size={16} />
          </button>

          <div className="flex items-center gap-1 flex-wrap justify-center max-w-full overflow-x-auto px-0.5">
            {renderPageButtons()}
          </div>

          <button
            type="button"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages || loading}
            aria-label={ac('pagination.next')}
            className={navBtnClass}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default ContactsPagination;
