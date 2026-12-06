import { Swords, Sparkles, Dices, Edit3 } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { DamageType, RollMode } from '../../../types/dnd5e';
import { cleanRussianText, localizeDamageType } from '../../../utils/textUtils';
import { formatDamageFormula } from '../../../utils/attackParser';
import { useTranslation } from '../../../i18n';
import { Card, Tabs, Select, Input, Button, Badge } from '../../ui';
import { AdvantageToggle } from './AdvantageToggle';
import { PhysicalDiceEntry, PhysicalDiceEntryProps } from './PhysicalDiceEntry';

const ALL_DAMAGE_TYPES: DamageType[] = [
  'slashing',
  'piercing',
  'bludgeoning',
  'fire',
  'cold',
  'lightning',
  'necrotic',
  'radiant',
  'force',
  'poison',
  'acid',
  'psychic',
  'thunder',
];

export interface SingleAttackViewProps {
  attacker?: Combatant;
  actionMode: 'action' | 'custom';
  onActionModeChange: (mode: 'action' | 'custom') => void;
  selectedActionIndex: number;
  onSelectActionIndex: (idx: number) => void;
  customName: string;
  onCustomNameChange: (name: string) => void;
  customToHit: number;
  onCustomToHitChange: (val: number) => void;
  customFormula: string;
  onCustomFormulaChange: (val: string) => void;
  customDamageType: DamageType;
  onCustomDamageTypeChange: (val: DamageType) => void;
  rollMode: 'digital' | 'physical';
  onRollModeChange: (mode: 'digital' | 'physical') => void;
  advMode: RollMode;
  onAdvModeChange: (mode: RollMode) => void;
  isAoEMode: boolean;
  onRollAutoAttack: () => void;
  onRollMultiattackSeries: () => void;
  physicalProps: PhysicalDiceEntryProps;
}

export function SingleAttackView({
  attacker,
  actionMode,
  onActionModeChange,
  selectedActionIndex,
  onSelectActionIndex,
  customName,
  onCustomNameChange,
  customToHit,
  onCustomToHitChange,
  customFormula,
  onCustomFormulaChange,
  customDamageType,
  onCustomDamageTypeChange,
  rollMode,
  onRollModeChange,
  advMode,
  onAdvModeChange,
  isAoEMode,
  onRollAutoAttack,
  onRollMultiattackSeries,
  physicalProps,
}: SingleAttackViewProps) {
  const { t, language } = useTranslation();

  const actions = attacker?.statblock?.actions || [];
  const hasActions = actions.length > 0;

  const actionModeTabs = [
    { id: 'action' as const, label: t('targetedAttack.monsterActionMode') },
    { id: 'custom' as const, label: t('targetedAttack.customAttackMode') },
  ];

  const rollModeTabs = [
    { id: 'digital' as const, label: t('targetedAttack.digitalDice'), icon: <Dices className="w-3.5 h-3.5" /> },
    { id: 'physical' as const, label: t('targetedAttack.physicalDice'), icon: <Edit3 className="w-3.5 h-3.5" /> },
  ];

  const actionOptions = actions.map((act, idx) => {
    const actName = language === 'en' ? act.name : cleanRussianText(act.name);
    const dmgDisplay =
      formatDamageFormula(act.damage_dice, act.damage_bonus) || act.damage_dice || t('combatHud.damageMode');
    return {
      value: String(idx),
      label: `${actName}${act.attack_bonus ? ` (+${act.attack_bonus})` : ''} — ${dmgDisplay} ${localizeDamageType(act.damage_type, language)}`,
    };
  });

  const damageTypeOptions = ALL_DAMAGE_TYPES.map((dt) => ({
    value: dt,
    label: localizeDamageType(dt, language),
  }));

  return (
    <div className="space-y-3">
      <Card variant="subtle" className="p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
            <Swords className="h-3.5 w-3.5 text-accent" />
            <span>{t('targetedAttack.attackerActionStep')}</span>
          </span>
          <Tabs
            variant="segmented"
            size="xs"
            items={actionModeTabs}
            activeId={actionMode}
            onChange={onActionModeChange}
          />
        </div>

        {actionMode === 'action' && hasActions ? (
          <div className="space-y-2">
            <Select
              value={String(selectedActionIndex)}
              onChange={(e) => onSelectActionIndex(parseInt(e.target.value, 10))}
              options={actionOptions}
            />
            {actions[selectedActionIndex]?.desc && (
              <p className="text-[11px] text-muted bg-surface p-2 rounded-md border border-hairline leading-relaxed">
                {actions[selectedActionIndex].desc}
              </p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted">{t('targetedAttack.actionNameLabel')}</span>
              <Input
                type="text"
                value={customName}
                placeholder={t('targetedAttack.customAttackDefault')}
                onChange={(e) => onCustomNameChange(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted">{t('targetedAttack.attackBonusPlusLabel')}</span>
              <Input
                type="number"
                numeric
                value={customToHit}
                onChange={(e) => onCustomToHitChange(parseInt(e.target.value, 10) || 0)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted">{t('targetedAttack.damageFormulaColon')}</span>
              <Input
                type="text"
                numeric
                value={customFormula}
                placeholder={t('targetedAttack.damageFormulaPlaceholder')}
                onChange={(e) => onCustomFormulaChange(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted">{t('targetedAttack.damageTypeColon')}</span>
              <Select
                value={customDamageType}
                onChange={(e) => onCustomDamageTypeChange(e.target.value as DamageType)}
                options={damageTypeOptions}
              />
            </div>
          </div>
        )}
      </Card>

      <Card variant="subtle" className="p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-semantic-heal" />
            <span>{t('targetedAttack.rollModeStep')}</span>
          </span>

          {attacker?.isPlayer ? (
            <Badge variant="heal" size="md" icon={<Edit3 className="h-3.5 w-3.5" />}>
              {t('targetedAttack.playerTableRollNotice')}
            </Badge>
          ) : (
            <Tabs
              variant="segmented"
              size="xs"
              items={rollModeTabs}
              activeId={rollMode}
              onChange={onRollModeChange}
            />
          )}
        </div>

        {rollMode === 'digital' ? (
          <div className="space-y-3">
            <AdvantageToggle advMode={advMode} onAdvModeChange={onAdvModeChange} />

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={onRollAutoAttack}
                icon={<Dices className="h-4 w-4" />}
                className="flex-1"
              >
                {isAoEMode ? t('targetedAttack.rollAoeAttackBtn') : t('targetedAttack.rollAttackVsAc')}
              </Button>

              {!isAoEMode && actions.length > 1 && (
                <Button
                  variant="outline"
                  size="md"
                  onClick={onRollMultiattackSeries}
                  icon={<Swords className="h-4 w-4 text-accent" />}
                >
                  {t('targetedAttack.multiattackSeriesBtn')}
                </Button>
              )}
            </div>
          </div>
        ) : (
          <PhysicalDiceEntry {...physicalProps} />
        )}
      </Card>
    </div>
  );
}
