import React from 'react';
import { usePartyStore } from '../../store/partyStore';
import { CheckCircle2, X } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { Button } from './Button';

export const ToastNotification: React.FC = () => {
  const { t } = useTranslation();
  const toastMessage = usePartyStore((s) => s.toastNotification);
  const clearToast = usePartyStore((s) => s.clearToast);

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-6 left-1/2 -translate-x-1/2 z-[var(--z-toast,70)] max-w-lg w-[92%] sm:w-auto flex items-center gap-3 px-4 py-2.5 rounded-md bg-elevated border border-border-strong shadow-panel text-primary select-none"
    >
      <div className="w-6 h-6 rounded-full bg-accent-subtle text-accent border border-border-accent flex items-center justify-center shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
      </div>
      <div className="flex-1 text-xs sm:text-sm font-medium text-primary font-sans leading-snug">
        {toastMessage}
      </div>
      <Button
        variant="icon"
        size="xs"
        onClick={clearToast}
        aria-label={t('ui.closeNotification')}
      >
        <X className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
};
