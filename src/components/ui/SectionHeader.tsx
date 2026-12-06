import React from 'react';
import clsx from 'clsx';

export interface SectionHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  icon,
  action,
  className,
}) => {
  return (
    <div
      className={clsx(
        'flex items-center justify-between gap-2 pb-2 mb-3 border-b border-hairline select-none',
        className
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        {icon && <span className="text-muted flex-shrink-0">{icon}</span>}
        <div className="min-w-0">
          <h3 className="text-[11px] font-sans font-semibold uppercase tracking-wider text-muted truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] text-dim truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="flex items-center gap-1.5 shrink-0">{action}</div>}
    </div>
  );
};
