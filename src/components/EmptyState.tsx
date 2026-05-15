import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, title, subtitle, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 gap-3 text-center">
      <div className="w-20 h-20 rounded-full bg-surface-card border border-outline-subtle flex flex-col items-center justify-center mb-1">
        <Icon size={40} className="text-content-subtle" />
      </div>
      <h3 className="text-lg font-bold text-content-main">{title}</h3>
      {subtitle && (
        <p className="text-sm text-content-subtle leading-relaxed max-w-xs">{subtitle}</p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 bg-violet-600 hover:bg-violet-500 text-content-main font-bold py-3 px-8 rounded-full transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
