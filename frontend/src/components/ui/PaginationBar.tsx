import React from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

interface PaginationBarProps {
  currentPage: number;
  totalPages: number;
  totalItems?: number;
  itemsPerPage?: number;
  onPageChange: (page: number) => void;
  className?: string;
}

/**
 * Centered Emerald Green pagination bar used across list, grid, and table views.
 */
const PaginationBar: React.FC<PaginationBarProps> = ({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  className = '',
}) => {
  if (totalPages <= 1) return null;

  const goToPage = (page: number) => {
    const next = Math.max(1, Math.min(totalPages, page));
    if (next !== currentPage) {
      onPageChange(next);
    }
  };

  // Build compact page number list
  const pages: (number | 'ellipsis')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push('ellipsis');
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push('ellipsis');
    pages.push(totalPages);
  }

  return (
    <div
      className={`mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-[#14251D] border border-[#E5E7EB] dark:border-[#1E3A2F] shadow-sm ${className}`}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage <= 1}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-[#E5E7EB] dark:border-[#1E3A2F] bg-white dark:bg-[#0B1713] text-[#047857] dark:text-emerald-300 hover:bg-[#ECFDF5] dark:hover:bg-emerald-950/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
        >
          <FaChevronLeft className="text-[10px]" />
          Previous
        </button>

        {pages.map((p, idx) =>
          p === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-2 text-xs font-bold text-slate-400">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => goToPage(p)}
              className={`min-w-[34px] h-[34px] px-2.5 rounded-xl text-xs font-bold transition-all ${
                currentPage === p
                  ? 'bg-[#047857] text-white shadow-md shadow-[#047857]/25 border border-[#047857]'
                  : 'bg-white dark:bg-[#0B1713] text-slate-700 dark:text-slate-300 border border-[#E5E7EB] dark:border-[#1E3A2F] hover:bg-[#ECFDF5] hover:text-[#047857] dark:hover:bg-emerald-950/40'
              }`}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#047857] text-white hover:bg-[#064E3B] disabled:opacity-40 disabled:cursor-not-allowed shadow-sm transition-all"
        >
          Next
          <FaChevronRight className="text-[10px]" />
        </button>
      </div>

      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 sm:ml-2">
        Page <strong className="text-[#047857] dark:text-emerald-400">{currentPage}</strong> of{' '}
        <strong>{totalPages}</strong>
        {totalItems !== undefined && itemsPerPage !== undefined && (
          <span className="text-slate-400 ml-1">({totalItems} total)</span>
        )}
      </span>
    </div>
  );
};

export default PaginationBar;
