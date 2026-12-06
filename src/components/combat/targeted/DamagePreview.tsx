import { AlertTriangle } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { Card, Badge } from '../../ui';
import clsx from 'clsx';

export interface MultiattackStepLog {
  targetId?: string;
  actionName: string;
  d20Log: string;
  isHit: boolean;
  isCrit: boolean;
  damage: number;
  damageType: string;
  notes: string;
}

export interface DamagePreviewProps {
  hasCalculated: boolean;
  isHit: boolean;
  finalCalculatedDamage: number;
  hitOutcomeText: string;
  damageDetailText?: string;
  defenseNoticeText?: string;
  concentrationCheckDc: number | null;
  multiattackLogs?: MultiattackStepLog[];
}

export function DamagePreview({
  hasCalculated,
  isHit,
  finalCalculatedDamage,
  hitOutcomeText,
  damageDetailText,
  defenseNoticeText,
  concentrationCheckDc,
  multiattackLogs = [],
}: DamagePreviewProps) {
  const { t } = useTranslation();

  if (!hasCalculated) return null;

  const concHighlight = t('targetedAttack.concWarningHighlight');

  return (
    <Card
      variant="surface"
      className={clsx(
        'p-4 space-y-2.5',
        isHit
          ? 'border-border-accent bg-accent-subtle text-primary'
          : 'border-semantic-damage/30 bg-semantic-damage/5 text-semantic-damage'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold tracking-tight flex items-center gap-2 break-words min-w-0 flex-1 leading-snug">
          {hitOutcomeText}
        </h3>
        {isHit && (
          <Badge variant="accent" size="md" className="font-mono font-bold tabular-nums shrink-0">
            {finalCalculatedDamage} {t('targetedAttack.damageWord')}
          </Badge>
        )}
      </div>

      {damageDetailText && (
        <p className="text-xs text-secondary font-mono break-words leading-relaxed">{damageDetailText}</p>
      )}

      {defenseNoticeText && (
        <p className="text-xs text-semantic-warning font-semibold break-words leading-relaxed">{defenseNoticeText}</p>
      )}

      {concentrationCheckDc !== null && (
        <div className="flex items-center gap-2 p-2.5 rounded-md bg-semantic-magic/10 border border-semantic-magic/30 text-xs text-primary break-words leading-relaxed">
          <AlertTriangle className="h-4 w-4 text-semantic-magic flex-shrink-0" />
          <span>
            {t('targetedAttack.concWarningPrefix')}
            {concHighlight && <strong>{concHighlight}</strong>}
            {t('targetedAttack.concWarningSuffix')}{' '}
            <strong className="text-semantic-magic underline font-mono font-bold">
              {t('targetedAttack.dcPrefix')} {concentrationCheckDc}
            </strong>
            .
          </span>
        </div>
      )}

      {multiattackLogs.length > 0 && (
        <div className="mt-2 space-y-1.5 bg-elevated p-2.5 rounded-md border border-hairline text-[11px] font-mono">
          <div className="text-[10px] uppercase font-semibold text-muted tracking-wider mb-1 font-sans">
            {t('targetedAttack.targetsResultsBreakdown')}
          </div>
          {multiattackLogs.map((l, i) => (
            <div
              key={l.targetId ? `${l.targetId}-${i}` : i}
              className="flex flex-wrap items-center justify-between gap-1.5 border-b border-hairline pb-1.5 last:border-none last:pb-0"
            >
              <span className="text-primary break-words min-w-0 flex-1">
                #{i + 1} <strong>{l.actionName}</strong>: {l.d20Log}
              </span>
              <span
                className={clsx(
                  'shrink-0 font-semibold tabular-nums',
                  l.damage > 0 ? 'text-accent' : l.isHit ? 'text-semantic-heal' : 'text-muted'
                )}
              >
                {l.damage > 0
                  ? `${l.damage} ${t('targetedAttack.dmgShort')} (${l.notes})`
                  : l.notes || t('targetedAttack.zeroDmgShort')}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
