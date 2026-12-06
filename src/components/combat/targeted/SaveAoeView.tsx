import { Sparkles, Dices } from 'lucide-react';
import { DamageType } from '../../../types/dnd5e';
import { ABILITY_LABELS, AbilityKey, SaveOutcome } from '../../../utils/attackParser';
import { localizeDamageType } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';
import { Card, Badge, Button, Input, Select, Tabs, SectionHeader } from '../../ui';

const SAVE_DAMAGE_TYPES: DamageType[] = [
  'fire',
  'cold',
  'lightning',
  'acid',
  'poison',
  'necrotic',
  'radiant',
  'force',
  'psychic',
  'thunder',
  'slashing',
  'piercing',
  'bludgeoning',
];

export interface SaveAoeViewProps {
  saveAbility: AbilityKey;
  onSaveAbilityChange: (ability: AbilityKey) => void;
  saveDc: number;
  onSaveDcChange: (dc: number) => void;
  saveOutcome: SaveOutcome;
  onSaveOutcomeChange: (outcome: SaveOutcome) => void;
  saveDamageFormula: string;
  onSaveDamageFormulaChange: (formula: string) => void;
  saveDamageType: DamageType;
  onSaveDamageTypeChange: (dmgType: DamageType) => void;
  isAoEMode: boolean;
  selectedAoETargetCount: number;
  targetName: string;
  onRollSave: () => void;
}

export function SaveAoeView({
  saveAbility,
  onSaveAbilityChange,
  saveDc,
  onSaveDcChange,
  saveOutcome,
  onSaveOutcomeChange,
  saveDamageFormula,
  onSaveDamageFormulaChange,
  saveDamageType,
  onSaveDamageTypeChange,
  isAoEMode,
  selectedAoETargetCount,
  targetName,
  onRollSave,
}: SaveAoeViewProps) {
  const { t, language } = useTranslation();

  const abilityLabel = language === 'en' ? ABILITY_LABELS[saveAbility].en : ABILITY_LABELS[saveAbility].ru;
  const outcomeShort =
    saveOutcome === 'half' ? t('targetedAttack.halfOnSaveShort') : t('targetedAttack.noneOnSaveShort');

  const abilityOptions = (Object.keys(ABILITY_LABELS) as AbilityKey[]).map((key) => ({
    value: key,
    label: language === 'en' ? ABILITY_LABELS[key].en : ABILITY_LABELS[key].ru,
  }));

  const damageTypeOptions = SAVE_DAMAGE_TYPES.map((dt) => ({
    value: dt,
    label: localizeDamageType(dt, language),
  }));

  const outcomeTabs = [
    { id: 'half' as const, label: t('targetedAttack.halfOutcomeOnSave') },
    { id: 'none' as const, label: t('targetedAttack.noOutcomeOnSave') },
  ];

  return (
    <Card variant="subtle" className="p-3.5 border-semantic-magic/30 space-y-3">
      <SectionHeader
        icon={<Sparkles className="h-3.5 w-3.5 text-semantic-magic" />}
        title={t('targetedAttack.saveSectionStep')}
        action={
          <Badge variant="magic" size="sm" className="font-mono tabular-nums">
            {t('targetedAttack.saveSummaryChip', {
              dc: saveDc,
              ability: abilityLabel,
              outcome: outcomeShort,
            })}
          </Badge>
        }
        className="mb-0 pb-2"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-muted">{t('targetedAttack.saveAbility')}</span>
          <Select
            value={saveAbility}
            onChange={(e) => onSaveAbilityChange(e.target.value as AbilityKey)}
            options={abilityOptions}
          />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-muted">{t('targetedAttack.saveDc')}</span>
          <Input
            type="number"
            numeric
            min={1}
            max={30}
            value={saveDc}
            onChange={(e) => onSaveDcChange(parseInt(e.target.value, 10) || 10)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-muted">{t('targetedAttack.damageDice')}</span>
          <Input
            type="text"
            numeric
            value={saveDamageFormula}
            onChange={(e) => onSaveDamageFormulaChange(e.target.value)}
            placeholder="8d6"
          />
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-muted">{t('targetedAttack.damageType')}</span>
          <Select
            value={saveDamageType}
            onChange={(e) => onSaveDamageTypeChange(e.target.value as DamageType)}
            options={damageTypeOptions}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          variant="segmented"
          size="xs"
          items={outcomeTabs}
          activeId={saveOutcome}
          onChange={onSaveOutcomeChange}
        />
      </div>

      <Button
        variant="primary"
        size="md"
        onClick={onRollSave}
        icon={<Dices className="h-4 w-4" />}
        className="w-full"
      >
        {isAoEMode
          ? t('targetedAttack.rollSaveAllBtn', { count: selectedAoETargetCount })
          : t('targetedAttack.rollSaveSingleBtn', {
              name: targetName || t('targetedAttack.targetFallbackWord'),
            })}
      </Button>
    </Card>
  );
}
