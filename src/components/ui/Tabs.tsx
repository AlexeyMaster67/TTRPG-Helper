import React from 'react';
import clsx from 'clsx';

export interface TabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
  title?: string;
}

export type TabsVariant = 'segmented' | 'underline' | 'vertical';

export interface TabsProps<T extends string = string> {
  items: TabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  variant?: TabsVariant;
  size?: 'xs' | 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function Tabs<T extends string = string>({
  items,
  activeId,
  onChange,
  variant = 'segmented',
  size = 'md',
  fullWidth = false,
  className,
}: TabsProps<T>) {
  if (variant === 'vertical') {
    return (
      <nav role="tablist" aria-orientation="vertical" className={clsx('flex flex-col gap-1 select-none', className)}>
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-current={isActive ? 'page' : undefined}
              disabled={item.disabled}
              title={item.title}
              onClick={() => !item.disabled && onChange(item.id)}
              className={clsx(
                'w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-md text-left text-xs font-medium transition-colors outline-none cursor-pointer',
                'disabled:opacity-45 disabled:cursor-not-allowed',
                isActive
                  ? 'bg-elevated text-primary border-l-2 border-accent'
                  : 'text-muted hover:text-primary hover:bg-hover/60 border-l-2 border-transparent'
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0 truncate">
                {item.icon && (
                  <span className={clsx('flex-shrink-0', isActive ? 'text-accent' : 'text-muted')}>
                    {item.icon}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && (
                <span
                  className={clsx(
                    'px-1.5 py-0.5 rounded-sm font-mono text-[10px] leading-none',
                    isActive ? 'bg-accent-subtle text-accent' : 'bg-canvas text-muted'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    );
  }

  if (variant === 'underline') {
    return (
      <div
        role="tablist"
        className={clsx(
          'flex items-center border-b border-hairline gap-1 select-none overflow-x-auto no-scrollbar',
          fullWidth && 'w-full',
          className
        )}
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={item.disabled}
              title={item.title}
              onClick={() => !item.disabled && onChange(item.id)}
              className={clsx(
                'relative inline-flex items-center justify-center whitespace-nowrap font-sans font-medium transition-colors outline-none cursor-pointer border-b-2 -mb-px',
                'disabled:opacity-45 disabled:cursor-not-allowed',
                size === 'xs'
                  ? 'px-2.5 py-1.5 text-xs gap-1.5'
                  : size === 'sm'
                  ? 'px-3 py-2 text-xs gap-1.5'
                  : 'px-3.5 py-2.5 text-xs gap-2',
                fullWidth && 'flex-1',
                isActive
                  ? 'border-accent text-primary font-semibold'
                  : 'border-transparent text-muted hover:text-primary hover:bg-hover/40'
              )}
            >
              {item.icon && (
                <span className={clsx('flex-shrink-0', isActive ? 'text-accent' : 'text-muted')}>
                  {item.icon}
                </span>
              )}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded-sm bg-elevated font-mono text-[10px] leading-none text-muted">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  // Default: 'segmented'
  return (
    <div
      role="tablist"
      className={clsx(
        'inline-flex items-center p-0.5 rounded-md bg-canvas border border-hairline gap-0.5 select-none',
        fullWidth && 'w-full flex',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            disabled={item.disabled}
            title={item.title}
            onClick={() => !item.disabled && onChange(item.id)}
            className={clsx(
              'inline-flex items-center justify-center whitespace-nowrap font-sans font-medium transition-colors cursor-pointer rounded-sm outline-none',
              'disabled:opacity-45 disabled:cursor-not-allowed',
              size === 'xs'
                ? 'h-6 px-2 text-[11px] gap-1'
                : size === 'sm'
                ? 'h-7 px-2.5 text-xs gap-1.5'
                : 'h-8 px-3 text-xs gap-1.5',
              fullWidth && 'flex-1',
              isActive
                ? 'bg-elevated text-primary border border-hairline shadow-sm'
                : 'text-muted hover:text-primary hover:bg-hover/50 border border-transparent'
            )}
          >
            {item.icon && (
              <span className={clsx('flex-shrink-0', isActive ? 'text-accent' : 'text-muted')}>
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={clsx(
                  'px-1.5 py-0.5 rounded-sm font-mono text-[10px] leading-none font-semibold',
                  isActive ? 'bg-accent-subtle text-accent' : 'bg-surface text-muted'
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
