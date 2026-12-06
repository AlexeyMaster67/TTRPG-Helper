import clsx from 'clsx';
import { Star } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { Button } from '../../ui';

export interface SaveStat {
  stat: string;
  nameRu: string;
  fullName: string;
  bonus: number;
  isProficient: boolean;
}

export interface StatblockSavingThrowsProps {
  saves: SaveStat[];
  onRollSavingThrow: (stat: string, nameRu: string, bonus: number, fullName: string) => void;
}

export function StatblockSavingThrows({
  saves,
  onRollSavingThrow,
}: StatblockSavingThrowsProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-1.5">
      <strong className="block text-xs font-bold tracking-wide text-primary">
        {t('statblock.savingThrowsHint')}
      </strong>
      <div className="flex flex-wrap gap-1.5">
        {saves.map((sv) => {
          const modText = sv.bonus >= 0 ? `+${sv.bonus}` : `${sv.bonus}`;
          return (
            <Button
              key={sv.stat}
              variant={sv.isProficient ? 'outline' : 'secondary'}
              size="xs"
              onClick={() => onRollSavingThrow(sv.stat, sv.nameRu, sv.bonus, sv.fullName)}
              title={t('statblock.rollSaveStatTooltip', {
                full: sv.fullName,
                short: sv.nameRu,
                mod: modText,
              })}
              className={clsx(
                'font-mono tabular-nums',
                sv.isProficient
                  ? 'border-border-accent bg-accent-subtle text-accent hover:border-accent'
                  : 'hover:border-border-accent'
              )}
            >
              {sv.isProficient && (
                <Star className="h-3 w-3 shrink-0 fill-accent text-accent" />
              )}
              <span className="font-sans text-xs font-semibold">{sv.nameRu}</span>
              <span className="font-bold tabular-nums">{modText}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
