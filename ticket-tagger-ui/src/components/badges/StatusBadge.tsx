import { TicketStatus } from '@/types';

interface StatusBadgeProps {
  status: TicketStatus;
  size?: 'sm' | 'md';
}

// Inline styles for transparent bg, colored border, colored text & dot
const config: Record<
  TicketStatus,
  { label: string; color: string; bg: string; border: string }
> = {
  [TicketStatus.OPEN]: {
    label: 'Open',
    color: '#6366F1',
    bg: 'rgba(99,102,241,0.08)',
    border: 'rgba(99,102,241,0.25)',
  },
  [TicketStatus.IN_PROGRESS]: {
    label: 'In Progress',
    color: '#FF9F43',
    bg: 'rgba(255,159,67,0.08)',
    border: 'rgba(255,159,67,0.25)',
  },
  [TicketStatus.RESOLVED]: {
    label: 'Resolved',
    color: '#4ADE80',
    bg: 'rgba(74,222,128,0.08)',
    border: 'rgba(74,222,128,0.25)',
  },
  [TicketStatus.CLOSED]: {
    label: 'Closed',
    color: '#71717A',
    bg: 'rgba(113,113,122,0.08)',
    border: 'rgba(113,113,122,0.22)',
  },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const c = config[status];
  if (!c) return null;

  const sizeClasses = size === 'sm'
    ? 'text-xs px-2 py-0.5 gap-1.5'
    : 'text-xs px-2.5 py-1 gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ${sizeClasses}`}
      style={{
        color: c.color,
        backgroundColor: c.bg,
        border: `1px solid ${c.border}`,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: c.color }}
      />
      {c.label}
    </span>
  );
}
