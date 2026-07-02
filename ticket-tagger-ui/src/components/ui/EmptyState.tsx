import { Inbox, SearchX } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: 'inbox' | 'search';
  action?: React.ReactNode;
}

export function EmptyState({
  title = 'No tickets found',
  description = 'There are no tickets matching your criteria.',
  icon = 'inbox',
  action,
}: EmptyStateProps) {
  const Icon = icon === 'search' ? SearchX : Inbox;

  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-bg-hover border border-border-subtle mb-6">
        <Icon className="w-10 h-10 text-text-disabled" strokeWidth={1.5} />
      </div>
      <h3 className="text-lg font-semibold text-text-primary mb-2">{title}</h3>
      <p className="text-sm text-text-secondary max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
