import React from 'react';
import { Dices, Plus, Sparkles, Swords, Trash2 } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { CharacterWeapon, PartyMember } from '../../../types/party';
import { DAMAGE_TYPES_EN } from '../../../utils/textUtils';
import { Button, Card, Input, Select } from '../../ui';

export interface SheetInventoryTabProps {
  member: PartyMember;
  newWeaponName: string;
  newWeaponDamage: string;
  newWeaponType: string;
  newEqName: string;
  newEqQty: number;
  onChangeWeaponName: (val: string) => void;
  onChangeWeaponDamage: (val: string) => void;
  onChangeWeaponType: (val: string) => void;
  onChangeEqName: (val: string) => void;
  onChangeEqQty: (val: number) => void;
  onToggleAttunementSlot: (idx: number) => void;
  onAddWeapon: () => void;
  onRemoveWeapon: (id: string) => void;
  onRollWeaponAttack: (weapon: CharacterWeapon) => void;
  onAddEquipment: () => void;
  onRemoveEquipment: (id: string) => void;
}

export const SheetInventoryTab: React.FC<SheetInventoryTabProps> = ({
  member,
  newWeaponName,
  newWeaponDamage,
  newWeaponType,
  newEqName,
  newEqQty,
  onChangeWeaponName,
  onChangeWeaponDamage,
  onChangeWeaponType,
  onChangeEqName,
  onChangeEqQty,
  onToggleAttunementSlot,
  onAddWeapon,
  onRemoveWeapon,
  onRollWeaponAttack,
  onAddEquipment,
  onRemoveEquipment,
}) => {
  const { t, language } = useTranslation();
  const isEn = language === 'en';

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
          {t('sheet.attunementTitle')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[0, 1, 2].map((idx) => {
            const defaultEmpty = t('sheet.emptySlot');
            const slot = member.attunementSlots?.[idx] || {
              id: String(idx),
              name: defaultEmpty,
              attuned: false,
            };
            const slotName =
              slot.name === 'Пустой слот' || slot.name === 'Empty Slot'
                ? defaultEmpty
                : slot.name;

            return (
              <Card
                key={idx}
                variant={slot.attuned ? 'elevated' : 'interactive'}
                role="button"
                tabIndex={0}
                onClick={() => onToggleAttunementSlot(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggleAttunementSlot(idx);
                  }
                }}
                className={`p-3 flex items-center gap-3 cursor-pointer transition-colors ${
                  slot.attuned
                    ? 'border-border-accent bg-accent-subtle'
                    : 'border-hairline'
                }`}
                title={t('sheet.toggleAttunementTooltip')}
              >
                <Sparkles
                  className={`h-4 w-4 shrink-0 ${
                    slot.attuned ? 'text-accent' : 'text-dim'
                  }`}
                />
                <div className="min-w-0">
                  <h4
                    className={`text-xs font-semibold truncate ${
                      slot.attuned ? 'text-accent' : 'text-secondary'
                    }`}
                  >
                    {slotName}
                  </h4>
                  <span className="text-[10px] text-muted">
                    {slot.attuned ? t('sheet.attuned') : t('sheet.openSlot')}
                  </span>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
          {t('sheet.equippedWeaponsTitle')}
        </h3>
        <Card
          variant="subtle"
          className="flex items-center gap-2 mb-3 p-2.5 border-hairline flex-wrap"
        >
          <div className="flex-1 min-w-[160px]">
            <Input
              placeholder={t('sheet.weaponNamePlaceholder')}
              value={newWeaponName}
              onChange={(e) => onChangeWeaponName(e.target.value)}
            />
          </div>
          <div className="w-28">
            <Input
              placeholder={t('sheet.weaponDamagePlaceholder')}
              value={newWeaponDamage}
              onChange={(e) => onChangeWeaponDamage(e.target.value)}
              className="font-mono text-accent"
            />
          </div>
          <div className="w-36">
            <Select
              value={newWeaponType}
              onChange={(e) => onChangeWeaponType(e.target.value)}
              options={[
                { value: isEn ? 'Slashing' : 'Рубящий', label: t('sheet.dmgSlashing') },
                { value: isEn ? 'Piercing' : 'Колющий', label: t('sheet.dmgPiercing') },
                { value: isEn ? 'Bludgeoning' : 'Дробящий', label: t('sheet.dmgBludgeoning') },
              ]}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={onAddWeapon}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            {t('party.addBtn')}
          </Button>
        </Card>

        <div className="space-y-1.5">
          {(member.weapons || []).map((w) => {
            const dmgTypeDisplay = isEn
              ? DAMAGE_TYPES_EN[w.damageType || ''] || w.damageType
              : w.damageType;
            return (
              <Card
                key={w.id}
                variant="subtle"
                className="p-2.5 border-hairline flex items-center justify-between gap-2"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onRollWeaponAttack(w)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRollWeaponAttack(w);
                    }
                  }}
                  className="flex items-center gap-2 cursor-pointer group flex-1 min-w-0"
                  title={t('sheet.clickAttackTooltip', {
                    name: w.name,
                    atk: w.attackBonus || '+0',
                    dmg: w.damage || '1d8',
                  })}
                >
                  <Swords className="w-4 h-4 text-accent shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-primary group-hover:text-accent truncate">
                        {w.name}
                      </span>
                      <Dices className="w-3 h-3 text-dim group-hover:text-accent shrink-0" />
                    </div>
                    <span className="text-[10px] text-muted">
                      {w.damage} ({dmgTypeDisplay})
                      {w.mastery ? ` • ${t('sheet.masteryWord')}: ${w.mastery}` : ''}
                    </span>
                  </div>
                </div>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => onRemoveWeapon(w.id)}
                  title={t('sheet.removeWeaponTooltip')}
                  aria-label={t('sheet.removeWeaponTooltip')}
                  className="text-muted hover:text-semantic-damage"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
          {t('sheet.equipmentGearTitle')}
        </h3>
        <Card
          variant="subtle"
          className="flex items-center gap-2 mb-3 p-2.5 border-hairline flex-wrap"
        >
          <div className="flex-1 min-w-[180px]">
            <Input
              placeholder={t('sheet.itemNamePlaceholder')}
              value={newEqName}
              onChange={(e) => onChangeEqName(e.target.value)}
            />
          </div>
          <div className="w-20">
            <Input
              numeric
              type="number"
              min={1}
              value={newEqQty}
              onChange={(e) => onChangeEqQty(parseInt(e.target.value, 10) || 1)}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={onAddEquipment}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            {t('party.addBtn')}
          </Button>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(member.equipment || []).map((eq) => (
            <Card
              key={eq.id}
              variant="subtle"
              className="p-2 border-hairline flex items-center justify-between text-xs gap-2"
            >
              <div className="flex items-center gap-2 truncate">
                <span className="font-mono tabular-nums text-accent font-bold">
                  ×{eq.quantity}
                </span>
                <span className="truncate text-primary">{eq.name}</span>
              </div>
              <Button
                variant="icon"
                size="xs"
                onClick={() => onRemoveEquipment(eq.id)}
                title={t('sheet.removeItemTooltip')}
                aria-label={t('sheet.removeItemTooltip')}
                className="text-muted hover:text-semantic-damage"
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};
