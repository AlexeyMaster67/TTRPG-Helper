import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

export interface PopoverProps {
  trigger: React.ReactNode;
  children: React.ReactNode | ((close: () => void) => React.ReactNode);
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: 'left' | 'right' | 'center';
  placement?: 'bottom' | 'top';
  className?: string;
  panelClassName?: string;
}

export const Popover: React.FC<PopoverProps> = ({
  trigger,
  children,
  open,
  onOpenChange,
  align = 'left',
  placement = 'bottom',
  className,
  panelClassName,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;

  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isOpen]);

  const alignClasses = {
    left: 'left-0',
    right: 'right-0',
    center: 'left-1/2 -translate-x-1/2',
  };

  const placementClasses = {
    bottom: 'top-full mt-1.5',
    top: 'bottom-full mb-1.5',
  };

  return (
    <div ref={containerRef} className={clsx('relative inline-block', className)}>
      <div onClick={() => setOpen(!isOpen)} className="inline-flex">
        {trigger}
      </div>

      {isOpen && (
        <div
          className={clsx(
            'absolute z-[var(--z-popover,40)] bg-elevated border border-border-strong rounded-md shadow-panel p-2',
            alignClasses[align],
            placementClasses[placement],
            panelClassName
          )}
        >
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </div>
  );
};
