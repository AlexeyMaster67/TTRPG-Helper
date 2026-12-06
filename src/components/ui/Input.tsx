import React from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { useTranslation } from '../../i18n';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  onClear?: () => void;
  numeric?: boolean;
  error?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, icon, onClear, numeric = false, error = false, value, disabled, ...props }, ref) => {
    const { t } = useTranslation();

    return (
      <div className="relative flex items-center w-full">
        {icon && (
          <div className="absolute left-3 flex items-center pointer-events-none text-muted">
            {icon}
          </div>
        )}
        <input
          ref={ref}
          value={value}
          disabled={disabled}
          className={clsx(
            'w-full h-8 min-h-[32px] bg-elevated hover:bg-hover/70 text-primary placeholder:text-dim',
            'border rounded-md text-xs outline-none transition-colors duration-150',
            error
              ? 'border-semantic-damage focus:border-semantic-damage'
              : 'border-hairline hover:border-border-strong focus:border-accent',
            numeric ? 'font-mono tabular-nums' : 'font-sans',
            icon ? 'pl-9' : 'px-3',
            onClear && value ? 'pr-8' : 'pr-3',
            disabled && 'opacity-40 cursor-not-allowed',
            className
          )}
          {...props}
        />
        {onClear && value && !disabled && (
          <button
            type="button"
            onClick={onClear}
            className="absolute right-2 p-1 rounded-sm text-muted hover:text-primary hover:bg-hover transition-colors cursor-pointer"
            title={t('common.clear')}
            aria-label={t('common.clear')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
