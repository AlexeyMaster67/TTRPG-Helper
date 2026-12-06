import React, { useEffect } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';
import { Button } from './Button';
import { useTranslation } from '../../i18n';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  hideHeader?: boolean;
  hideCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
  className?: string;
  bodyClassName?: string;
  zIndexClassName?: string;
  children: React.ReactNode;
}

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
  '2xl': 'max-w-6xl',
  full: 'max-w-[95vw] h-[90vh]',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  headerActions,
  footer,
  size = 'md',
  hideHeader = false,
  hideCloseButton = false,
  closeOnBackdrop = true,
  closeOnEsc = true,
  className,
  bodyClassName,
  zIndexClassName = 'z-[var(--z-modal,60)]',
  children,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen || !closeOnEsc || typeof window === 'undefined') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeOnEsc, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={clsx(
        'fixed inset-0 flex items-center justify-center p-4 bg-[var(--bg-overlay)] backdrop-blur-sm',
        zIndexClassName
      )}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={clsx(
          'w-full flex flex-col max-h-[90vh] bg-surface border border-hairline rounded-lg shadow-modal overflow-hidden',
          SIZE_CLASSES[size],
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {!hideHeader && (
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-hairline bg-surface shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <div className="w-8 h-8 rounded-md bg-elevated border border-hairline flex items-center justify-center text-accent shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {title && (
                  <h2 className="text-sm font-heading font-semibold text-primary truncate leading-snug">
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-[11px] text-muted truncate mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              {!hideCloseButton && (
                <Button
                  variant="icon"
                  size="sm"
                  onClick={onClose}
                  aria-label={t('ui.closeModal')}
                  title={t('ui.closeModal')}
                >
                  <X className="w-4 h-4" />
                </Button>
              )}
            </div>
          </div>
        )}

        <div className={clsx('flex-1 overflow-y-auto min-h-0 p-5', bodyClassName)}>
          {children}
        </div>

        {footer && (
          <div className="px-5 py-3 border-t border-hairline bg-surface flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
