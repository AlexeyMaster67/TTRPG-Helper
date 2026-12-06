import { Dices, Zap } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { DamageType } from '../../../types/dnd5e';
import { localizeDamageType } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';
import { Card, Input, Button, Badge } from '../../ui';
import { HitOutcomeBanner } from './HitOutcomeBanner';

export interface PhysicalDiceEntryProps {
  physicalD20: string;
  onPhysicalD20Change: (val: string) => void;
  physicalRawDamage: string;
  onPhysicalRawDamageChange: (val: string) => void;
  physicalTotalOverride: string;
  onPhysicalTotalOverrideChange: (val: string) => void;
  physicalDamageType: DamageType;
  attackBonus: number;
  effectiveTargetAc: number;
  isHit: boolean;
  isCrit: boolean;
  hitOutcomeText: string;
  damageFormula: string;
  critFormula: string;
  finalCalculatedDamage: number;
  defenseNoticeText: string;
  target?: Combatant;
  onRecalculate: (d20Str: string, rawStr?: string, overrideStr?: string) => void;
  onRollFormula: () => void;
}

export function PhysicalDiceEntry({
  physicalD20,
  onPhysicalD20Change,
  physicalRawDamage,
  onPhysicalRawDamageChange,
  physicalTotalOverride,
  onPhysicalTotalOverrideChange,
  physicalDamageType,
  attackBonus,
  effectiveTargetAc,
  isHit,
  isCrit,
  hitOutcomeText,
  damageFormula,
  critFormula,
  finalCalculatedDamage,
  defenseNoticeText,
  target,
  onRecalculate,
  onRollFormula,
}: PhysicalDiceEntryProps) {
  const { t, language } = useTranslation();

  const pickD20 = (val: string) => {
    onPhysicalD20Change(val);
    onRecalculate(val, physicalRawDamage, physicalTotalOverride);
  };

  return (
    <div className="space-y-3">
      <Card variant="surface" className="p-3 border-border-accent space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
            <Dices className="h-4 w-4 text-accent" />
            <span>{t('targetedAttack.physicalD20Label')}</span>
          </span>
          <Badge variant="accent" size="sm" className="font-mono tabular-nums">
            <span>{t('targetedAttack.attackModifierColon')} </span>
            <strong className="font-bold ml-1">
              {attackBonus >= 0 ? `+${attackBonus}` : attackBonus}
            </strong>
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-24">
            <Input
              type="number"
              numeric
              min={1}
              max={20}
              value={physicalD20}
              onChange={(e) => pickD20(e.target.value)}
              placeholder="1-20"
              className="text-center text-base font-bold text-accent h-9 min-h-[36px]"
            />
          </div>

          <div className="flex items-center gap-1 text-[11px] font-mono flex-wrap">
            <span className="text-dim text-[10px] font-sans mr-0.5">
              {t('targetedAttack.quickPickLabel')}
            </span>
            <Button
              variant="danger"
              size="xs"
              onClick={() => pickD20('1')}
              title={t('targetedAttack.quickPick1Title')}
            >
              {t('targetedAttack.quickPick1')}
            </Button>
            {(['10', '15', '18'] as const).map((preset) => (
              <Button
                key={preset}
                variant="secondary"
                size="xs"
                onClick={() => pickD20(preset)}
                className="font-mono tabular-nums"
              >
                {preset}
              </Button>
            ))}
            <Button
              variant="success"
              size="xs"
              onClick={() => pickD20('20')}
              title={t('targetedAttack.quickPick20Title')}
            >
              {t('targetedAttack.quickPick20')}
            </Button>
          </div>
        </div>

        {physicalD20 ? (
          <HitOutcomeBanner isHit={isHit} isCrit={isCrit} hitOutcomeText={hitOutcomeText} />
        ) : (
          <p className="text-[11px] text-muted">
            {t('targetedAttack.physicalD20Hint', { ac: effectiveTargetAc })}
          </p>
        )}
      </Card>

      {isHit && (
        <Card variant="surface" className="p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-semantic-warning" />
              <span>
                {t('targetedAttack.damageCalcHeader', {
                  type: localizeDamageType(physicalDamageType, language),
                })}
              </span>
            </span>
            {isCrit && (
              <Badge variant="heal" size="sm" icon={<Zap className="h-3 w-3" />}>
                {t('targetedAttack.critDoubledBadge', { formula: critFormula })}
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
            <div className="flex flex-col gap-1">
              <span
                className="text-[10px] text-muted truncate"
                title={isCrit ? critFormula : damageFormula}
              >
                {t('targetedAttack.formulaPrefix')}{' '}
                <strong className="text-accent font-mono">{isCrit ? critFormula : damageFormula}</strong>
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={onRollFormula}
                icon={<Dices className="h-3.5 w-3.5 text-accent" />}
                className="w-full"
              >
                {t('targetedAttack.rollFormulaBtn')}
              </Button>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted truncate">
                {t('targetedAttack.rawDamageTableLabel')}
              </span>
              <Input
                type="number"
                numeric
                min={0}
                value={physicalRawDamage}
                onChange={(e) => {
                  onPhysicalRawDamageChange(e.target.value);
                  onPhysicalTotalOverrideChange('');
                  onRecalculate(physicalD20, e.target.value, '');
                }}
                placeholder={t('targetedAttack.rawDamagePlaceholder')}
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-muted truncate">
                {t('targetedAttack.totalOverrideLabel')}
              </span>
              <Input
                type="number"
                numeric
                min={0}
                value={physicalTotalOverride || (finalCalculatedDamage > 0 ? String(finalCalculatedDamage) : '')}
                onChange={(e) => {
                  onPhysicalTotalOverrideChange(e.target.value);
                  onRecalculate(physicalD20, physicalRawDamage, e.target.value);
                }}
                placeholder={t('targetedAttack.finalDamagePlaceholder')}
                className="font-bold text-accent"
              />
            </div>
          </div>

          {target && (
            <div className="p-2.5 rounded-md bg-canvas border border-hairline text-[11px] font-mono tabular-nums space-y-1">
              {defenseNoticeText && (
                <div className="text-semantic-warning font-semibold break-words leading-tight font-sans">
                  {defenseNoticeText}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-1 text-muted">
                <span>
                  {t('targetedAttack.targetHpPrefix')}{' '}
                  <strong className="text-semantic-heal">
                    {target.hp}/{target.maxHp}
                  </strong>
                  {target.tempHp > 0 && (
                    <span className="text-semantic-save ml-1">
                      {t('targetedAttack.tempHpInline', { hp: target.tempHp })}
                    </span>
                  )}
                </span>
                {finalCalculatedDamage > 0 && (
                  <span className="text-accent font-semibold">
                    {t('targetedAttack.afterHitPrefix')}{' '}
                    {Math.max(0, target.hp - Math.max(0, finalCalculatedDamage - target.tempHp))}{' '}
                    {t('mobCombat.hpShort')}
                    {target.tempHp > 0 &&
                      ` | ${Math.max(0, target.tempHp - finalCalculatedDamage)} ${t('targetedAttack.tempHpShort')}`}
                  </span>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
