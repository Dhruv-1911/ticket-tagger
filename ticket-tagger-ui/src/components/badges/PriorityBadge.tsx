import { AiPriority } from '@/types';
import { AlertCircle, AlertTriangle, Minus, ChevronUp } from 'lucide-react';

interface PriorityBadgeProps {
  priority: AiPriority;
  showIcon?: boolean;
  size?: 'sm' | 'md';
}

const config: Record<
  AiPriority,
  { label: string; color: string; bg: string; border: string; glow?: boolean; Icon: React.ElementType }
> = {
  [AiPriority.CRITICAL]: {
    label: 'Critical',
    color: '#FF4D4D',
    bg: 'rgba(255,77,77,0.08)',
    border: 'rgba(255,77,77,0.25)',
    glow: true,
    Icon: AlertCircle,
  },
  [AiPriority.HIGH]: {
    label: 'High',
    color: '#FF9F43',
    bg: 'rgba(255,159,67,0.08)',
    border: 'rgba(255,159,67,0.25)',
    Icon: AlertTriangle,
  },
  [AiPriority.MEDIUM]: {
    label: 'Medium',
    color: '#FFD43B',
    bg: 'rgba(255,212,59,0.08)',
    border: 'rgba(255,212,59,0.22)',
    Icon: ChevronUp,
  },
  [AiPriority.LOW]: {
    label: 'Low',
    color: '#71717A',
    bg: 'rgba(113,113,122,0.08)',
    border: 'rgba(113,113,122,0.22)',
    Icon: Minus,
  },
};

export function PriorityBadge({ priority, showIcon = true, size = 'md' }: PriorityBadgeProps) {
  const c = config[priority];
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
      {showIcon ? (
        <c.Icon className="w-3 h-3 flex-shrink-0" />
      ) : (
        <span
          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${c.glow ? 'dot-critical-glow' : ''}`}
          style={{ backgroundColor: c.color }}
        />
      )}
      {c.label}
    </span>
  );
}
