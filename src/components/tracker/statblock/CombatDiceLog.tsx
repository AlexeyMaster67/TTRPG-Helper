import clsx from 'clsx';
import { Dices, Shield, Zap } from 'lucide-react';
import { DiceRollLogEntry } from '../../../types/combat';
import { MASTERY_SPECS } from '../../ui/MasteryBadge';
import { Badge, Button, Card, EmptyState } from '../../ui';
import { cleanRussianText, localizeMonsterName } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';

export interface CombatDiceLogProps {
  diceLog: DiceRollLogEntry[];
  onClearLog: () => void;
  onToggleConcentration?: (targetId: string) => void;
  onAddCondition?: (targetId: string, condition: any) => void;
}

export function CombatDiceLog({
  diceLog,
  onClearLog,
  onToggleConcentration,
  onAddCondition,
}: CombatDiceLogProps) {
  const { t, language } = useTranslation();

  return (
    <div className="flex h-44 shrink-0 flex-col border-t border-hairline bg-surface">
      <div className="flex items-center justify-between border-b border-hairline bg-elevated/60 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <Dices className="h-4 w-4 text-accent" />
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            {t('statblock.diceLogUpper')}
          </span>
        </div>
        {diceLog.length > 0 && (
          <Button
            variant="ghost"
            size="xs"
            onClick={onClearLog}
            title={t('statblock.clearLogTooltip')}
            className="font-mono font-semibold uppercase text-muted hover:text-semantic-damage"
          >
            {t('statblock.clearLog')}
          </Button>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto overflow-x-hidden p-2.5">
        {diceLog.length === 0 ? (
          <EmptyState
            compact
            icon={<Dices className="h-5 w-5 text-muted" />}
            title={t('statblock.diceLogEmpty')}
          />
        ) : (
          diceLog.map((entry) => {
            const combatantDisplayName =
              language === 'en'
                ? localizeMonsterName(entry.combatantName, 'en') || entry.combatantName
                : cleanRussianText(entry.combatantName);
            const actionDisplayName =
              language === 'en'
                ? entry.actionName?.replace(/^Бросок\s+/i, t('statblock.rollReplaceWord')) ||
                  entry.actionName
                : entry.actionName?.replace(/^Roll\s+/i, t('statblock.rollReplaceWord')) ||
                  entry.actionName;
            const targetDisplayName = entry.targetName
              ? language === 'en'
                ? localizeMonsterName(entry.targetName, 'en') || entry.targetName
                : cleanRussianText(entry.targetName)
              : '';

            return (
              <Card key={entry.id} variant="elevated" className="flex flex-col gap-1 overflow-hidden p-2 text-xs">
                <div className="flex min-w-0 items-center justify-between gap-1.5 text-xs text-muted">
                  <span className="min-w-0 truncate font-semibold text-primary" title={combatantDisplayName}>
                    {combatantDisplayName}
                  </span>
                  <span
                    className="shrink-0 truncate text-right font-mono tabular-nums text-muted"
                    title={`${actionDisplayName} • ${entry.timestamp}`}
                  >
                    {actionDisplayName} • {entry.timestamp}
                  </span>
                </div>

                <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs tabular-nums">
                  {entry.attackRoll && (
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="text-muted">{t('statblock.attackLabel')}</span>
                      <span
                        className={clsx(
                          'font-bold tabular-nums',
                          entry.attackRoll.isNat20 && 'text-semantic-heal',
                          entry.attackRoll.isNat1 && 'text-semantic-damage',
                          !entry.attackRoll.isNat20 && !entry.attackRoll.isNat1 && 'text-accent'
                        )}
                      >
                        {entry.attackRoll.total}
                      </span>
                      <span className="whitespace-nowrap text-xs text-dim">
                        (d20: {entry.attackRoll.d20}
                        {entry.attackRoll.modifier >= 0
                          ? `+${entry.attackRoll.modifier}`
                          : entry.attackRoll.modifier}
                        )
                      </span>
                      {entry.attackRoll.isNat20 && (
                        <Badge variant="heal" size="sm" className="font-bold">
                          {t('statblock.critExclaim')}
                        </Badge>
                      )}
                      {entry.attackRoll.isNat1 && (
                        <Badge variant="damage" size="sm" className="font-bold">
                          {t('statblock.fumbleExclaim')}
                        </Badge>
                      )}
                    </div>
                  )}

                  {entry.damageRoll && (
                    <div className="flex min-w-0 shrink-0 items-center gap-1">
                      <span className="shrink-0 text-muted">{t('statblock.damageLabel')}</span>
                      <span className="shrink-0 font-bold tabular-nums text-semantic-damage">
                        {entry.damageRoll.total}
                      </span>
                      <span
                        className="max-w-[140px] truncate text-xs text-dim"
                        title={entry.damageRoll.details}
                      >
                        ({entry.damageRoll.details})
                      </span>
                    </div>
                  )}

                  {entry.weaponMastery && (
                    <span className="shrink-0 whitespace-nowrap font-sans text-xs text-accent">
                      [
                      {language === 'en'
                        ? MASTERY_SPECS[entry.weaponMastery]?.nameEn || entry.weaponMastery
                        : MASTERY_SPECS[entry.weaponMastery]?.nameRu || entry.weaponMastery}
                      ]
                    </span>
                  )}
                </div>

                {entry.targetName && (
                  <div className="mt-0.5 flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
                    <span className="shrink-0 text-muted">{t('statblock.targetLabel')}</span>
                    <strong
                      className="max-w-[140px] truncate text-primary"
                      title={targetDisplayName}
                    >
                      {targetDisplayName}
                    </strong>
                    {entry.isHit !== undefined && (
                      <Badge variant={entry.isHit ? 'heal' : 'damage'} size="sm" className="font-bold">
                        {entry.isHit ? t('statblock.hitUpper') : t('statblock.missUpper')}
                      </Badge>
                    )}
                    {entry.effectiveDamage !== undefined && entry.effectiveDamage > 0 && (
                      <span className="shrink-0 whitespace-nowrap font-mono font-bold tabular-nums text-semantic-damage">
                        (-{entry.effectiveDamage} {t('statblock.hpUpper')})
                      </span>
                    )}
                  </div>
                )}

                {entry.note && (
                  <div className="text-xs italic text-muted break-words [overflow-wrap:anywhere]">
                    {entry.note}
                  </div>
                )}

                {entry.concentrationPrompt && onToggleConcentration && (
                  <div className="mt-1 flex min-h-[32px] min-w-0 items-center justify-between gap-1.5 rounded-md border border-semantic-warning/40 bg-semantic-warning/10 px-2.5 py-1 text-xs">
                    <span
                      className="flex min-w-0 items-center gap-1 truncate font-medium text-semantic-warning"
                      title={`${t('statblock.concColon')} ${t('statblock.dcUpper')} ${entry.concentrationPrompt.dc}`}
                    >
                      <Zap className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {t('statblock.concColon')}{' '}
                        <strong>
                          {t('statblock.dcUpper')} {entry.concentrationPrompt.dc}
                        </strong>
                      </span>
                    </span>
                    <Button
                      variant="danger"
                      size="xs"
                      onClick={() => onToggleConcentration(entry.concentrationPrompt!.targetId)}
                      className="shrink-0 whitespace-nowrap"
                    >
                      {t('statblock.breakBtn')}
                    </Button>
                  </div>
                )}

                {entry.topplePrompt && onAddCondition && (
                  <div className="mt-1 flex min-h-[32px] min-w-0 items-center justify-between gap-1.5 rounded-md border border-semantic-magic/40 bg-semantic-magic/10 px-2.5 py-1 text-xs">
                    <span
                      className="flex min-w-0 items-center gap-1 truncate font-medium text-semantic-magic"
                      title={`${t('statblock.toppleColon')} ${t('statblock.dcUpper')} ${entry.topplePrompt.dc} ${t('statblock.conUpper')}`}
                    >
                      <Shield className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {t('statblock.toppleColon')}{' '}
                        <strong>
                          {t('statblock.dcUpper')} {entry.topplePrompt.dc}{' '}
                          {t('statblock.conUpper')}
                        </strong>
                      </span>
                    </span>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() =>
                        onAddCondition(entry.topplePrompt!.targetId, { type: 'Prone' })
                      }
                      className="shrink-0 whitespace-nowrap border-semantic-magic/50 text-semantic-magic"
                    >
                      {t('statblock.knockProneBtn')}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
