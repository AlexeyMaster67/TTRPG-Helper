import React from 'react';
import clsx from 'clsx';

export type BadgeVariant =
  | 'neutral'
  | 'accent'
  | 'damage'
  | 'heal'
  | 'info'
  | 'warning'
  | 'magic'
  // Transitional compat names
  | 'default'
  | 'gold'
  | 'crimson'
  | 'emerald'
  | 'sapphire'
  | 'violet'
  | 'amber'
  | 'ddb'
  | 'parchment'
  | 'slate';

export interface BadgeProps {
  children?: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  value?: string | number;
  icon?: React.ReactNode;
  className?: string;
  title?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  neutral: 'bg-elevated border-hairline text-secondary',
  accent: 'bg-accent-subtle border-border-accent text-accent',
  damage: 'bg-semantic-damage/10 border-semantic-damage/30 text-semantic-damage',
  heal: 'bg-semantic-heal/10 border-semantic-heal/30 text-semantic-heal',
  info: 'bg-semantic-save/10 border-semantic-save/30 text-semantic-save',
  warning: 'bg-semantic-warning/10 border-semantic-warning/30 text-semantic-warning',
  magic: 'bg-semantic-magic/10 border-semantic-magic/30 text-semantic-magic',

  // Clean mappings for legacy names
  default: 'bg-elevated border-hairline text-secondary',
  gold: 'bg-accent-subtle border-border-accent text-accent',
  crimson: 'bg-semantic-damage/10 border-semantic-damage/30 text-semantic-damage',
  emerald: 'bg-semantic-heal/10 border-semantic-heal/30 text-semantic-heal',
  sapphire: 'bg-semantic-save/10 border-semantic-save/30 text-semantic-save',
  violet: 'bg-semantic-magic/10 border-semantic-magic/30 text-semantic-magic',
  amber: 'bg-semantic-warning/10 border-semantic-warning/30 text-semantic-warning',
  ddb: 'bg-semantic-damage/10 border-semantic-damage/30 text-semantic-damage',
  parchment: 'bg-elevated border-border-accent text-primary',
  slate: 'bg-surface border-hairline text-muted',
};

export function Badge({
  children,
  variant = 'neutral',
  size = 'sm',
  value,
  icon,
  className,
  title,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={clsx(
        'inline-flex items-center gap-1 border font-medium rounded-sm select-none transition-colors',
        size === 'sm' ? 'px-1.5 py-0.5 text-[11px] leading-none' : 'px-2 py-1 text-xs leading-none',
        variantStyles[variant],
        className
      )}
    >
      {icon && <span className="flex-shrink-0 inline-flex">{icon}</span>}
      {children && <span>{children}</span>}
      {value !== undefined && (
        <span className="font-mono tabular-nums font-semibold tracking-tight">
          {value}
        </span>
      )}
    </span>
  );
}
