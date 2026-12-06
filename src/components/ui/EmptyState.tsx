import React from 'react';
import clsx from 'clsx';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  compact = false,
  className,
}) => {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center text-center select-none',
        compact ? 'py-6 px-4' : 'py-10 px-6',
        className
      )}
    >
      {icon && (
        <div
          className={clsx(
            'rounded-full bg-elevated border border-hairline flex items-center justify-center text-muted mb-3',
            compact ? 'w-9 h-9' : 'w-11 h-11'
          )}
        >
          {icon}
        </div>
      )}
      <h4 className="text-xs sm:text-sm font-medium text-primary">{title}</h4>
      {description && (
        <p className="text-xs text-muted max-w-xs mt-1 leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4 flex items-center gap-2">{action}</div>}
    </div>
  );
};
