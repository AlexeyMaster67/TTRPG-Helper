import React from 'react';
import clsx from 'clsx';

export type CardVariant =
  | 'surface'
  | 'elevated'
  | 'interactive'
  | 'subtle'
  | 'glass'
  | 'island';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  active?: boolean;
  /** @deprecated Mapped silently to active hairline ring */
  glow?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'surface', active = false, glow = false, children, ...props }, ref) => {
    const variantStyles: Record<CardVariant, string> = {
      surface: 'bg-surface border border-hairline rounded-md',
      elevated: 'bg-elevated border border-border-strong rounded-md shadow-panel',
      interactive:
        'bg-elevated hover:bg-hover border border-hairline hover:border-border-strong rounded-md transition-colors duration-150 cursor-pointer',
      subtle: 'bg-canvas border border-hairline rounded-md',
      // Transitional aliases -> mapped cleanly to flat Dark Minimal tokens
      glass: 'bg-surface border border-hairline rounded-md',
      island: 'bg-surface border border-hairline rounded-lg shadow-panel',
    };

    const isHighlighted = active || glow;

    return (
      <div
        ref={ref}
        className={clsx(
          variantStyles[variant],
          isHighlighted && 'border-border-accent bg-active/50',
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
