import { AiCategory, AiPriority, TicketStatus, type TicketQueryParams } from '@/types';
import { Search, X, SlidersHorizontal } from 'lucide-react';
import { useRef, useEffect, useState } from 'react';
import Select, { type SelectOption } from '@/components/ui/Select';

interface FilterBarProps {
  filters: TicketQueryParams;
  onChange: (updated: Partial<TicketQueryParams>) => void;
  onReset: () => void;
  totalCount?: number;
}

const STATUSES = Object.values(TicketStatus);
const CATEGORIES = Object.values(AiCategory);
const PRIORITIES = Object.values(AiPriority);

const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const CATEGORY_LABELS: Record<AiCategory, string> = {
  BILLING: 'Billing',
  BUG_REPORT: 'Bug Report',
  FEATURE_REQUEST: 'Feature Request',
  REFUND_REQUEST: 'Refund Request',
  TECHNICAL_ISSUE: 'Technical Issue',
  ACCOUNT_ISSUE: 'Account Issue',
  GENERAL: 'General',
};

const PRIORITY_LABELS: Record<AiPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export default function FilterBar({ filters, onChange, onReset, totalCount }: FilterBarProps) {
  const [localSearch, setLocalSearch] = useState(filters.search ?? '');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync external search reset
  useEffect(() => {
    if (!filters.search) setLocalSearch('');
  }, [filters.search]);

  const handleSearch = (value: string) => {
    setLocalSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onChange({ search: value || undefined, page: 1 });
    }, 300);
  };

  const hasFilters =
    filters.status || filters.category || filters.priority || filters.search;

  // Build select options
  const statusOptions: SelectOption[] = [
    { value: '', label: 'All Statuses' },
    ...STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
  ];

  const priorityOptions: SelectOption[] = [
    { value: '', label: 'All Priorities' },
    ...PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] })),
  ];

  const categoryOptions: SelectOption[] = [
    { value: '', label: 'All Categories' },
    ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
  ];

  return (
    <div className="bg-bg-panel border border-border-subtle rounded-xl shadow-md p-4">
      <div className="flex flex-wrap items-center gap-3">
        {/* Icon */}
        <div className="flex items-center gap-2 text-text-secondary">
          <SlidersHorizontal className="w-4 h-4" />
          <span className="text-sm font-medium hidden sm:block">Filters</span>
        </div>

        <div className="w-px h-5 bg-border-subtle hidden sm:block" />

        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-disabled pointer-events-none" />
          <input
            id="filter-search"
            type="text"
            placeholder="Search tickets…"
            value={localSearch}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-bg-input text-text-primary border border-border-subtle rounded-lg focus:outline-none focus:ring-2 focus:ring-accent-indigo/20 focus:border-accent-indigo hover:border-border-hover transition-all duration-150 placeholder:text-text-disabled"
          />
          {localSearch && (
            <button
              onClick={() => handleSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-secondary transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status filter */}
        <Select
          id="filter-status-select"
          value={filters.status ?? ''}
          onChange={(val) => onChange({ status: (val as TicketStatus) || undefined, page: 1 })}
          options={statusOptions}
          placeholder="All Statuses"
          className="min-w-[140px]"
        />

        {/* Priority filter */}
        <Select
          id="filter-priority-select"
          value={filters.priority ?? ''}
          onChange={(val) => onChange({ priority: (val as AiPriority) || undefined, page: 1 })}
          options={priorityOptions}
          placeholder="All Priorities"
          className="min-w-[140px]"
        />

        {/* Category filter */}
        <Select
          id="filter-category-select"
          value={filters.category ?? ''}
          onChange={(val) => onChange({ category: (val as AiCategory) || undefined, page: 1 })}
          options={categoryOptions}
          placeholder="All Categories"
          className="min-w-[160px]"
        />

        {/* Clear filters */}
        {hasFilters && (
          <button
            id="filter-clear-btn"
            onClick={onReset}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-bg-hover rounded-lg transition-all duration-150 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Clear
          </button>
        )}

        {/* Count */}
        {totalCount !== undefined && (
          <span className="ml-auto text-xs text-text-disabled font-medium whitespace-nowrap">
            {totalCount.toLocaleString()} ticket{totalCount !== 1 ? 's' : ''}
          </span>
        )}
      </div>
    </div>
  );
}
