import React from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  options?: SelectOption[];
  error?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, options, error = false, disabled, children, style, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        <select
          ref={ref}
          disabled={disabled}
          style={{
            WebkitAppearance: 'none',
            MozAppearance: 'none',
            appearance: 'none',
            backgroundImage: 'none',
            ...style,
          }}
          className={clsx(
            'w-full h-8 min-h-[32px] appearance-none bg-elevated hover:bg-hover/70 text-primary',
            'border rounded-md pl-3 pr-8 text-xs font-sans outline-none transition-colors duration-150 cursor-pointer',
            error
              ? 'border-semantic-damage focus:border-semantic-damage'
              : 'border-hairline hover:border-border-strong focus:border-accent',
            disabled && 'opacity-40 cursor-not-allowed',
            className
          )}
          {...props}
        >
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled} className="bg-surface text-primary">
                  {opt.label}
                </option>
              ))
            : children}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-muted pointer-events-none absolute right-2.5" />
      </div>
    );
  }
);

Select.displayName = 'Select';
