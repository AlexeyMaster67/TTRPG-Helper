import React from 'react';
import { Check, Dices, ExternalLink, Minus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { PartyMember, PreparedSpell } from '../../../types/party';
import { Badge, Button, Card, Input, Select } from '../../ui';

export interface SheetSpellsTabProps {
  member: PartyMember;
  defaultSpellAttack: number;
  defaultSpellDc: number;
  formatMod: (mod: number) => string;
  newSpellName: string;
  newSpellLevel: number;
  onChangeNewSpellName: (name: string) => void;
  onChangeNewSpellLevel: (level: number) => void;
  onChangeSpellcastingAbility: (ability: 'int' | 'wis' | 'cha') => void;
  onAdjustMaxSlots: (level: number, delta: number) => void;
  onToggleSpellSlot: (level: number, slotIndex: number) => void;
  onAddSpell: () => void;
  onToggleSpellPrepared: (idx: number) => void;
  onOpenSpellDetails: (spellName: string) => void;
  onRollSpellOrCantrip: (spell: PreparedSpell) => void;
  onRemoveSpell: (idx: number) => void;
}

export const SheetSpellsTab: React.FC<SheetSpellsTabProps> = ({
  member,
  defaultSpellAttack,
  defaultSpellDc,
  formatMod,
  newSpellName,
  newSpellLevel,
  onChangeNewSpellName,
  onChangeNewSpellLevel,
  onChangeSpellcastingAbility,
  onAdjustMaxSlots,
  onToggleSpellSlot,
  onAddSpell,
  onToggleSpellPrepared,
  onOpenSpellDetails,
  onRollSpellOrCantrip,
  onRemoveSpell,
}) => {
  const { t } = useTranslation();

  const spellLevelOptions = [
    { value: '0', label: t('sheet.cantripOption') },
    ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => ({
      value: String(lvl),
      label: t('sheet.levelOption', { lvl }),
    })),
  ];

  return (
    <div className="space-y-5">
      <Card
        variant="subtle"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 border-hairline"
      >
        <div>
          <span className="text-[10px] uppercase font-semibold text-muted block mb-1">
            {t('sheet.spellcastingAbility')}
          </span>
          <Select
            value={member.spellcastingAbility || 'cha'}
            onChange={(e) =>
              onChangeSpellcastingAbility(e.target.value as 'int' | 'wis' | 'cha')
            }
            options={[
              { value: 'int', label: t('sheet.intFull') },
              { value: 'wis', label: t('sheet.wisFull') },
              { value: 'cha', label: t('sheet.chaFull') },
            ]}
          />
        </div>

        <div>
          <span className="text-[10px] uppercase font-semibold text-muted block mb-1">
            {t('sheet.spellAttackBonus')}
          </span>
          <span className="font-mono tabular-nums text-base font-bold text-semantic-magic">
            {formatMod(defaultSpellAttack)}
          </span>
        </div>

        <div>
          <span className="text-[10px] uppercase font-semibold text-muted block mb-1">
            {t('sheet.spellSaveDc')}
          </span>
          <span className="font-mono tabular-nums text-base font-bold text-accent">
            {defaultSpellDc}
          </span>
        </div>
      </Card>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
          {t('sheet.spellSlotsTitle')}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((lvl) => {
            const slotData = member.spellSlots?.[lvl] || { max: 0, used: 0 };
            const hasSlots = slotData.max > 0;

            return (
              <Card
                key={lvl}
                variant={hasSlots ? 'elevated' : 'subtle'}
                className={`p-3 border-hairline transition-opacity ${
                  hasSlots ? '' : 'opacity-65'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-primary">
                    {t('sheet.spellSlotLevel', { lvl })}
                  </span>

                  <div className="flex items-center gap-1 font-mono text-[10px] tabular-nums">
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => onAdjustMaxSlots(lvl, -1)}
                      title={t('sheet.decreaseMaxSlots')}
                      aria-label={t('sheet.decreaseMaxSlots')}
                      className="w-5 h-5 min-w-0 min-h-0"
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="text-secondary px-1">
                      {slotData.max - slotData.used}/{slotData.max}
                    </span>
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={() => onAdjustMaxSlots(lvl, 1)}
                      title={t('sheet.increaseMaxSlots')}
                      aria-label={t('sheet.increaseMaxSlots')}
                      className="w-5 h-5 min-w-0 min-h-0"
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                {slotData.max > 0 ? (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {Array.from({ length: slotData.max }).map((_, slotIdx) => {
                      const isUsed = slotIdx < slotData.used;
                      return (
                        <Button
                          key={slotIdx}
                          variant={isUsed ? 'ghost' : 'outline'}
                          size="xs"
                          onClick={() => onToggleSpellSlot(lvl, slotIdx)}
                          title={
                            isUsed
                              ? t('sheet.slotExpendedTooltip', { lvl })
                              : t('sheet.slotReadyTooltip', { lvl })
                          }
                          className={`w-6 h-6 min-w-0 min-h-0 p-0 rounded-full ${
                            isUsed
                              ? 'bg-canvas border-hairline text-dim'
                              : 'bg-semantic-magic/15 border-semantic-magic text-semantic-magic'
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isUsed
                                ? 'border border-dim'
                                : 'bg-semantic-magic'
                            }`}
                          />
                        </Button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[10px] text-dim italic">{t('sheet.noSlotsAtLevel')}</p>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
            {t('sheet.preparedSpellsTitle')}
          </h3>
        </div>

        <Card
          variant="subtle"
          className="flex items-center gap-2 mb-3 p-2.5 border-hairline flex-wrap"
        >
          <div className="flex-1 min-w-[180px]">
            <Input
              placeholder={t('sheet.spellNamePlaceholder')}
              value={newSpellName}
              onChange={(e) => onChangeNewSpellName(e.target.value)}
            />
          </div>
          <div className="w-36">
            <Select
              value={String(newSpellLevel)}
              onChange={(e) => onChangeNewSpellLevel(parseInt(e.target.value, 10))}
              options={spellLevelOptions}
            />
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={onAddSpell}
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            {t('party.addBtn')}
          </Button>
        </Card>

        <div className="space-y-1.5">
          {(member.preparedSpells || []).map((sp, idx) => (
            <Card
              key={idx}
              variant="subtle"
              className="p-2 border-hairline hover:border-border-accent flex items-center justify-between gap-2 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <Button
                  variant={sp.prepared ? 'secondary' : 'ghost'}
                  size="xs"
                  onClick={() => onToggleSpellPrepared(idx)}
                  className={`w-5 h-5 min-w-0 min-h-0 p-0 rounded-sm border ${
                    sp.prepared
                      ? 'bg-semantic-magic/20 border-semantic-magic text-semantic-magic'
                      : 'bg-canvas border-hairline text-transparent'
                  }`}
                  title={
                    sp.prepared
                      ? t('sheet.preparedTooltip')
                      : t('sheet.notPreparedTooltip')
                  }
                >
                  <Check className="w-3 h-3" />
                </Button>

                <span
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenSpellDetails(sp.name)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenSpellDetails(sp.name);
                    }
                  }}
                  className="text-xs font-semibold text-primary hover:text-accent cursor-pointer truncate flex items-center gap-1.5"
                  title={t('sheet.viewSpellTooltip')}
                >
                  <span className="truncate">{sp.name}</span>
                  {sp.nameEn && (
                    <span className="text-[10px] text-dim italic truncate">
                      ({sp.nameEn})
                    </span>
                  )}
                  <ExternalLink className="w-2.5 h-2.5 opacity-60 shrink-0" />
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => onRollSpellOrCantrip(sp)}
                  className="font-mono tabular-nums border-semantic-magic/40 text-semantic-magic"
                  title={t('sheet.castSpellTooltip', {
                    kind: sp.level === 0 ? t('sheet.kindCantrip') : t('sheet.kindSpell'),
                    atk: defaultSpellAttack,
                    dc: defaultSpellDc,
                  })}
                  icon={<Dices className="w-3 h-3" />}
                >
                  {sp.level === 0
                    ? t('sheet.cantripBadge')
                    : t('sheet.lvlBadge', { lvl: sp.level })}
                </Button>
                {sp.concentration && (
                  <Badge variant="info" size="sm" className="font-mono">
                    {t('sheet.concBadge')}
                  </Badge>
                )}
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => onRemoveSpell(idx)}
                  title={t('sheet.removeSpellTooltip')}
                  aria-label={t('sheet.removeSpellTooltip')}
                  className="text-muted hover:text-semantic-damage"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};
