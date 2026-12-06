import React, { useEffect } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { Button } from './Button';
import { useTranslation } from '../../i18n';

export interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  side?: 'left' | 'right';
  widthClassName?: string;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export const Drawer: React.FC<DrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  side = 'right',
  widthClassName = 'w-full max-w-md',
  headerActions,
  footer,
  closeOnBackdrop = true,
  className,
  bodyClassName,
  children,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={clsx(
        'fixed inset-0 z-[var(--z-drawer,50)] flex bg-[var(--bg-overlay)] backdrop-blur-sm',
        side === 'left' ? 'justify-start' : 'justify-end'
      )}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside
        className={clsx(
          'h-full flex flex-col bg-surface border-hairline shadow-modal overflow-hidden',
          side === 'left' ? 'border-r' : 'border-l',
          widthClassName,
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-hairline bg-surface shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-7 h-7 rounded-md bg-elevated border border-hairline flex items-center justify-center text-accent shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              {title && (
                <h2 className="text-sm font-heading font-semibold text-primary truncate leading-snug">
                  {title}
                </h2>
              )}
              {subtitle && <p className="text-[11px] text-muted truncate">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {headerActions}
            <Button
              variant="icon"
              size="sm"
              onClick={onClose}
              aria-label={t('ui.closeModal')}
              title={t('ui.closeModal')}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className={clsx('flex-1 overflow-y-auto min-h-0 p-4', bodyClassName)}>
          {children}
        </div>

        {footer && (
          <div className="px-4 py-3 border-t border-hairline bg-surface flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
};
