import clsx from 'clsx';
import { Shield } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { cleanRussianText, formatSpeed } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';
import { Badge } from '../../ui';

export interface StatblockSurvivalProps {
  combatant: Combatant;
}

export function StatblockSurvival({ combatant }: StatblockSurvivalProps) {
  const { t, language } = useTranslation();
  const sb = combatant.statblock;
  const hpRatio = combatant.hp / (combatant.maxHp || 1);
  const hpPercent = Math.max(0, Math.min(100, Math.round(hpRatio * 100)));
  const displaySpeed = formatSpeed(combatant.speed, language);

  return (
    <div className="mt-2.5 flex items-center justify-between gap-2 overflow-hidden rounded-md border border-hairline bg-elevated p-2.5 text-primary">
      <div className="flex shrink-0 items-center gap-2">
        <div className="flex h-10 w-10 flex-col items-center justify-center rounded-md border border-border-accent bg-canvas">
          <span className="flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wider text-accent leading-none">
            <Shield className="h-2.5 w-2.5" />
            <span>{t('statblock.acUpper')}</span>
          </span>
          <span className="mt-0.5 font-mono text-sm font-bold leading-none tabular-nums text-primary">
            {combatant.ac}
          </span>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center border-l border-hairline pl-2.5">
        <div className="flex min-w-0 flex-nowrap items-baseline gap-1.5">
          <span className="shrink-0 font-sans text-xs font-bold uppercase tracking-wider text-muted">
            {t('statblock.hpUpper')}
          </span>
          <span className="shrink-0 whitespace-nowrap font-mono text-sm font-bold tabular-nums text-semantic-heal">
            {combatant.hp}
            <span className="text-xs font-normal text-muted">/{combatant.maxHp}</span>
          </span>
          {(sb?.hp_formula || (sb as any)?.hit_dice) && (
            <span
              className="min-w-0 truncate font-mono text-xs tabular-nums text-muted"
              title={cleanRussianText(sb?.hp_formula || (sb as any)?.hit_dice)}
            >
              ({cleanRussianText(sb?.hp_formula || (sb as any)?.hit_dice)})
            </span>
          )}
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full border border-hairline bg-canvas">
          <div
            className={clsx(
              'h-full rounded-full transition-all duration-300',
              hpRatio > 0.5
                ? 'bg-semantic-heal'
                : hpRatio > 0.2
                ? 'bg-semantic-warning'
                : 'bg-semantic-damage'
            )}
            style={{ width: `${hpPercent}%` }}
          />
        </div>
      </div>

      <div className="flex max-w-[95px] min-w-0 shrink-0 flex-col justify-center border-l border-hairline pl-2.5">
        <span className="text-xs font-bold uppercase tracking-wider leading-none text-muted">
          {t('statblock.speedUpper')}
        </span>
        <span
          className="mt-1 block truncate font-mono text-xs font-medium tabular-nums text-primary"
          title={displaySpeed}
        >
          {displaySpeed}
        </span>
      </div>

      <div className="flex shrink-0 flex-col items-end justify-center border-l border-hairline pl-2.5">
        <span className="text-xs font-bold uppercase tracking-wider leading-none text-muted">
          {t('statblock.initShort')}
        </span>
        <Badge
          variant="accent"
          size="sm"
          className="mt-1 font-mono font-bold tabular-nums"
          title={t('statblock.initTooltip', { init: combatant.initiative })}
        >
          {combatant.initiative}
        </Badge>
      </div>
    </div>
  );
}
