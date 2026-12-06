import { useState, useEffect, useRef } from 'react';
import clsx from 'clsx';
import { Heart, Shield, Skull } from 'lucide-react';
import { useTranslation } from '../../i18n';

export interface HealthBarProps {
  current: number;
  max: number;
  temp?: number;
  showNumbers?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function HealthBar({
  current,
  max,
  temp = 0,
  showNumbers = true,
  size = 'md',
  className,
}: HealthBarProps) {
  const { t } = useTranslation();
  const safeMax = Math.max(1, max);
  const clampedCurrent = Math.max(0, Math.min(safeMax, current));
  const hpPercent = Math.min(100, Math.round((clampedCurrent / safeMax) * 100));
  const tempPercent = Math.min(100, Math.round((Math.max(0, temp) / safeMax) * 100));

  const prevHpRef = useRef<number>(clampedCurrent);
  const isFirstRender = useRef(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);

  const [ghostPercent, setGhostPercent] = useState<number>(hpPercent);
  const [isGhostHolding, setIsGhostHolding] = useState<boolean>(false);
  const [isGhostVisible, setIsGhostVisible] = useState<boolean>(false);
  const ghostPercentRef = useRef<number>(hpPercent);
  const isGhostHoldingRef = useRef<boolean>(false);
  const [isHealing, setIsHealing] = useState<boolean>(false);

  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shrinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const healTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isDamageRender = !isFirstRender.current && clampedCurrent < prevHpRef.current;
  const isHealRender = !isFirstRender.current && clampedCurrent > prevHpRef.current;

  const prevHpPercent = Math.min(
    100,
    Math.round((Math.max(0, prevHpRef.current) / safeMax) * 100)
  );

  const effectiveGhostPercent = isDamageRender
    ? Math.max(ghostPercentRef.current, prevHpPercent)
    : ghostPercent;

  const showGhost = (isGhostVisible || isDamageRender) && effectiveGhostPercent > hpPercent;
  const isTransitioningHeal = isHealRender || isHealing;
  const mainBarTransition = isDamageRender
    ? 'none'
    : isTransitioningHeal
    ? 'width 360ms cubic-bezier(0.16, 1, 0.3, 1)'
    : 'none';

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      prevHpRef.current = clampedCurrent;
      ghostPercentRef.current = hpPercent;
      return;
    }

    const prev = prevHpRef.current;
    prevHpRef.current = clampedCurrent;

    if (clampedCurrent < prev) {
      if (healTimerRef.current) clearTimeout(healTimerRef.current);
      setIsHealing(false);
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
      if (shrinkTimerRef.current) clearTimeout(shrinkTimerRef.current);

      const prevPct = Math.min(100, Math.round((Math.max(0, prev) / safeMax) * 100));
      let startingPercent = Math.max(ghostPercentRef.current, prevPct);

      if (ghostRef.current && containerRef.current && !isGhostHoldingRef.current) {
        const cWidth = containerRef.current.getBoundingClientRect().width;
        const gWidth = ghostRef.current.getBoundingClientRect().width;
        if (cWidth > 0 && gWidth > 0) {
          const sampled = Math.round((gWidth / cWidth) * 100);
          if (sampled > hpPercent) {
            startingPercent = Math.max(startingPercent, sampled);
          }
        }
      }

      setIsGhostVisible(true);
      setIsGhostHolding(true);
      isGhostHoldingRef.current = true;
      setGhostPercent(startingPercent);
      ghostPercentRef.current = startingPercent;

      delayTimerRef.current = setTimeout(() => {
        setIsGhostHolding(false);
        isGhostHoldingRef.current = false;
        setGhostPercent(hpPercent);
        ghostPercentRef.current = hpPercent;

        shrinkTimerRef.current = setTimeout(() => {
          setIsGhostVisible(false);
        }, 450);
      }, 300);
    } else if (clampedCurrent > prev) {
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
      if (shrinkTimerRef.current) clearTimeout(shrinkTimerRef.current);
      setIsGhostVisible(false);
      setIsGhostHolding(false);
      isGhostHoldingRef.current = false;
      setGhostPercent(hpPercent);
      ghostPercentRef.current = hpPercent;

      if (healTimerRef.current) clearTimeout(healTimerRef.current);
      setIsHealing(true);
      healTimerRef.current = setTimeout(() => {
        setIsHealing(false);
      }, 500);
    } else {
      setGhostPercent(hpPercent);
      ghostPercentRef.current = hpPercent;
    }
  }, [clampedCurrent, hpPercent, safeMax]);

  useEffect(() => {
    return () => {
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
      if (shrinkTimerRef.current) clearTimeout(shrinkTimerRef.current);
      if (healTimerRef.current) clearTimeout(healTimerRef.current);
    };
  }, []);

  const getBarColor = (pct: number) => {
    if (pct <= 0) return 'bg-semantic-damage/35';
    if (pct <= 25) return 'bg-semantic-damage';
    if (pct <= 50) return 'bg-semantic-warning';
    return 'bg-semantic-heal';
  };

  const ratio = clampedCurrent / safeMax;
  const numberTone =
    clampedCurrent <= 0 || ratio <= 0.25
      ? 'text-semantic-damage'
      : ratio <= 0.5
      ? 'text-semantic-warning'
      : 'text-primary';

  const heightClasses = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  return (
    <div className={clsx('w-full flex flex-col gap-1 select-none', className)}>
      {showNumbers && (
        <div className="flex items-center justify-between leading-none text-xs min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {clampedCurrent <= 0 ? (
              <Skull className={clsx(size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5', 'text-semantic-damage flex-shrink-0')} />
            ) : (
              <Heart
                className={clsx(
                  size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5',
                  'flex-shrink-0 transition-colors duration-200',
                  isHealing ? 'text-semantic-heal' : numberTone
                )}
              />
            )}
            <span
              className={clsx(
                'font-mono tabular-nums font-semibold tracking-tight whitespace-nowrap leading-none',
                size === 'sm' ? 'text-[11px]' : 'text-xs',
                numberTone
              )}
            >
              {current}
              <span className="text-dim font-normal mx-0.5">/</span>
              {max}
              <span className="text-muted font-sans ml-1 font-normal text-[10px]">
                {t('combat.hp')}
              </span>
            </span>
          </div>

          {temp > 0 && (
            <div className="flex items-center gap-0.5 font-mono tabular-nums text-[10px] font-medium text-semantic-save bg-semantic-save/10 border border-semantic-save/30 px-1.5 py-0.5 rounded-pill shrink-0">
              <Shield className="h-2.5 w-2.5 text-semantic-save" />
              <span>+{temp}</span>
            </div>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        className={clsx(
          'w-full rounded-pill bg-canvas border overflow-hidden relative flex transition-colors duration-200',
          heightClasses[size],
          isHealing
            ? 'border-semantic-heal/60'
            : clampedCurrent <= 0
            ? 'border-semantic-damage/40'
            : 'border-hairline'
        )}
      >
        {hpPercent <= 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
            <span className="inline-flex items-center gap-1 text-[9px] font-mono font-semibold text-semantic-damage tracking-wider uppercase leading-none">
              <Skull className="h-2.5 w-2.5" />
              <span>{t('playerDisplay.unconscious').toUpperCase()}</span>
            </span>
          </div>
        )}

        {showGhost && (
          <div
            ref={ghostRef}
            className="absolute inset-y-0 left-0 bg-semantic-damage/45 z-0 rounded-pill"
            style={{
              width: `${effectiveGhostPercent}%`,
              transition:
                isGhostHolding || isDamageRender
                  ? 'none'
                  : 'width 450ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />
        )}

        <div
          className={clsx('h-full relative z-10 flex-shrink-0 rounded-pill', getBarColor(hpPercent))}
          style={{
            width: hpPercent <= 0 ? '100%' : `${hpPercent}%`,
            transition: mainBarTransition,
          }}
        />

        {temp > 0 && (
          <div
            className="h-full bg-semantic-save transition-all duration-200 border-l border-canvas relative z-20 flex-shrink-0 rounded-r-pill"
            style={{ width: `${tempPercent}%` }}
          />
        )}
      </div>
    </div>
  );
}
