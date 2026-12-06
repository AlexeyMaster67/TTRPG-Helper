import React from 'react';
import { Dices, Minus, Plus } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { CharacterStats } from '../../../types/party';
import { calculateAbilityModifier, formatModifier } from '../../../utils/characterCalculations';
import { Badge, Button, Card, Input, Tabs } from '../../ui';

export type StatGenerationMethod = 'point_buy' | 'standard_array' | 'roll_4d6' | 'manual';

export interface BuilderStep4AbilitiesProps {
  statMethod: StatGenerationMethod;
  baseStats: CharacterStats;
  bonusPlusTwo: keyof CharacterStats;
  bonusPlusOne: keyof CharacterStats;
  pointBuyValidation: {
    isValid: boolean;
    remainingPoints: number;
    errors: string[];
  };
  onChangeMethod: (method: StatGenerationMethod) => void;
  onStatChange: (key: keyof CharacterStats, delta: number) => void;
  onSetStatValue: (key: keyof CharacterStats, val: number) => void;
  onRoll4d6: () => void;
  onApplyStandardArray: () => void;
}

const STAT_KEYS: Array<keyof CharacterStats> = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const BuilderStep4Abilities: React.FC<BuilderStep4AbilitiesProps> = ({
  statMethod,
  baseStats,
  bonusPlusTwo,
  bonusPlusOne,
  pointBuyValidation,
  onChangeMethod,
  onStatChange,
  onSetStatValue,
  onRoll4d6,
  onApplyStandardArray,
}) => {
  const { t } = useTranslation();

  const methodTabs = [
    { id: 'point_buy' as const, label: t('characterBuilder.pointBuyBtn') },
    { id: 'standard_array' as const, label: t('characterBuilder.standardArrayBtn') },
    { id: 'roll_4d6' as const, label: t('characterBuilder.roll4d6Btn') },
    { id: 'manual' as const, label: t('characterBuilder.manualBtn') },
  ];

  const handleMethodSelect = (next: StatGenerationMethod) => {
    onChangeMethod(next);
    if (next === 'standard_array') onApplyStandardArray();
    if (next === 'roll_4d6') onRoll4d6();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-hairline pb-3 flex-wrap gap-2">
        <Tabs
          variant="segmented"
          size="xs"
          items={methodTabs}
          activeId={statMethod}
          onChange={handleMethodSelect}
        />

        {statMethod === 'point_buy' && (
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
            <span className="text-muted">{t('characterBuilder.remainingPointsLabel')}</span>
            <Badge
              variant={
                pointBuyValidation.remainingPoints === 0
                  ? 'heal'
                  : pointBuyValidation.remainingPoints < 0
                  ? 'damage'
                  : 'accent'
              }
              size="sm"
              className="font-mono tabular-nums"
            >
              {pointBuyValidation.remainingPoints} / 27
            </Badge>
          </div>
        )}

        {statMethod === 'roll_4d6' && (
          <Button
            variant="secondary"
            size="xs"
            onClick={onRoll4d6}
            icon={<Dices className="w-3.5 h-3.5 text-accent" />}
          >
            {t('characterBuilder.rerollAllBtn')}
          </Button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {STAT_KEYS.map((k) => {
          const baseVal = baseStats[k];
          const bonus = k === bonusPlusTwo ? 2 : k === bonusPlusOne ? 1 : 0;
          const finalVal = baseVal + bonus;
          const mod = calculateAbilityModifier(finalVal);

          return (
            <Card
              key={k}
              variant="subtle"
              className="p-3 border-hairline flex flex-col items-center justify-between space-y-2"
            >
              <span className="text-[11px] font-semibold text-secondary uppercase tracking-wider">
                {k.toUpperCase()}
              </span>

              <div className="text-center my-0.5">
                <div className="font-mono tabular-nums text-2xl font-bold text-primary">
                  {formatModifier(mod)}
                </div>
                <div className="text-xs font-mono tabular-nums font-semibold text-accent">
                  {t('characterBuilder.totalColon')} {finalVal}
                </div>
                {bonus > 0 && (
                  <span className="text-[10px] text-semantic-heal font-mono tabular-nums">
                    (+{bonus} {t('characterBuilder.bgAbbr')})
                  </span>
                )}
              </div>

              {statMethod === 'point_buy' ? (
                <div className="flex items-center gap-1.5 pt-1">
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={() => onStatChange(k, -1)}
                    disabled={baseVal <= 8}
                    title={t('characterBuilder.decreaseTooltip')}
                    aria-label={t('characterBuilder.decreaseTooltip')}
                    className="w-6 h-6 min-w-0 min-h-0"
                  >
                    <Minus className="w-3 h-3" />
                  </Button>
                  <span className="font-mono tabular-nums text-xs font-bold text-primary w-5 text-center">
                    {baseVal}
                  </span>
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={() => onStatChange(k, 1)}
                    disabled={baseVal >= 15 || pointBuyValidation.remainingPoints <= 0}
                    title={t('characterBuilder.increaseTooltip')}
                    aria-label={t('characterBuilder.increaseTooltip')}
                    className="w-6 h-6 min-w-0 min-h-0"
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
              ) : (
                <Input
                  numeric
                  type="number"
                  min={1}
                  max={30}
                  value={baseVal}
                  onChange={(e) => onSetStatValue(k, parseInt(e.target.value, 10) || 10)}
                  className="w-16 text-center text-xs"
                />
              )}
            </Card>
          );
        })}
      </div>

      {statMethod === 'point_buy' && pointBuyValidation.errors.length > 0 && (
        <div className="p-2.5 rounded-lg bg-semantic-damage-bg border border-semantic-damage-border text-xs text-semantic-damage">
          {pointBuyValidation.errors.join(' ')}
        </div>
      )}
    </div>
  );
};
