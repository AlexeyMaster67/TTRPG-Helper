import React from 'react';
import clsx from 'clsx';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
  monospace?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error = false, monospace = false, disabled, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        disabled={disabled}
        className={clsx(
          'w-full min-h-[76px] bg-elevated hover:bg-hover/70 text-primary placeholder:text-dim',
          'border rounded-md px-3 py-2 text-xs outline-none transition-colors duration-150 resize-y',
          error
            ? 'border-semantic-damage focus:border-semantic-damage'
            : 'border-hairline hover:border-border-strong focus:border-accent',
          monospace ? 'font-mono' : 'font-sans',
          disabled && 'opacity-40 cursor-not-allowed',
          className
        )}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';
