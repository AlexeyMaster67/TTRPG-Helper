import React, { useState } from 'react';
import clsx from 'clsx';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from '../../i18n';

interface WBSpoilerProps {
  content?: string;
  text?: string;
}

export const WBSpoiler: React.FC<WBSpoilerProps> = ({ content, text }) => {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);
  const displayText = content || text || '';

  const toggle = () => setRevealed((prev) => !prev);

  return (
    <span
      role="button"
      tabIndex={0}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      }}
      title={revealed ? t('wb.hideSpoiler') : t('wb.revealSpoiler')}
      className={clsx(
        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm cursor-pointer transition-colors duration-150 select-none border',
        revealed
          ? 'bg-accent-subtle text-primary border-border-accent'
          : 'bg-elevated text-transparent border-hairline hover:border-border-strong relative'
      )}
    >
      <span className={revealed ? '' : 'blur-sm select-none'}>{displayText}</span>
      {revealed ? (
        <EyeOff className="w-3 h-3 text-accent opacity-75 inline-block ml-0.5 shrink-0" />
      ) : (
        <Eye className="w-3 h-3 text-muted absolute right-1 top-1/2 -translate-y-1/2 shrink-0" />
      )}
    </span>
  );
};
