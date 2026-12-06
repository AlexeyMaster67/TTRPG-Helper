import React from 'react';
import { Shield } from 'lucide-react';
import { ARMOR_2024_DATA, ArmorItem, WEAPONS_2024_DATA } from '../../../data/equipment2024Data';
import { Class2024 } from '../../../data/classes2024Data';
import { useTranslation } from '../../../i18n';
import { DAMAGE_TYPES_EN } from '../../../utils/textUtils';
import { formatModifier } from '../../../utils/characterCalculations';
import { Card, Select, Switch } from '../../ui';

export interface BuilderStep6EquipmentProps {
  currentClass: Class2024;
  currentArmor: ArmorItem;
  selectedArmorId: string;
  hasShield: boolean;
  selectedWeaponIds: string[];
  finalAc: number;
  finalHp: number;
  effectiveSpeed: string;
  effectiveDarkvision: number;
  dexMod: number;
  passivePerception: number;
  isWarforged: boolean;
  isDwarf: boolean;
  onChangeArmor: (armorId: string) => void;
  onToggleShield: (val: boolean) => void;
  onToggleWeapon: (weaponId: string) => void;
}

export const BuilderStep6Equipment: React.FC<BuilderStep6EquipmentProps> = ({
  currentClass,
  currentArmor,
  selectedArmorId,
  hasShield,
  selectedWeaponIds,
  finalAc,
  finalHp,
  effectiveSpeed,
  effectiveDarkvision,
  dexMod,
  passivePerception,
  isWarforged,
  isDwarf,
  onChangeArmor,
  onToggleShield,
  onToggleWeapon,
}) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const unitFt = isRu ? 'фт.' : 'ft.';

  return (
    <div className="space-y-5">
      <Card
        variant="subtle"
        className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 border-hairline"
      >
        <Card variant="elevated" className="text-center p-2.5 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block">
            {t('characterBuilder.derivedAcLabel')}
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-accent">
            {finalAc}
          </span>
          <span className="text-[9px] text-muted block truncate">
            {isRu ? currentArmor.nameRu : currentArmor.nameEn}{' '}
            {hasShield ? t('characterBuilder.plusShield') : ''}{' '}
            {isWarforged ? t('characterBuilder.plusWarforged') : ''}
          </span>
        </Card>

        <Card variant="elevated" className="text-center p-2.5 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block">
            {t('characterBuilder.derivedHpLabel')}
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-semantic-heal">
            {finalHp}
          </span>
          <span className="text-[9px] text-muted block">
            {t('characterBuilder.diePrefix')} {currentClass.hitDie}{' '}
            {isDwarf ? t('characterBuilder.plusDwarf') : ''}
          </span>
        </Card>

        <Card variant="elevated" className="text-center p-2.5 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block">
            {t('characterBuilder.derivedSpeedLabel')}
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-semantic-save">
            {effectiveSpeed}
          </span>
          <span className="text-[9px] text-muted block">
            {t('characterBuilder.dvColon')} {effectiveDarkvision} {unitFt}
          </span>
        </Card>

        <Card variant="elevated" className="text-center p-2.5 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block">
            {t('characterBuilder.derivedInitLabel')}
          </span>
          <span className="font-mono tabular-nums text-2xl font-bold text-semantic-magic">
            {formatModifier(dexMod)}
          </span>
          <span className="text-[9px] text-muted block">
            {t('characterBuilder.ppColon')} {passivePerception}
          </span>
        </Card>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-secondary block">
            {t('characterBuilder.armorSelectLabel')}
          </label>
          <Select
            value={selectedArmorId}
            onChange={(e) => onChangeArmor(e.target.value)}
            options={ARMOR_2024_DATA.map((arm) => ({
              value: arm.id,
              label: `${isRu ? arm.nameRu : arm.nameEn} (${t('party.acAbbr')} ${arm.baseAc}, ${
                arm.category === 'none'
                  ? t('characterBuilder.unarmoredWord')
                  : arm.category
              })`,
            }))}
          />
        </div>

        <div className="space-y-1.5 flex flex-col justify-end">
          <Card variant="subtle" className="p-2.5 border-hairline flex items-center gap-2">
            <Shield className="w-4 h-4 text-accent shrink-0" />
            <Switch
              checked={hasShield}
              onChange={onToggleShield}
              label={t('characterBuilder.equipShieldLabel')}
            />
          </Card>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold text-secondary block">
          {t('characterBuilder.startingWeaponsLabel')}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {WEAPONS_2024_DATA.map((wpn) => {
            const isSelected = selectedWeaponIds.includes(wpn.id);
            const dmgType = isRu
              ? wpn.damageType
              : DAMAGE_TYPES_EN[wpn.damageType] || wpn.damageType;
            return (
              <Card
                key={wpn.id}
                variant={isSelected ? 'elevated' : 'interactive'}
                role="button"
                tabIndex={0}
                onClick={() => onToggleWeapon(wpn.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleWeapon(wpn.id);
                  }
                }}
                className={`p-2.5 text-xs cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-border-accent bg-accent-subtle text-accent'
                    : 'border-hairline text-secondary'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-semibold text-primary truncate">
                    {isRu ? wpn.nameRu : wpn.nameEn}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] text-muted shrink-0">
                    {wpn.damage}
                  </span>
                </div>
                <div className="text-[10px] text-muted mt-1 truncate">
                  {dmgType} {wpn.mastery ? `• ${wpn.mastery}` : ''}
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
