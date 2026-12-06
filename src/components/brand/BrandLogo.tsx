import React from 'react';
import clsx from 'clsx';
import { CURRENT_APP_VERSION } from '../../services/updateService';
import { useTranslation } from '../../i18n';
import { Badge } from '../ui';

interface BrandLogoProps {
  className?: string;
  showBadge?: boolean;
}

/**
 * BrandLogo - Primary branded header mark for TTRPG Helper.
 * Minimal monochrome wordmark with system-adaptive d20 emblem and live app version badge.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-7',
  showBadge = true,
}) => {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-2 select-none cursor-default">
      <svg
        viewBox="0 0 680 240"
        className={clsx(className, 'w-auto max-h-8 object-contain')}
        role="img"
        aria-label="TTRPG Helper"
      >
        <title>TTRPG Helper</title>
        <g transform="translate(130,120) scale(0.95) translate(-140,-130)">
          <path
            fill="var(--accent)"
            fillRule="evenodd"
            stroke="var(--accent)"
            strokeWidth="6"
            strokeLinejoin="round"
            d="M140 52 L207.5 91 L207.5 169 L140 208 L72.5 169 L72.5 91 Z M108 84 H172 V99 H146 V160 L140 184 L134 160 V99 H108 Z"
          />
          <circle cx="207.5" cy="91" r="9" fill="var(--semantic-damage)" />
        </g>
        <text
          x="235"
          y="124"
          fontFamily="var(--font-heading)"
          fontSize="54"
          fontWeight="600"
          letterSpacing="3"
          fill="var(--text-primary)"
        >
          TTRPG
        </text>
        <text
          x="238"
          y="162"
          fontFamily="var(--font-sans)"
          fontSize="20"
          fontWeight="500"
          letterSpacing="13"
          fill="var(--text-muted)"
        >
          HELPER
        </text>
      </svg>

      <span className="sr-only">TTRPG Helper</span>

      {showBadge && (
        <div className="flex flex-col justify-center gap-0.5">
          <Badge variant="accent" size="sm" className="font-mono w-fit">
            {`v${CURRENT_APP_VERSION}`}
          </Badge>
          <span className="text-[10px] font-medium tracking-wider text-muted hidden xl:block leading-none">
            {t('header.brandSubtitle')}
          </span>
        </div>
      )}
    </div>
  );
};
