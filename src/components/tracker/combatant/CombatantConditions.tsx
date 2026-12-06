import { useState, useMemo } from 'react';
import clsx from 'clsx';
import { Shield, ShieldOff, Brain, X, Clock } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { ConditionType } from '../../../types/dnd5e';
import { CONDITIONS_2024_DATA } from '../../../engine/conditions';
import { useTranslation } from '../../../i18n';
import { Badge, Button, Popover, Select } from '../../ui';

export const ALL_CONDITIONS: ConditionType[] = [
  'Blinded',
  'Charmed',
  'Deafened',
  'Dazed',
  'Exhaustion',
  'Frightened',
  'Grappled',
  'Incapacitated',
  'Invisible',
  'Paralyzed',
  'Petrified',
  'Poisoned',
  'Prone',
  'Restrained',
  'Stunned',
  'Unconscious',
];

export type ConditionDurationOption = 'permanent' | '1_round' | '10_rounds' | 'end_of_next_turn';

export interface CombatantConditionTogglesProps {
  combatant: Combatant;
  roundCounter: number;
  onToggleReaction: () => void;
  onToggleConcentration: () => void;
  onAddCondition: (condition: {
    type: ConditionType;
    level?: number;
    durationRounds?: number;
    expiryRound?: number;
    triggerOn?: 'start_of_turn' | 'end_of_turn';
  }) => void;
}

export function CombatantConditionToggles({
  combatant,
  roundCounter,
  onToggleReaction,
  onToggleConcentration,
  onAddCondition,
}: CombatantConditionTogglesProps) {
  const { t, language } = useTranslation();
  const [selectedConditionType, setSelectedConditionType] = useState<ConditionType>('Blinded');
  const [selectedConditionDuration, setSelectedConditionDuration] =
    useState<ConditionDurationOption>('permanent');

  const conditionOptions = useMemo(
    () =>
      ALL_CONDITIONS.map((c) => {
        const info = CONDITIONS_2024_DATA[c];
        const label =
          language === 'en'
            ? `${info?.nameEn || c} (${info?.nameRu})`
            : `${info?.nameRu || c} (${info?.nameEn})`;
        return { value: c, label };
      }),
    [language]
  );

  const handleApplyConditionWithDuration = (close: () => void) => {
    let durationRounds: number | undefined;
    let expiryRound: number | undefined;
    let triggerOn: 'start_of_turn' | 'end_of_turn' | undefined;

    if (selectedConditionDuration === 'end_of_next_turn') {
      durationRounds = 1;
      expiryRound = roundCounter + 1;
      triggerOn = 'end_of_turn';
    } else if (selectedConditionDuration === '1_round') {
      durationRounds = 1;
      expiryRound = roundCounter + 1;
      triggerOn = 'start_of_turn';
    } else if (selectedConditionDuration === '10_rounds') {
      durationRounds = 10;
      expiryRound = roundCounter + 10;
      triggerOn = 'end_of_turn';
    }

    onAddCondition({
      type: selectedConditionType,
      level: selectedConditionType === 'Exhaustion' ? 1 : undefined,
      durationRounds,
      expiryRound,
      triggerOn,
    });
    close();
  };

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="icon"
        size="xs"
        onClick={(e) => {
          e.stopPropagation();
          onToggleReaction();
        }}
        title={
          combatant.reactionUsed ? t('combat.reactionSpentTitle') : t('combat.reactionReadyTitle')
        }
        className={clsx(
          'h-7 w-7',
          !combatant.reactionUsed &&
            'border border-semantic-heal/35 bg-semantic-heal/15 text-semantic-heal hover:bg-semantic-heal/25'
        )}
      >
        {combatant.reactionUsed ? (
          <ShieldOff className="h-3.5 w-3.5" />
        ) : (
          <Shield className="h-3.5 w-3.5" />
        )}
      </Button>

      <Button
        variant="icon"
        size="xs"
        onClick={(e) => {
          e.stopPropagation();
          onToggleConcentration();
        }}
        title={
          combatant.isConcentrating ? t('combat.concActiveTitle') : t('combat.concInactiveTitle')
        }
        className={clsx(
          'h-7 w-7',
          combatant.isConcentrating &&
            'border border-semantic-save/45 bg-semantic-save/15 text-semantic-save'
        )}
      >
        <Brain className="h-3.5 w-3.5" />
      </Button>

      <div onClick={(e) => e.stopPropagation()}>
        <Popover
          align="right"
          placement="bottom"
          panelClassName="w-64 p-2.5 text-left"
          trigger={
            <Button
              variant="secondary"
              size="xs"
              title={t('combat.addConditionDurationTitle')}
              className="h-7 gap-0.5 px-1.5 text-[10px] font-bold leading-none"
            >
              <span>+</span>
              <span className="text-[9px] text-muted">{t('combat.addCondShort')}</span>
            </Button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between border-b border-hairline pb-1">
                <span className="text-[11px] font-bold text-primary">
                  {t('combat.addConditionHeading')}
                </span>
                <Button variant="icon" size="xs" onClick={close}>
                  <X className="h-3 w-3" />
                </Button>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted">
                  {t('combat.conditionLabel')}
                </label>
                <Select
                  value={selectedConditionType}
                  onChange={(e) => setSelectedConditionType(e.target.value as ConditionType)}
                  options={conditionOptions}
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-muted">
                  {t('combat.durationLabel')}
                </label>
                <div className="grid grid-cols-2 gap-1 text-[10px]">
                  {[
                    {
                      id: 'permanent' as const,
                      label: t('combat.durPermanent'),
                      title: t('combat.durPermanentTitle'),
                    },
                    {
                      id: 'end_of_next_turn' as const,
                      label: t('combat.durEndOfTurn'),
                      title: t('combat.durEndOfTurnTitle'),
                    },
                    {
                      id: '1_round' as const,
                      label: t('combat.dur1Round'),
                      title: t('combat.dur1RoundTitle'),
                    },
                    {
                      id: '10_rounds' as const,
                      label: t('combat.dur10Rounds'),
                      title: t('combat.dur10RoundsTitle'),
                    },
                  ].map((opt) => (
                    <Button
                      key={opt.id}
                      variant={selectedConditionDuration === opt.id ? 'outline' : 'secondary'}
                      size="xs"
                      active={selectedConditionDuration === opt.id}
                      onClick={() => setSelectedConditionDuration(opt.id)}
                      title={opt.title}
                      className="justify-start truncate px-2 text-[10px]"
                    >
                      {opt.label}
                    </Button>
                  ))}
                </div>
              </div>

              <Button
                variant="primary"
                size="xs"
                onClick={() => handleApplyConditionWithDuration(close)}
                className="mt-0.5 w-full font-bold"
              >
                {t('combat.applyConditionBtn')}
              </Button>
            </div>
          )}
        </Popover>
      </div>
    </div>
  );
}

export interface CombatantConditionsProps {
  combatant: Combatant;
  onRemoveCondition: (type: ConditionType) => void;
}

export function CombatantConditions({
  combatant,
  onRemoveCondition,
}: CombatantConditionsProps) {
  const { t, language } = useTranslation();

  if (!Array.isArray(combatant.conditions) || combatant.conditions.length === 0) {
    return null;
  }

  return (
    <div className="mt-1.5 flex max-w-full flex-wrap items-center gap-1.5 border-t border-hairline pt-1.5 select-none">
      {combatant.conditions.map((cond) => {
        const condMeta = CONDITIONS_2024_DATA[cond.type];
        const condName =
          language === 'en' ? condMeta?.nameEn || cond.type : condMeta?.nameRu || cond.type;
        const durationLabel =
          cond.triggerOn === 'end_of_turn' && cond.durationRounds === 1
            ? t('combat.endOfTurn')
            : cond.durationRounds
            ? `${cond.durationRounds} ${t('combat.roundShortUnit')}`
            : null;

        return (
          <Badge
            key={cond.type}
            variant="warning"
            size="sm"
            className="group/cond gap-1.5 py-0.5 pr-1 font-semibold"
            title={`${condName}${
              cond.expiryRound
                ? ` (${t('combat.untilRound')} ${cond.expiryRound})`
                : ` (${t('combat.durPermanent')})`
            } • ${t('combat.clickToRemove')}`}
          >
            <span className="max-w-[140px] truncate sm:max-w-[170px]">{condName}</span>
            {cond.level !== undefined && (
              <span className="font-mono text-[10px] font-bold">({cond.level})</span>
            )}
            {durationLabel && (
              <span className="inline-flex items-center gap-1 rounded bg-canvas/70 px-1 font-mono text-[9px] text-primary">
                <Clock className="h-2.5 w-2.5" />
                <span>{durationLabel}</span>
              </span>
            )}
            <Button
              variant="icon"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveCondition(cond.type);
              }}
              title={t('combat.removeConditionTitle')}
              className="h-4 w-4 rounded-full p-0 text-muted hover:text-semantic-damage"
            >
              <X className="h-2.5 w-2.5" />
            </Button>
          </Badge>
        );
      })}
    </div>
  );
}
