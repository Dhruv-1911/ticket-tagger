import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ticketsApi } from '@/api/tickets';
import type { Ticket } from '@/types';
import { TicketStatus } from '@/types';
import { StatusBadge } from '@/components/badges/StatusBadge';
import ClassificationCard from '@/components/ClassificationCard';
import JiraLink from '@/components/JiraLink';
import { Spinner } from '@/components/ui/Spinner';
import { SkeletonCard } from '@/components/ui/Skeleton';
import Select from '@/components/ui/Select';
import { ArrowLeft, RefreshCw, User, Mail, Calendar, Clock, Tag, Trash2, AlertTriangle } from 'lucide-react';


const STATUS_OPTIONS = Object.values(TicketStatus);
const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

function formatDateTime(unixTs: number | null | undefined): string {
  if (!unixTs) return '—';
  return new Date(unixTs * 1000).toLocaleString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export default function TicketDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [retagging, setRetagging] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const fetchTicket = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const result = await ticketsApi.getOne(id);
      setTicket(result);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchTicket(); }, [fetchTicket]);

  const handleStatusChange = async (newStatus: TicketStatus) => {
    if (!id || !ticket || newStatus === ticket.status) return;
    setStatusUpdating(true);
    try {
      const updated = await ticketsApi.update(id, { status: newStatus });
      setTicket(updated);
      toast.success(`Status updated to ${STATUS_LABELS[newStatus]}`);
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleRetag = async () => {
    if (!id) return;
    setRetagging(true);
    try {
      const updated = await ticketsApi.retag(id);
      setTicket(updated);
      toast.success('Ticket re-classified by AI successfully!');
    } finally {
      setRetagging(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    try {
      await ticketsApi.delete(id);
      toast.success('Ticket deleted successfully!');
      setShowDeleteModal(false);
      navigate('/');
    } catch (err) {
      toast.error('Failed to delete ticket.');
    } finally {
      setDeleting(false);
    }
  };



  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <SkeletonCard /><SkeletonCard /><SkeletonCard />
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center">
        <p className="text-text-secondary text-lg">Ticket not found.</p>
        <button onClick={() => navigate('/')} className="mt-4 text-accent-indigo-hover hover:text-accent-indigo text-sm font-medium transition-colors">
          ← Back to dashboard
        </button>
      </div>
    );
  }

  const metaIconClass = 'flex-shrink-0 w-7 h-7 rounded-lg bg-bg-hover border border-border-subtle flex items-center justify-center mt-0.5';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      {/* Back */}
      <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }} className="mb-6">
        <button onClick={() => navigate('/')} id="detail-back-btn" className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors duration-150 group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform duration-150" />
          Back to Dashboard
        </button>
      </motion.div>

      {/* Header Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28 }} className="bg-bg-panel rounded-xl border border-border-subtle shadow-lg p-6 mb-5">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-accent-indigo/10 border border-accent-indigo/20 flex-shrink-0">
              <Tag className="w-5 h-5 text-accent-indigo-hover" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-text-primary leading-tight truncate tracking-tight">{ticket.title}</h1>
              <p className="text-xs text-text-disabled mt-0.5 font-mono">{ticket.id}</p>
            </div>
          </div>

          {/* Status + Retag */}
          <div className="flex items-center gap-3 flex-shrink-0">
            <div className="relative">
              <Select
                id="detail-status-select"
                value={ticket.status}
                onChange={(val) => handleStatusChange(val as TicketStatus)}
                options={STATUS_OPTIONS.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
                disabled={statusUpdating}
                className="min-w-[145px]"
              />
              {statusUpdating && (
                <div className="absolute inset-0 flex items-center justify-center z-10 bg-bg-panel/50 rounded-xl pointer-events-none">
                  <Spinner size="sm" className="text-accent-indigo-hover" />
                </div>
              )}
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={handleRetag}
              disabled={retagging}
              id="detail-retag-btn"
              className="flex items-center gap-2 px-4 py-2 border disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold rounded-lg transition-all duration-150 shadow-sm cursor-pointer"
              style={{
                background: 'rgba(196,240,66,0.08)',
                borderColor: 'rgba(196,240,66,0.25)',
                color: '#C4F042',
              }}
            >
              {retagging ? <Spinner size="sm" className="text-accent-lime" /> : <RefreshCw className="w-3.5 h-3.5" />}
              {retagging ? 'Re-tagging…' : 'Retag'}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowDeleteModal(true)}
              id="detail-delete-btn"
              className="flex items-center gap-2 px-4 py-2 border text-sm font-semibold rounded-lg transition-all duration-150 shadow-sm cursor-pointer"
              style={{
                background: 'rgba(239,68,68,0.08)',
                borderColor: 'rgba(239,68,68,0.25)',
                color: '#EF4444',
              }}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </motion.button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={ticket.status} />
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Description */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.05 }} className="bg-bg-panel rounded-xl border border-border-subtle shadow-md p-6">
            <h2 className="text-sm font-semibold text-text-primary mb-3 flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-accent-indigo inline-block" />
              Description
            </h2>
            <p className="text-sm text-text-primary/90 leading-relaxed whitespace-pre-wrap">{ticket.description}</p>
          </motion.div>

          {/* Jira */}
          {ticket.jira && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.1 }}>
              <JiraLink jira={ticket.jira} />
            </motion.div>
          )}

          {/* AI Classification */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.12 }}>
            {ticket.classification ? (
              <ClassificationCard classification={ticket.classification} />
            ) : (
              <div className="bg-bg-panel border border-border-subtle rounded-xl p-6 text-center shadow-md">
                <p className="text-sm text-text-secondary">
                  No AI classification available yet. Try clicking <strong className="text-text-primary">Retag</strong>.
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Right column */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, delay: 0.08 }} className="space-y-5">
          {/* Customer Info */}
          <div className="bg-bg-panel rounded-xl border border-border-subtle shadow-md p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-teal-400 inline-block" />
              Customer
            </h2>
            <div className="space-y-3">
              {ticket.customerName && (
                <div className="flex items-start gap-3">
                  <div className={metaIconClass}><User className="w-3.5 h-3.5 text-text-secondary" /></div>
                  <div>
                    <p className="text-xs text-text-disabled">Name</p>
                    <p className="text-sm font-medium text-text-primary">{ticket.customerName}</p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <div className={metaIconClass}><Mail className="w-3.5 h-3.5 text-text-secondary" /></div>
                <div>
                  <p className="text-xs text-text-disabled">Email</p>
                  <a href={`mailto:${ticket.customerEmail}`} className="text-sm font-medium text-accent-indigo-hover hover:text-accent-indigo transition-colors">
                    {ticket.customerEmail}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Ticket Metadata */}
          <div className="bg-bg-panel rounded-xl border border-border-subtle shadow-md p-5">
            <h2 className="text-sm font-semibold text-text-primary mb-4 flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-purple-400 inline-block" />
              Details
            </h2>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className={metaIconClass}><Calendar className="w-3.5 h-3.5 text-text-secondary" /></div>
                <div>
                  <p className="text-xs text-text-disabled">Created</p>
                  <p className="text-sm font-medium text-text-primary">{formatDateTime(ticket.createdAt)}</p>
                </div>
              </div>
              {ticket.updatedAt && (
                <div className="flex items-start gap-3">
                  <div className={metaIconClass}><Clock className="w-3.5 h-3.5 text-text-secondary" /></div>
                  <div>
                    <p className="text-xs text-text-disabled">Last Updated</p>
                    <p className="text-sm font-medium text-text-primary">{formatDateTime(ticket.updatedAt)}</p>
                  </div>
                </div>
              )}
              {ticket.createdBy && (
                <div className="flex items-start gap-3">
                  <div className={metaIconClass}><User className="w-3.5 h-3.5 text-text-secondary" /></div>
                  <div>
                    <p className="text-xs text-text-disabled">Created by</p>
                    <p className="text-sm font-medium text-text-primary font-mono">{ticket.createdBy}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !deleting && setShowDeleteModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative bg-[#13131A] border border-[#2A2A38] rounded-xl max-w-md w-full shadow-2xl p-6 overflow-hidden z-10"
            >
              {/* Top Accent Gradient Border */}
              <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-red-500 to-orange-500" />

              <div className="flex gap-4">
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex-shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-[#F5F5F7]">Delete Ticket?</h3>
                  <p className="text-sm text-[#A1A1AA] mt-2 leading-relaxed">
                    Are you sure you want to delete this ticket? This action is permanent.
                    {ticket.jira?.issueKey && (
                      <span className="block mt-2 text-red-400/95 font-semibold">
                        ⚠️ This will also permanently delete the linked Jira issue ({ticket.jira.issueKey}).
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 mt-6">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 text-sm font-semibold text-[#A1A1AA] hover:text-[#F5F5F7] bg-[#1C1C26]/50 hover:bg-[#1C1C26] border border-[#2A2A38] rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-500 disabled:bg-red-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed shadow-sm shadow-red-900/20"
                >
                  {deleting ? <Spinner size="sm" className="text-white" /> : <Trash2 className="w-3.5 h-3.5" />}
                  {deleting ? 'Deleting…' : 'Delete Ticket'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
