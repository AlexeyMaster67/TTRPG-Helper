import React, { useState } from 'react';
import clsx from 'clsx';

export interface TooltipProps {
  content: React.ReactNode;
  placement?: 'top' | 'bottom';
  className?: string;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  placement = 'top',
  className,
  children,
}) => {
  const [visible, setVisible] = useState(false);

  if (!content) return <>{children}</>;

  return (
    <div
      className={clsx('relative inline-flex', className)}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && (
        <div
          role="tooltip"
          className={clsx(
            'pointer-events-none absolute left-1/2 -translate-x-1/2 z-[var(--z-popover,40)] whitespace-nowrap',
            'px-2 py-1 rounded-sm bg-elevated border border-border-strong text-[11px] font-sans text-primary shadow-panel',
            placement === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          )}
        >
          {content}
        </div>
      )}
    </div>
  );
};
