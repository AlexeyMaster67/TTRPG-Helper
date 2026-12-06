import React from 'react';
import clsx from 'clsx';

export type ChipVariant =
  | 'default'
  | 'accent'
  | 'gold'
  | 'damage'
  | 'heal'
  | 'save'
  | 'magic'
  | 'neutral';

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: ChipVariant;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  active?: boolean;
}

export const Chip = React.forwardRef<HTMLSpanElement, ChipProps>(
  ({ className, variant = 'default', size = 'sm', icon, active = false, children, ...props }, ref) => {
    const sizeStyles = {
      sm: 'px-2.5 py-0.5 text-xs gap-1.5 min-h-[26px]',
      md: 'px-3 py-1 text-xs gap-2 min-h-[30px]',
    };

    const variantStyles: Record<ChipVariant, string> = {
      default: 'bg-elevated text-secondary border border-hairline hover:border-border-strong',
      accent: 'bg-accent-subtle text-accent border border-border-accent font-medium',
      gold: 'bg-accent-subtle text-accent border border-border-accent font-medium',
      damage: 'bg-semantic-damage/10 text-semantic-damage border border-semantic-damage/30 font-medium',
      heal: 'bg-semantic-heal/10 text-semantic-heal border border-semantic-heal/30 font-medium',
      save: 'bg-semantic-save/10 text-semantic-save border border-semantic-save/30 font-medium',
      magic: 'bg-semantic-magic/10 text-semantic-magic border border-semantic-magic/30 font-medium',
      neutral: 'bg-canvas text-muted border border-hairline',
    };

    return (
      <span
        ref={ref}
        className={clsx(
          'inline-flex items-center justify-center rounded-pill font-sans select-none transition-colors leading-none',
          sizeStyles[size],
          variantStyles[variant],
          active && 'bg-accent-subtle border-accent text-accent',
          className
        )}
        {...props}
      >
        {icon && <span className="flex-shrink-0 inline-flex">{icon}</span>}
        {children}
      </span>
    );
  }
);

Chip.displayName = 'Chip';
