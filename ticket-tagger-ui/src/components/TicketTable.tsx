import { motion, AnimatePresence, type Variants } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import type { Ticket } from '@/types';
import { StatusBadge } from '@/components/badges/StatusBadge';
import { PriorityBadge } from '@/components/badges/PriorityBadge';
import { CategoryBadge } from '@/components/badges/CategoryBadge';
import { ChevronRight, Mail, User, ExternalLink } from 'lucide-react';

interface TicketTableProps {
  tickets: Ticket[];
}

function formatDate(unixTs: number): string {
  return new Date(unixTs * 1000).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const rowVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.22, ease: 'easeOut' as const },
  }),
  exit: { opacity: 0, y: -4, transition: { duration: 0.15 } },
};

export default function TicketTable({ tickets }: TicketTableProps) {
  const navigate = useNavigate();

  return (
    <div className="overflow-x-auto">
      {/* Table Header */}
      <div className="grid grid-cols-[minmax(0,1fr)_140px_120px_130px_110px_32px] gap-3 px-5 py-3 border-b border-border-subtle bg-bg-hover/60">
        {['Ticket', 'Status', 'Priority', 'Category', 'Created', ''].map((h) => (
          <span key={h} className="text-xs font-semibold text-text-disabled uppercase tracking-wider">
            {h}
          </span>
        ))}
      </div>

      {/* Table Rows */}
      <AnimatePresence mode="popLayout">
        {tickets.map((ticket, i) => (
          <motion.div
            key={ticket.id}
            custom={i}
            variants={rowVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            layout
            whileHover={{
              y: -2,
              backgroundColor: '#1C1C26',
              borderColor: '#3A3A4A',
              zIndex: 10,
              boxShadow: '0 6px 12px -2px rgb(0 0 0 / 0.5), 0 3px 6px -3px rgb(0 0 0 / 0.4)',
            }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            onClick={() => navigate(`/tickets/${ticket.id}`)}
            className="grid grid-cols-[minmax(0,1fr)_140px_120px_130px_110px_32px] gap-3 items-center px-5 py-4 border-b border-border-subtle cursor-pointer group relative"
            role="row"
            aria-label={`Ticket: ${ticket.title}`}
          >
            {/* Title + customer */}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-text-primary truncate tracking-tight group-hover:text-accent-indigo-hover transition-colors duration-150">
                  {ticket.title}
                </p>
                {ticket.jira && (
                  <span className="flex-shrink-0 inline-flex items-center gap-1 text-xs text-accent-indigo font-medium">
                    <ExternalLink className="w-3 h-3" />
                    {ticket.jira.issueKey}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 mt-0.5">
                {ticket.customerName && (
                  <span className="flex items-center gap-1 text-xs text-text-secondary">
                    <User className="w-3 h-3" />
                    {ticket.customerName}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs text-text-disabled">
                  <Mail className="w-3 h-3" />
                  {ticket.customerEmail}
                </span>
              </div>
            </div>

            {/* Status */}
            <div>
              <StatusBadge status={ticket.status} />
            </div>

            {/* Priority */}
            <div>
              {ticket.classification ? (
                <PriorityBadge priority={ticket.classification.priority} />
              ) : (
                <span className="text-xs text-text-disabled italic">Unclassified</span>
              )}
            </div>

            {/* Category */}
            <div>
              {ticket.classification ? (
                <CategoryBadge category={ticket.classification.category} showIcon={false} />
              ) : (
                <span className="text-xs text-text-disabled italic">—</span>
              )}
            </div>

            {/* Created */}
            <div>
              <span className="text-xs text-text-secondary">{formatDate(ticket.createdAt)}</span>
            </div>

            {/* Arrow */}
            <div className="flex justify-end">
              <ChevronRight className="w-4 h-4 text-text-disabled group-hover:text-accent-indigo-hover group-hover:translate-x-0.5 transition-all duration-150" />
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
