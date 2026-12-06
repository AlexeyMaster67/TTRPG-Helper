import { formatMod } from './statblockUtils';
import { useTranslation } from '../../../i18n';
import { Button } from '../../ui';
import {
  StatblockSavingThrows,
  StatblockSavingThrowsProps,
  SaveStat,
} from './StatblockSavingThrows';

export { StatblockSavingThrows };
export type { StatblockSavingThrowsProps, SaveStat };

export interface AbilityStat {
  label: string;
  key: string;
  fullRu: string;
  score: number;
}

export interface StatblockAbilitiesProps {
  stats: AbilityStat[];
  onRollAbilityScore: (stat: AbilityStat) => void;
  variant?: 'grid' | 'saves' | 'both';
  saves?: SaveStat[];
  onRollSavingThrow?: (stat: string, nameRu: string, bonus: number, fullName: string) => void;
}

export function StatblockAbilities({
  stats,
  onRollAbilityScore,
  variant = 'grid',
  saves,
  onRollSavingThrow,
}: StatblockAbilitiesProps) {
  const { t } = useTranslation();

  const renderGrid = () => (
    <div className="mt-2.5 grid w-full grid-cols-6 gap-1.5 text-center">
      {stats.map((st) => (
        <Button
          key={st.label}
          variant="secondary"
          size="sm"
          onClick={() => onRollAbilityScore(st)}
          className="h-auto min-h-[58px] flex-col justify-between px-1 py-1.5 hover:border-border-accent"
          title={t('statblock.abilityCheckTooltip', {
            full: st.fullRu,
            short: st.label,
            mod: formatMod(st.score),
          })}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider leading-none text-accent">
            {st.label}
          </span>
          <span className="font-mono text-sm font-bold leading-tight tabular-nums text-primary">
            {formatMod(st.score)}
          </span>
          <span className="rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none tabular-nums text-muted">
            {st.score}
          </span>
        </Button>
      ))}
    </div>
  );

  if (variant === 'saves') {
    return saves && onRollSavingThrow ? (
      <StatblockSavingThrows saves={saves} onRollSavingThrow={onRollSavingThrow} />
    ) : null;
  }

  if (variant === 'both') {
    return (
      <div className="space-y-3">
        {renderGrid()}
        {saves && onRollSavingThrow && (
          <StatblockSavingThrows saves={saves} onRollSavingThrow={onRollSavingThrow} />
        )}
      </div>
    );
  }

  return renderGrid();
}
