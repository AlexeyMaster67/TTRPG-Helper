import React from 'react';
import clsx from 'clsx';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'outline'
  | 'danger'
  | 'success'
  | 'info'
  | 'save'
  | 'icon';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  active?: boolean;
  /** @deprecated No-op kept temporarily for transitional callers */
  glow?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      icon,
      active = false,
      glow: _glow,
      children,
      disabled,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center font-sans font-medium transition-colors duration-150 select-none outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)] disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.99] cursor-pointer';

    const sizeStyles: Record<ButtonSize, string> = {
      xs: 'h-7 min-h-[28px] px-2.5 text-xs gap-1.5 rounded-sm',
      sm: 'h-8 min-h-[32px] px-3 text-xs gap-1.5 rounded-md',
      md: 'h-9 min-h-[36px] px-3.5 text-xs gap-2 rounded-md',
      lg: 'h-10 min-h-[40px] px-4 text-sm gap-2 rounded-md',
    };

    const iconSizeStyles: Record<ButtonSize, string> = {
      xs: 'w-7 h-7 min-h-[28px] min-w-[28px] p-0 text-xs rounded-sm',
      sm: 'w-8 h-8 min-h-[32px] min-w-[32px] p-0 text-xs rounded-md',
      md: 'w-9 h-9 min-h-[36px] min-w-[36px] p-0 text-xs rounded-md',
      lg: 'w-10 h-10 min-h-[40px] min-w-[40px] p-0 text-sm rounded-md',
    };

    const variantStyles: Record<ButtonVariant, string> = {
      primary:
        'bg-accent hover:bg-accent-hover active:bg-accent-active text-accent-text font-semibold border border-transparent',
      secondary: clsx(
        'bg-elevated hover:bg-hover text-primary border border-hairline hover:border-border-strong',
        active && 'bg-active border-border-accent text-accent'
      ),
      ghost: clsx(
        'bg-transparent hover:bg-hover text-secondary hover:text-primary border border-transparent',
        active && 'bg-elevated text-primary border-hairline'
      ),
      outline: clsx(
        'bg-transparent hover:bg-hover text-primary border border-hairline hover:border-border-strong',
        active && 'bg-accent-subtle border-border-accent text-accent'
      ),
      danger:
        'bg-semantic-damage/10 hover:bg-semantic-damage/20 text-semantic-damage border border-semantic-damage/30 hover:border-semantic-damage/50',
      success:
        'bg-semantic-heal/10 hover:bg-semantic-heal/20 text-semantic-heal border border-semantic-heal/30 hover:border-semantic-heal/50',
      info:
        'bg-semantic-save/10 hover:bg-semantic-save/20 text-semantic-save border border-semantic-save/30 hover:border-semantic-save/50',
      save:
        'bg-semantic-save/10 hover:bg-semantic-save/20 text-semantic-save border border-semantic-save/30 hover:border-semantic-save/50',
      icon: clsx(
        'bg-transparent hover:bg-hover text-muted hover:text-primary border border-transparent hover:border-hairline',
        active && 'bg-elevated text-accent border-border-accent'
      ),
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled}
        className={clsx(
          baseStyles,
          variant === 'icon' ? iconSizeStyles[size] : sizeStyles[size],
          variantStyles[variant],
          className
        )}
        {...props}
      >
        {icon && <span className="flex-shrink-0 inline-flex items-center">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
