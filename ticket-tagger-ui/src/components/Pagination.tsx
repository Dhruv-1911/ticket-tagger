import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginatedMeta } from '@/types';

interface PaginationProps {
  meta: PaginatedMeta;
  onPageChange: (page: number) => void;
}

export default function Pagination({ meta, onPageChange }: PaginationProps) {
  const { page, totalPages, total, limit } = meta;
  const start = Math.min((page - 1) * limit + 1, total);
  const end = Math.min(page * limit, total);

  if (totalPages <= 1) return null;

  // Build page numbers with ellipsis
  const getPages = (): (number | '...')[] => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | '...')[] = [1];
    if (page > 3) pages.push('...');
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  const btnBase =
    'inline-flex items-center justify-center min-w-[36px] h-9 px-2 text-sm font-medium rounded-lg transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-indigo/40';

  return (
    <div className="flex items-center justify-between px-4 py-3">
      {/* Count info */}
      <p className="text-xs text-text-secondary hidden sm:block">
        Showing <span className="font-semibold text-text-primary">{start}–{end}</span> of{' '}
        <span className="font-semibold text-text-primary">{total}</span> results
      </p>

      {/* Pages */}
      <div className="flex items-center gap-1 mx-auto sm:mx-0">
        {/* Prev */}
        <button
          id="pagination-prev"
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className={`${btnBase} ${
            page === 1
              ? 'text-text-disabled cursor-not-allowed'
              : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
          }`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {getPages().map((p, i) =>
          p === '...' ? (
            <span key={`dots-${i}`} className="px-2 text-text-disabled text-sm select-none">…</span>
          ) : (
            <button
              key={p}
              id={`pagination-page-${p}`}
              onClick={() => onPageChange(p as number)}
              className={`${btnBase} ${
                p === page
                  ? 'bg-gradient-to-r from-accent-indigo to-accent-indigo-hover text-white shadow-md shadow-indigo-500/20'
                  : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
              }`}
            >
              {p}
            </button>
          ),
        )}

        {/* Next */}
        <button
          id="pagination-next"
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className={`${btnBase} ${
            page === totalPages
              ? 'text-text-disabled cursor-not-allowed'
              : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
          }`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
