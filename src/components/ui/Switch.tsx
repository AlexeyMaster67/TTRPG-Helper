import React from 'react';
import clsx from 'clsx';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: string;
  disabled?: boolean;
  size?: 'sm' | 'md';
  id?: string;
  className?: string;
}

export const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  size = 'md',
  id,
  className,
}) => {
  const trackSize = size === 'sm' ? 'w-8 h-4' : 'w-9 h-5';
  const thumbSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';
  const thumbTranslate = size === 'sm'
    ? checked ? 'translate-x-4' : 'translate-x-0.5'
    : checked ? 'translate-x-4' : 'translate-x-0.5';

  return (
    <label
      htmlFor={id}
      className={clsx(
        'inline-flex items-center gap-2.5 select-none',
        disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
    >
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={clsx(
          'relative inline-flex items-center flex-shrink-0 rounded-full border transition-colors duration-150 outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus-ring)]',
          trackSize,
          checked
            ? 'bg-accent border-accent'
            : 'bg-canvas border-border-strong'
        )}
      >
        <span
          className={clsx(
            'inline-block rounded-full transition-transform duration-150',
            thumbSize,
            thumbTranslate,
            checked ? 'bg-accent-text' : 'bg-muted'
          )}
        />
      </button>
      {(label || description) && (
        <span className="flex flex-col min-w-0">
          {label && <span className="text-xs font-medium text-primary leading-tight">{label}</span>}
          {description && <span className="text-[11px] text-muted leading-tight mt-0.5">{description}</span>}
        </span>
      )}
    </label>
  );
};

export interface RangeSliderProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  valueLabel?: string;
}

export const RangeSlider = React.forwardRef<HTMLInputElement, RangeSliderProps>(
  ({ className, label, valueLabel, ...props }, ref) => {
    return (
      <div className={clsx('flex flex-col gap-1.5 w-full', className)}>
        {(label || valueLabel) && (
          <div className="flex items-center justify-between text-xs">
            {label && <span className="text-secondary">{label}</span>}
            {valueLabel && <span className="font-mono tabular-nums text-muted">{valueLabel}</span>}
          </div>
        )}
        <input
          ref={ref}
          type="range"
          className="w-full h-1.5 bg-canvas border border-hairline rounded-full appearance-none cursor-pointer accent-[var(--accent)]"
          {...props}
        />
      </div>
    );
  }
);

RangeSlider.displayName = 'RangeSlider';
