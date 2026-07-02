import { AiCategory } from '@/types';
import {
  CreditCard,
  Bug,
  Lightbulb,
  RefreshCw,
  Wrench,
  UserCog,
  MessageSquare,
} from 'lucide-react';

interface CategoryBadgeProps {
  category: AiCategory;
  showIcon?: boolean;
  size?: 'sm' | 'md';
}

const config: Record<
  AiCategory,
  { label: string; color: string; bg: string; border: string; Icon: React.ElementType }
> = {
  [AiCategory.BILLING]: {
    label: 'Billing',
    color: '#C084FC',
    bg: 'rgba(192,132,252,0.08)',
    border: 'rgba(192,132,252,0.25)',
    Icon: CreditCard,
  },
  [AiCategory.BUG_REPORT]: {
    label: 'Bug Report',
    color: '#F87171',
    bg: 'rgba(248,113,113,0.08)',
    border: 'rgba(248,113,113,0.25)',
    Icon: Bug,
  },
  [AiCategory.FEATURE_REQUEST]: {
    label: 'Feature Request',
    color: '#818CF8',
    bg: 'rgba(129,140,248,0.08)',
    border: 'rgba(129,140,248,0.25)',
    Icon: Lightbulb,
  },
  [AiCategory.REFUND_REQUEST]: {
    label: 'Refund Request',
    color: '#F472B6',
    bg: 'rgba(244,114,182,0.08)',
    border: 'rgba(244,114,182,0.25)',
    Icon: RefreshCw,
  },
  [AiCategory.TECHNICAL_ISSUE]: {
    label: 'Technical Issue',
    color: '#22D3EE',
    bg: 'rgba(34,211,238,0.08)',
    border: 'rgba(34,211,238,0.25)',
    Icon: Wrench,
  },
  [AiCategory.ACCOUNT_ISSUE]: {
    label: 'Account Issue',
    color: '#2DD4BF',
    bg: 'rgba(45,212,191,0.08)',
    border: 'rgba(45,212,191,0.25)',
    Icon: UserCog,
  },
  [AiCategory.GENERAL]: {
    label: 'General',
    color: '#A1A1AA',
    bg: 'rgba(161,161,170,0.08)',
    border: 'rgba(161,161,170,0.22)',
    Icon: MessageSquare,
  },
};

export function CategoryBadge({ category, showIcon = true, size = 'md' }: CategoryBadgeProps) {
  const c = config[category];
  if (!c) return null;

  const sizeClasses = size === 'sm'
    ? 'text-xs px-2 py-0.5 gap-1'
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
      {showIcon && <c.Icon className="w-3 h-3 flex-shrink-0" />}
      {c.label}
    </span>
  );
}
