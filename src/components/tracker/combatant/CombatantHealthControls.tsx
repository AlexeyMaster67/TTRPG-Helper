import React, { useState } from 'react';
import clsx from 'clsx';
import { Heart, Skull, X, Check } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { Button, HealthBar, Input, Popover } from '../../ui';
import { cleanRussianText, localizeMonsterName } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';

export interface CombatantHealthControlsProps {
  combatant: Combatant;
  isDying: boolean;
  deathSaves: { successes: number; failures: number };
  onRollDeathSave: (e: React.MouseEvent) => void;
  onDamage: (e: React.MouseEvent, amount: number) => void;
  onHeal: (e: React.MouseEvent, amount: number) => void;
  onApplyCustom: (mode?: 'damage' | 'heal', customVal?: string) => void;
  isHpPopoverOpen: boolean;
  setIsHpPopoverOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export function CombatantHealthControls({
  combatant,
  isDying,
  deathSaves,
  onRollDeathSave,
  onDamage,
  onHeal,
  onApplyCustom,
  isHpPopoverOpen,
  setIsHpPopoverOpen,
}: CombatantHealthControlsProps) {
  const { t, language } = useTranslation();
  const [customHpVal, setCustomHpVal] = useState('');

  const displayName =
    language === 'en'
      ? combatant.name && !/[а-яА-ЯёЁ]/.test(combatant.name)
        ? combatant.name
        : localizeMonsterName(combatant.nameRu || combatant.name, 'en') || combatant.name || ''
      : cleanRussianText(combatant.nameRu || combatant.name);

  const handleCustomSubmit = (mode?: 'damage' | 'heal') => {
    onApplyCustom(mode, customHpVal);
    setCustomHpVal('');
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={clsx('relative shrink-0', isHpPopoverOpen && 'z-50')}
    >
      <Popover
        open={isHpPopoverOpen}
        onOpenChange={(next) => setIsHpPopoverOpen(next)}
        align="right"
        placement="bottom"
        panelClassName="w-72 max-w-[calc(100vw-2rem)] p-3"
        trigger={
          <div
            title={t('combat.clickQuickHpTitle')}
            className="w-[124px] cursor-pointer rounded p-0.5 transition-colors hover:bg-hover sm:w-[136px]"
          >
            {isDying ? (
              <div className="flex items-center justify-between gap-1 rounded border border-semantic-damage/50 bg-semantic-damage/15 px-1.5 py-1 text-[10px]">
                <span className="flex items-center gap-1 font-bold text-semantic-damage">
                  <Skull className="h-3 w-3" />
                  <span>0</span>
                </span>
                <span className="inline-flex items-center gap-0.5 font-mono text-[9px] font-bold text-primary">
                  <span className="inline-flex items-center text-semantic-heal">
                    {deathSaves.successes}
                    <Check className="ml-0.5 h-2.5 w-2.5" />
                  </span>
                  <span className="mx-0.5 text-dim">/</span>
                  <span className="inline-flex items-center text-semantic-damage">
                    {deathSaves.failures}
                    <X className="ml-0.5 h-2.5 w-2.5" />
                  </span>
                </span>
                <Button
                  variant="danger"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRollDeathSave(e);
                  }}
                  title={t('combat.rollDeathSaveTitle')}
                  className="h-5 px-1.5 text-[9px] font-bold uppercase"
                >
                  d20
                </Button>
              </div>
            ) : (
              <HealthBar
                current={combatant.hp}
                max={combatant.maxHp}
                temp={combatant.tempHp}
                size="sm"
              />
            )}
          </div>
        }
      >
        <div onClick={(e) => e.stopPropagation()} className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-1.5">
            <div className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-primary">
              <Heart className="h-3.5 w-3.5 shrink-0 text-semantic-damage" />
              <span className="max-w-[120px] truncate" title={displayName}>
                {displayName}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="whitespace-nowrap font-mono text-xs font-bold tabular-nums text-accent">
                {combatant.hp} <span className="font-normal text-muted">/</span> {combatant.maxHp}{' '}
                {t('combat.hpShort')}
              </span>
              <Button
                variant="icon"
                size="xs"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsHpPopoverOpen(false);
                }}
                title={t('common.close')}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center justify-between gap-1 rounded border border-semantic-damage/25 bg-semantic-damage/10 p-1">
              {[10, 5, 1].map((amt) => (
                <Button
                  key={amt}
                  variant="danger"
                  size="xs"
                  onClick={(e) => onDamage(e, amt)}
                  title={t('combat.dealDmgAmount', { amount: amt })}
                  className="h-6 flex-1 px-0 font-mono text-xs font-bold"
                >
                  -{amt}
                </Button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-1 rounded border border-semantic-heal/25 bg-semantic-heal/10 p-1">
              {[1, 5, 10].map((amt) => (
                <Button
                  key={amt}
                  variant="success"
                  size="xs"
                  onClick={(e) => onHeal(e, amt)}
                  title={t('combat.healHpAmount', { amount: amt })}
                  className="h-6 flex-1 px-0 font-mono text-xs font-bold"
                >
                  +{amt}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 pt-0.5">
            <Input
              type="number"
              numeric
              min={1}
              placeholder={t('combat.customAmountPlaceholder')}
              value={customHpVal}
              autoFocus
              onChange={(e) => setCustomHpVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCustomSubmit();
                if (e.key === 'Escape') setIsHpPopoverOpen(false);
              }}
              className="h-7 min-w-0 flex-1 px-2 text-xs"
            />
            <Button
              variant="danger"
              size="xs"
              onClick={() => handleCustomSubmit('damage')}
              disabled={!customHpVal || parseInt(customHpVal, 10) <= 0}
              className="h-7 shrink-0 px-2.5 text-[11px] font-bold uppercase tracking-wider"
            >
              {t('combat.quickDamage')}
            </Button>
            <Button
              variant="success"
              size="xs"
              onClick={() => handleCustomSubmit('heal')}
              disabled={!customHpVal || parseInt(customHpVal, 10) <= 0}
              className="h-7 shrink-0 px-2.5 text-[11px] font-bold uppercase tracking-wider"
            >
              {t('combat.quickHeal')}
            </Button>
          </div>
        </div>
      </Popover>
    </div>
  );
}
