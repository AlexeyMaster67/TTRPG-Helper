import React, { useState } from 'react';
import { Lock, ChevronDown, ChevronRight } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { Button, Card } from '../ui';

interface WBSecretBlockProps {
  title?: string;
  children: React.ReactNode;
}

export const WBSecretBlock: React.FC<WBSecretBlockProps> = ({ title, children }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(true);
  const displayTitle = title || t('wb.gmSecretDefault');

  return (
    <Card variant="surface" className="my-3 border-border-accent overflow-hidden">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full justify-between rounded-none bg-accent-subtle hover:bg-accent-subtle/80 border-b border-border-accent text-accent px-3"
      >
        <span className="flex items-center gap-2 min-w-0">
          <Lock className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="truncate font-semibold">{displayTitle}</span>
        </span>
        <span className="flex items-center gap-2 text-[10px] text-accent/80 shrink-0">
          <span>{t('wb.hiddenFromPlayers')}</span>
          {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </span>
      </Button>
      {isOpen && (
        <div className="p-3 text-sm text-secondary bg-canvas leading-relaxed font-sans">
          {children}
        </div>
      )}
    </Card>
  );
};
