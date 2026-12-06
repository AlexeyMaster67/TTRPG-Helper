import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { Animated2dDie } from './Animated2dDie';
import { Dices, X, Sparkles, AlertCircle, Check } from 'lucide-react';
import { audioService } from '../../services/audioService';
import { useTranslation } from '../../i18n';
import { localizeMonsterName, localizeDamageType, cleanRussianText } from '../../utils/textUtils';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

export interface SingleDieResult {
  id?: string;
  sides: number;
  value: number;
  isDiscarded?: boolean;
  isHighlighted?: boolean;
}

export interface Dice2dRollData {
  id?: string;
  sides?: number;
  r1?: number;
  r2?: number;
  kept?: number;
  dice?: SingleDieResult[];
  modifier?: number;
  total: number;
  mode?: 'normal' | 'advantage' | 'disadvantage';
  isNat20?: boolean;
  isNat1?: boolean;
  title?: string;
  rollerName?: string;
  targetName?: string;
  damageType?: string;
  subtitle?: string;
}

export interface Dice2dRollCardProps {
  data: Dice2dRollData;
  onClose: () => void;
  isPlayerView?: boolean;
  initialRolling?: boolean;
}

export const Dice2dRollCard: React.FC<Dice2dRollCardProps> = ({
  data,
  onClose,
  isPlayerView = false,
  initialRolling = true,
}) => {
  const { t, language } = useTranslation();
  const isEn = language === 'en';
  const [isRolling, setIsRolling] = useState(initialRolling);

  const {
    sides = 20,
    r1 = data.total,
    r2,
    kept = data.total,
    dice,
    modifier = 0,
    total,
    mode = 'normal',
    isNat20 = false,
    isNat1 = false,
    title,
    rollerName,
    targetName,
    damageType,
    subtitle,
  } = data;

  const hasDicePool = Array.isArray(dice) && dice.length > 0;
  const isAdvantage = mode === 'advantage';
  const isDisadvantage = mode === 'disadvantage';
  const isDualRoll = !hasDicePool && (isAdvantage || isDisadvantage) && r2 !== undefined;

  // Sound effects on trigger
  useEffect(() => {
    audioService.playDiceRoll();
    setIsRolling(true);

    const timer = setTimeout(() => {
      setIsRolling(false);
      if (isNat20) {
        audioService.playCriticalHit();
      }
    }, 650);

    return () => clearTimeout(timer);
  }, [data.id, isNat20]);

  // Which die was kept vs discarded for dual roll
  let r1Discarded = false;
  let r2Discarded = false;
  if (isDualRoll && r2 !== undefined) {
    if (isAdvantage) {
      if (r1 >= r2) {
        r2Discarded = true;
      } else {
        r1Discarded = true;
      }
    } else if (isDisadvantage) {
      if (r1 <= r2) {
        r2Discarded = true;
      } else {
        r1Discarded = true;
      }
    }
  }

  // Header display text
  const locRollerName = rollerName ? (isEn ? (localizeMonsterName(rollerName, 'en') || rollerName) : rollerName) : undefined;
  const locTargetName = targetName ? (isEn ? (localizeMonsterName(targetName, 'en') || targetName) : targetName) : undefined;
  const locDamageType = damageType
    ? damageType.toLowerCase() === 'универсальный' || damageType.toLowerCase() === 'universal'
      ? t('dice.universalDamage')
      : localizeDamageType(damageType, language as 'en' | 'ru')
    : undefined;

  const displayTitle = title
    ? (isEn ? (localizeMonsterName(title, 'en') || title) : (localizeMonsterName(title, 'ru') || cleanRussianText(title)))
    : locRollerName
    ? hasDicePool
      ? t('dice.rollerRollTitle', { name: locRollerName })
      : `${locRollerName}: d${sides}`
    : hasDicePool
    ? t('dice.defaultRollTitle')
    : t('dice.rollTitleSides', { sides });

  // Die size calculation for pool
  const poolCount = hasDicePool ? dice.length : 1;
  const poolDieSize =
    poolCount === 1 ? 88 : poolCount === 2 ? 76 : poolCount <= 4 ? 64 : poolCount <= 8 ? 56 : 48;

  return (
    <Card
      variant="island"
      onClick={(e) => e.stopPropagation()}
      className={clsx(
        'relative border-border-accent bg-surface-solid p-4 text-center shadow-modal flex flex-col gap-2.5 z-50 select-none',
        isPlayerView ? 'w-80 sm:w-96' : 'w-80 sm:w-[360px]'
      )}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between border-b border-hairline pb-2 gap-2">
        <div className="flex flex-col items-start min-w-0 text-left">
          <div className="flex items-center gap-1.5 min-w-0">
            <Dices className="h-4 w-4 text-accent flex-shrink-0" />
            <h4 className="text-xs font-heading font-semibold text-primary truncate" title={displayTitle}>
              {displayTitle}
            </h4>
          </div>
          {(subtitle || targetName) && (
            <span className="text-[11px] text-muted truncate pl-5">
              {subtitle || (locTargetName ? t('dice.targetLabel', { name: locTargetName }) : undefined)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-shrink-0">
          {mode !== 'normal' && (
            <Badge
              variant={isAdvantage ? 'heal' : 'damage'}
              size="sm"
              className="uppercase tracking-wider font-mono"
            >
              {isAdvantage ? t('dice.advantage') : t('dice.disadvantage')}
            </Badge>
          )}

          <Button
            variant="icon"
            size="xs"
            onClick={onClose}
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Critical Nat 20 / Nat 1 Badges */}
      {!isRolling && isNat20 && (
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-semantic-heal bg-elevated border border-semantic-heal/40 rounded-full py-1 px-3">
          <Sparkles className="h-3.5 w-3.5 text-semantic-heal" />
          <span>{t('dice.critSuccessBanner')}</span>
        </div>
      )}

      {!isRolling && isNat1 && (
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-semantic-damage bg-elevated border border-semantic-damage/40 rounded-full py-1 px-3">
          <AlertCircle className="h-3.5 w-3.5 text-semantic-damage" />
          <span>{t('dice.critFailBanner')}</span>
        </div>
      )}

      {/* Center 2D Die Animation Area */}
      <div className="flex items-center justify-center my-1 py-1">
        {hasDicePool ? (
          /* Multi-Dice Pool (e.g. 4d6, 3d8, etc.) */
          <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-[360px]">
            {dice.map((d, index) => (
              <div key={d.id || index} className="flex flex-col items-center gap-1">
                <Animated2dDie
                  sides={d.sides}
                  finalValue={d.value}
                  isRolling={isRolling}
                  isNat20={d.sides === 20 && d.value === 20}
                  isNat1={d.sides === 20 && d.value === 1}
                  isDiscarded={!isRolling && d.isDiscarded}
                  isHighlighted={!isRolling && d.isHighlighted}
                  size={poolDieSize}
                />
                {!isRolling && d.isDiscarded && (
                  <span className="text-[10px] font-mono text-dim line-through">{t('dice.droppedLower')}</span>
                )}
              </div>
            ))}
          </div>
        ) : !isDualRoll ? (
          /* Single Die Roll */
          <div className="flex flex-col items-center gap-1">
            <Animated2dDie
              sides={sides}
              finalValue={kept}
              isRolling={isRolling}
              isNat20={isNat20}
              isNat1={isNat1}
              size={92}
            />
          </div>
        ) : (
          /* Dual Dice Roll (Advantage / Disadvantage) */
          <div className="flex items-center justify-center gap-5">
            {/* Die 1 */}
            <div className="flex flex-col items-center gap-1.5">
              <Animated2dDie
                sides={sides}
                finalValue={r1}
                isRolling={isRolling}
                isDiscarded={!isRolling && r1Discarded}
                isHighlighted={!isRolling && !r1Discarded}
                size={76}
              />
              {!isRolling && (
                <span
                  className={clsx(
                    'text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded',
                    !r1Discarded
                      ? 'bg-active text-accent border border-border-accent'
                      : 'text-dim line-through'
                  )}
                >
                  {!r1Discarded ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Check className="h-2.5 w-2.5" /> {t('dice.kept')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5">
                      <X className="h-2.5 w-2.5" /> {t('dice.dropped')}
                    </span>
                  )}
                </span>
              )}
            </div>

            {/* Die 2 */}
            <div className="flex flex-col items-center gap-1.5">
              <Animated2dDie
                sides={sides}
                finalValue={r2 ?? kept}
                isRolling={isRolling}
                isDiscarded={!isRolling && r2Discarded}
                isHighlighted={!isRolling && !r2Discarded}
                size={76}
              />
              {!isRolling && (
                <span
                  className={clsx(
                    'text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded',
                    !r2Discarded
                      ? 'bg-active text-accent border border-border-accent'
                      : 'text-dim line-through'
                  )}
                >
                  {!r2Discarded ? (
                    <span className="inline-flex items-center gap-0.5">
                      <Check className="h-2.5 w-2.5" /> {t('dice.kept')}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5">
                      <X className="h-2.5 w-2.5" /> {t('dice.dropped')}
                    </span>
                  )}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Clean Math Calculation / Result line */}
      {!isRolling && (
        <>
          {hasDicePool ? (
            /* Pool Calculation Breakdown */
            <div className="text-xs font-mono tabular-nums text-primary bg-elevated px-3 py-1.5 rounded-md border border-hairline">
              {dice.length > 1 ? (
                <>
                  <span className="text-muted">
                    [{dice.filter((d) => !d.isDiscarded).map((d) => d.value).join(' + ')}]
                  </span>
                  {modifier !== 0 && (
                    <span>{modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`}</span>
                  )}
                  <span className="text-muted"> = </span>
                  <span className="font-bold text-accent text-sm tabular-nums">{total}</span>
                </>
              ) : modifier !== 0 ? (
                <>
                  <span className="text-muted">[{dice[0].value}]</span>
                  <span>{modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`}</span>
                  <span className="text-muted"> = </span>
                  <span className="font-bold text-accent text-sm tabular-nums">{total}</span>
                </>
              ) : (
                <>
                  {t('dice.totalColon')}{' '}
                  <span className="font-bold text-accent text-sm tabular-nums">{total}</span>
                </>
              )}
              {locDamageType && (
                <span className="text-secondary ml-1.5 font-sans font-medium">
                  {locDamageType}
                </span>
              )}
            </div>
          ) : modifier !== 0 ? (
            /* Single/Dual Die with Modifier */
            <div className="text-xs font-mono tabular-nums text-primary bg-elevated px-3 py-1.5 rounded-md border border-hairline">
              <span className="text-muted">[{kept}]</span>
              <span>{modifier > 0 ? ` + ${modifier}` : ` - ${Math.abs(modifier)}`}</span>
              <span className="text-muted"> = </span>
              <span className="font-bold text-accent text-sm tabular-nums">{total}</span>
              {locDamageType && (
                <span className="text-secondary ml-1.5 font-sans font-medium">
                  {locDamageType}
                </span>
              )}
            </div>
          ) : isDualRoll ? (
            /* Dual roll without modifier: clean total highlight */
            <div className="text-xs font-mono tabular-nums text-secondary bg-elevated px-3 py-1 rounded-md border border-hairline">
              {t('dice.totalColon')} <span className="font-bold text-accent text-sm tabular-nums">{total}</span>
              {locDamageType && (
                <span className="text-secondary ml-1.5 font-sans font-medium">
                  {locDamageType}
                </span>
              )}
            </div>
          ) : locDamageType ? (
            /* Single die without modifier but with damage type */
            <div className="text-xs font-mono tabular-nums text-secondary bg-elevated px-3 py-1 rounded-md border border-hairline">
              {t('dice.totalColon')} <span className="font-bold text-accent text-sm tabular-nums">{total}</span>
              <span className="text-secondary ml-1.5 font-sans font-medium">
                {locDamageType}
              </span>
            </div>
          ) : null /* Single die without modifier and without damageType: NO DUPLICATION! */}
        </>
      )}
    </Card>
  );
};
