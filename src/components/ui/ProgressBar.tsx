import React from 'react';
import clsx from 'clsx';
import { useTranslation } from '../../i18n';

export interface ProgressBarProps {
  current: number;
  max: number;
  temp?: number;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'health' | 'gradient' | 'gold' | 'accent' | 'mana';
  showLabel?: boolean;
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  current,
  max,
  temp = 0,
  size = 'md',
  variant = 'health',
  showLabel = true,
  className,
}) => {
  const { t } = useTranslation();
  const safeMax = Math.max(1, max);
  const clampedCurrent = Math.max(0, Math.min(safeMax, current));
  const percent = Math.min(100, Math.round((clampedCurrent / safeMax) * 100));
  const tempPercent = Math.min(100, Math.round((Math.max(0, temp) / safeMax) * 100));

  const heightStyles = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  const getFillColor = () => {
    if (variant === 'gold' || variant === 'accent') {
      return 'bg-accent';
    }
    if (variant === 'mana') {
      return 'bg-semantic-save';
    }
    if (percent <= 0) return 'bg-semantic-damage/40';
    if (percent <= 25) return 'bg-semantic-damage';
    if (percent <= 50) return 'bg-semantic-warning';
    return 'bg-semantic-heal';
  };

  return (
    <div className={clsx('flex flex-col gap-1 w-full select-none', className)}>
      {showLabel && (
        <div className="flex items-center justify-between text-xs leading-none">
          <span className="font-mono tabular-nums text-primary">
            {current} <span className="text-dim">/</span> {max}
          </span>
          {temp > 0 && (
            <span className="font-mono tabular-nums text-[11px] text-semantic-save">
              +{temp} {t('combat.tempHp')}
            </span>
          )}
        </div>
      )}
      <div
        className={clsx(
          'w-full bg-canvas border border-hairline rounded-pill overflow-hidden relative flex',
          heightStyles[size]
        )}
      >
        <div
          className={clsx('h-full transition-all duration-200 rounded-pill', getFillColor())}
          style={{ width: `${percent}%` }}
        />
        {temp > 0 && (
          <div
            className="h-full bg-semantic-save border-l border-canvas"
            style={{ width: `${tempPercent}%` }}
          />
        )}
      </div>
    </div>
  );
};
