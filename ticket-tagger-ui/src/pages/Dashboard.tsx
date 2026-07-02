import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { ticketsApi } from '@/api/tickets';
import type { PaginatedResponse, Ticket, TicketQueryParams } from '@/types';
import FilterBar from '@/components/FilterBar';
import TicketTable from '@/components/TicketTable';
import Pagination from '@/components/Pagination';
import { SkeletonTableBody } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';

const DEFAULT_FILTERS: TicketQueryParams = {
  page: 1,
  limit: 10,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<TicketQueryParams>(DEFAULT_FILTERS);
  const [data, setData] = useState<PaginatedResponse<Ticket> | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTickets = useCallback(async (params: TicketQueryParams) => {
    setLoading(true);
    try {
      const result = await ticketsApi.getAll(params);
      setData(result);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets(filters);
  }, [filters, fetchTickets]);

  const handleFilterChange = (updated: Partial<TicketQueryParams>) => {
    setFilters((prev) => ({ ...prev, ...updated }));
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const hasFilters = filters.status || filters.category || filters.priority || filters.search;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* ── Page Header ────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mb-7"
      >
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-text-primary tracking-tight">Ticket Dashboard</h1>
            <p className="text-sm text-text-secondary mt-1">
              Manage and monitor AI-classified customer support tickets
            </p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => navigate('/tickets/new')}
            id="dashboard-new-ticket-btn"
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-accent-indigo to-accent-indigo-hover hover:from-accent-indigo-hover hover:to-accent-indigo text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 transition-all duration-200 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
            New Ticket
          </motion.button>
        </div>
      </motion.div>

      {/* ── Filters ────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.05 }}
        className="mb-5"
      >
        <FilterBar
          filters={filters}
          onChange={handleFilterChange}
          onReset={handleReset}
          totalCount={data?.meta.total}
        />
      </motion.div>

      {/* ── Table Card ─────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.1 }}
        className="bg-bg-panel rounded-xl border border-border-subtle shadow-xl overflow-hidden"
      >
        {loading ? (
          <SkeletonTableBody rows={10} />
        ) : !data || data.items.length === 0 ? (
          <EmptyState
            icon={hasFilters ? 'search' : 'inbox'}
            title={hasFilters ? 'No tickets match your filters' : 'No tickets yet'}
            description={
              hasFilters
                ? 'Try adjusting your search or filter criteria.'
                : 'Create your first ticket to get started with AI-powered classification.'
            }
            action={
              !hasFilters ? (
                <button
                  onClick={() => navigate('/tickets/new')}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-accent-indigo to-accent-indigo-hover hover:from-accent-indigo-hover hover:to-accent-indigo text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-500/20 transition-all duration-200"
                >
                  <Plus className="w-4 h-4" />
                  Create First Ticket
                </button>
              ) : undefined
            }
          />
        ) : (
          <>
            <TicketTable tickets={data.items} />
            <Pagination
              meta={data.meta}
              onPageChange={(page) => handleFilterChange({ page })}
            />
          </>
        )}
      </motion.div>
    </div>
  );
}
