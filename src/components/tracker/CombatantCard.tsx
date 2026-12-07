import React, { useState, useRef, useEffect } from 'react';
import clsx from 'clsx';
import { Shield, Sparkles, X } from 'lucide-react';
import { Combatant } from '../../types/combat';
import { DamageType, CreatureSize, CREATURE_SIZE_SCALE } from '../../types/dnd5e';
import { useCombatStore } from '../../store/combatStore';
import { broadcastService } from '../../services/broadcastService';
import { audioService } from '../../services/audioService';
import { cleanRussianText, localizeMonsterName, formatSpeed } from '../../utils/textUtils';
import { useTranslation } from '../../i18n';
import { parseActionDetails } from '../../utils/attackParser';
import { usePartyStore } from '../../store/partyStore';
import { useDice3dStore } from '../../store/dice3dStore';
import { useDiceAnimationStore } from '../../store/diceAnimationStore';
import { calculateEffectiveStats } from '../../engine/effectStackEngine';
import { Badge, Button, Select } from '../ui';
import {
  CombatantHeader,
  CombatantHealthControls,
  CombatantConditionToggles,
  CombatantConditions,
  CombatantQuickActions,
  CombatantEffectsModal,
} from './combatant';

export interface CombatantCardProps {
  combatant: Combatant;
  isActiveTurn: boolean;
  isInspected: boolean;
}

const SIZE_GRID_OPTIONS = [
  { value: 'Medium', label: '1×1' },
  { value: 'Large', label: '2×2' },
  { value: 'Huge', label: '3×3' },
  { value: 'Gargantuan', label: '4×4' },
];

export const CombatantCard = React.memo(function CombatantCard({
  combatant,
  isActiveTurn,
  isInspected,
}: CombatantCardProps) {
  const applyDamage = useCombatStore((s) => s.applyDamage);
  const applyHealing = useCombatStore((s) => s.applyHealing);
  const rollDeathSave = useCombatStore((s) => s.rollDeathSave);
  const removeCondition = useCombatStore((s) => s.removeCondition);
  const addCondition = useCombatStore((s) => s.addCondition);
  const toggleReaction = useCombatStore((s) => s.toggleReaction);
  const toggleConcentration = useCombatStore((s) => s.toggleConcentration);
  const removeCombatant = useCombatStore((s) => s.removeCombatant);
  const updateCombatant = useCombatStore((s) => s.updateCombatant);
  const setInspectedCombatantId = useCombatStore((s) => s.setInspectedCombatantId);
  const currentTargetId = useCombatStore((s) => s.currentTargetId);
  const toggleCurrentTargetId = useCombatStore((s) => s.toggleCurrentTargetId);
  const isTargetingMode = useCombatStore((s) => s.isTargetingMode);
  const pendingAttackerId = useCombatStore((s) => s.pendingAttackerId);
  const pendingAttackAction = useCombatStore((s) => s.pendingAttackAction);
  const executeTargetedStrike = useCombatStore((s) => s.executeTargetedStrike);
  const nextTurn = useCombatStore((s) => s.nextTurn);
  const openTargetedAttack = useCombatStore((s) => s.openTargetedAttack);
  const startTargetingMode = useCombatStore((s) => s.startTargetingMode);
  const addDiceLog = useCombatStore((s) => s.addDiceLog);

  const roundCounter = useCombatStore((s) => s.roundCounter);
  const combatantEffects = useCombatStore((s) => s.activeEffects[combatant.id]) || [];
  const removeEffectFromCombatant = useCombatStore((s) => s.removeEffectFromCombatant);
  const [isEffectsModalOpen, setIsEffectsModalOpen] = useState(false);

  const effectiveStats = calculateEffectiveStats(
    { ac: combatant.ac, speed: combatant.speed },
    combatantEffects
  );

  const { t, language } = useTranslation();
  const cardDisplayName: string =
    language === 'en'
      ? combatant.name && !/[а-яА-ЯёЁ]/.test(combatant.name)
        ? combatant.name
        : localizeMonsterName(combatant.nameRu || combatant.name, 'en') || combatant.name || ''
      : cleanRussianText(combatant.nameRu || combatant.name || '');

  const [isEditingInit, setIsEditingInit] = useState(false);
  const [tempInit, setTempInit] = useState(String(combatant.initiative));
  const [isHpPopoverOpen, setIsHpPopoverOpen] = useState(false);

  interface FloatingCombatNumber {
    id: string;
    text: string;
    isHeal: boolean;
  }
  const [floatingNumbers, setFloatingNumbers] = useState<FloatingCombatNumber[]>([]);
  const prevHpRef = useRef<number>(combatant.hp);
  const isFirstHpMount = useRef<boolean>(true);

  useEffect(() => {
    if (isFirstHpMount.current) {
      isFirstHpMount.current = false;
      prevHpRef.current = combatant.hp;
      return;
    }
    const prev = prevHpRef.current;
    const current = combatant.hp;
    prevHpRef.current = current;

    if (current !== prev) {
      const diff = current - prev;
      const isHeal = diff > 0;
      const newBadge: FloatingCombatNumber = {
        id: crypto.randomUUID(),
        text: isHeal ? `+${diff}` : `-${Math.abs(diff)}`,
        isHeal,
      };
      setFloatingNumbers((prevBadges) => [...prevBadges, newBadge]);

      const timer = setTimeout(() => {
        setFloatingNumbers((prevBadges) => prevBadges.filter((b) => b.id !== newBadge.id));
      }, 1200);

      return () => clearTimeout(timer);
    }
  }, [combatant.hp]);

  const handleSaveInit = () => {
    const val = parseInt(tempInit, 10);
    if (!isNaN(val)) {
      updateCombatant(combatant.id, { initiative: val });
    }
    setIsEditingInit(false);
  };

  const isDead = combatant.isDead;
  const isDying = combatant.hp <= 0 && !isDead;
  const isTarget = currentTargetId === combatant.id;
  const deathSaves = combatant.deathSaves || { successes: 0, failures: 0 };

  const handleDamage = (e: React.MouseEvent, amount: number) => {
    e.stopPropagation();
    applyDamage(combatant.id, [{ amount, type: 'Slashing' as DamageType }]);
  };

  const handleHeal = (e: React.MouseEvent, amount: number) => {
    e.stopPropagation();
    applyHealing(combatant.id, amount);
  };

  const handleApplyCustom = (mode?: 'damage' | 'heal', customVal?: string) => {
    const raw = (customVal || '').trim();
    if (!raw) return;
    const val = parseInt(raw, 10);
    if (isNaN(val) || val === 0) return;

    if (mode === 'heal' || (!mode && raw.startsWith('+'))) {
      applyHealing(combatant.id, Math.abs(val));
    } else {
      applyDamage(combatant.id, [{ amount: Math.abs(val), type: 'Slashing' as DamageType }]);
    }
  };

  const handleRollDeathSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = rollDeathSave(combatant.id);
    if (res) {
      const isSecret = useDice3dStore.getState().isSecretRoll;
      const deathTitle = t('combat.deathSaveShortTitle', { name: cardDisplayName });
      const deathSubtitle = res.revived
        ? t('combat.deathSaveRevived')
        : res.isDead
        ? t('combat.deathSaveDied')
        : res.successesAdded > 0
        ? t('combat.deathSaveSuccessShort')
        : t('combat.deathSaveFailureShort');
      const deathResultDisplay = res.revived
        ? t('combat.deathSaveRevived')
        : res.isDead
        ? t('combat.deathSaveDeadShort')
        : res.successesAdded > 0
        ? t('combat.deathSaveSuccessShort')
        : t('combat.deathSaveFailureShort');

      useDiceAnimationStore.getState().triggerRoll({
        title: deathTitle,
        subtitle: deathSubtitle,
        sides: 20,
        r1: res.roll,
        kept: res.roll,
        modifier: 0,
        total: res.roll,
        mode: 'normal',
        isNat20: res.roll === 20,
        isNat1: res.roll === 1,
        rollerName: cardDisplayName,
      });

      if (useDice3dStore.getState().is3dEnabled) {
        useDice3dStore.getState().rollDice3d({
          dice: [{ sides: 20, result: res.roll }],
          title: deathTitle,
          total: res.roll,
          isSecret,
        });
      }
      if (!isSecret) {
        broadcastService.send({
          type: 'BROADCAST_ROLL',
          payload: {
            id: crypto.randomUUID(),
            title: deathTitle,
            formula: '1d20',
            resultDisplay: `d20: ${res.roll} (${deathResultDisplay})`,
            total: res.roll,
            isCritical: res.roll === 20,
            isCriticalMiss: res.roll === 1,
            timestamp: Date.now(),
            dice3d: [{ sides: 20, result: res.roll }],
          },
        });
      }
    }
  };

  const handleQuickSaveRoll = (_statName: string, localizedAbility: string, bonus: number) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + bonus;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const isSecret = useDice3dStore.getState().isSecretRoll;
    const abilityLabel = language === 'en' ? _statName.toUpperCase() : localizedAbility;
    const saveTitle = t('combat.cardSaveTitle', {
      name: cardDisplayName,
      ability: abilityLabel,
    });
    const baseAction = t('combat.cardSaveActionLabel', { ability: abilityLabel });
    const actionLabel = isSecret
      ? t('combatServices.sliceSecretPrefix', { name: baseAction })
      : baseAction;
    const modText = bonus >= 0 ? `+${bonus}` : `${bonus}`;
    const rollNote = t('combat.cardSaveNote', {
      ability: abilityLabel,
      d20,
      mod: modText,
      total,
    });

    audioService.playDiceRoll();

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: isSecret
        ? t('combatServices.sliceSecretPrefix', { name: cardDisplayName })
        : cardDisplayName,
      actionName: actionLabel,
      attackRoll: {
        d20,
        modifier: bonus,
        total,
        isNat20: d20 === 20,
        isNat1: d20 === 1,
      },
      note: rollNote,
    });

    useDiceAnimationStore.getState().triggerRoll({
      title: saveTitle,
      subtitle: baseAction,
      sides: 20,
      r1: d20,
      kept: d20,
      modifier: bonus,
      total,
      mode: 'normal',
      isNat20: d20 === 20,
      isNat1: d20 === 1,
      rollerName: cardDisplayName,
    });

    if (useDice3dStore.getState().is3dEnabled) {
      useDice3dStore.getState().rollDice3d({
        dice: [{ sides: 20, result: d20 }],
        title: saveTitle,
        total,
        isSecret,
      });
    }

    if (!isSecret) {
      broadcastService.send({
        type: 'BROADCAST_ROLL',
        payload: {
          id: crypto.randomUUID(),
          title: saveTitle,
          formula: `1d20 ${bonus >= 0 ? `+ ${bonus}` : `- ${Math.abs(bonus)}`}`,
          resultDisplay: `${total} [d20: ${d20}]`,
          total,
          isCritical: d20 === 20,
          isCriticalMiss: d20 === 1,
          timestamp: Date.now(),
          dice3d: [{ sides: 20, result: d20 }],
        },
      });
    }
  };

  const getCombatantSubtitle = () => {
    if (combatant.isPlayer) {
      const raw = (combatant.cr || combatant.statblock?.cr || '').trim();
      const lvlMatch = raw.match(/(?:lvl|ур\.?|уровень)\s*(\d+)/i);
      if (lvlMatch) {
        return t('combat.playerLvl', { level: lvlMatch[1] });
      }
      const party = usePartyStore.getState();
      const pMember = party.members.find(
        (m) =>
          m.name.toLowerCase() === (combatant.nameRu || combatant.name).toLowerCase() ||
          m.name.toLowerCase() === combatant.name.toLowerCase()
      );
      if (pMember?.level) {
        return t('combat.playerLvl', { level: pMember.level });
      }
      return t('combat.playerLvl', { level: 5 });
    }
    const rawCr = (combatant.cr || combatant.statblock?.cr || '').trim();
    if (rawCr) {
      if (/player/i.test(rawCr)) {
        const lvlMatch = rawCr.match(/(?:lvl|ур\.?|уровень)\s*(\d+)/i);
        return lvlMatch
          ? t('combat.playerLvl', { level: lvlMatch[1] })
          : t('combat.playerDefaultName');
      }
      const cleanCr = rawCr.replace(/^cr\s*/i, '').trim();
      return t('combat.crPrefix', { cr: cleanCr });
    }
    return null;
  };

  const subtitle = getCombatantSubtitle();

  return (
    <div
      onClick={() => {
        if (isTargetingMode && pendingAttackerId && pendingAttackAction) {
          executeTargetedStrike(pendingAttackerId, combatant.id, pendingAttackAction);
          return;
        }
        setInspectedCombatantId(combatant.id);
      }}
      onDoubleClick={() => {
        setInspectedCombatantId(combatant.id);
        window.dispatchEvent(new CustomEvent('ttrpg:open-statblock'));
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        toggleCurrentTargetId(combatant.id);
      }}
      className={clsx(
        'group relative flex min-h-[50px] flex-col justify-center border border-transparent px-3 py-2.5 transition-colors select-none cursor-pointer',
        isHpPopoverOpen && 'z-50',
        isActiveTurn
          ? 'border-l-2 border-l-accent bg-active'
          : isTarget
          ? 'border-l-2 border-l-semantic-damage bg-semantic-damage/10'
          : isInspected
          ? 'bg-elevated border-hairline'
          : 'bg-transparent hover:bg-hover',
        isTargetingMode &&
          'cursor-crosshair hover:border-semantic-damage/70 hover:bg-semantic-damage/10',
        isDying && 'border-semantic-damage/50 bg-semantic-damage/15',
        isDead && 'bg-canvas/70 opacity-60'
      )}
    >
      {floatingNumbers.map((fn) => (
        <div
          key={fn.id}
          className={clsx(
            'animate-floating-combat-number pointer-events-none absolute -top-2.5 right-24 z-50 rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold tracking-wide select-none sm:text-sm',
            fn.isHeal
              ? 'border-semantic-heal bg-surface text-semantic-heal'
              : 'border-semantic-damage bg-surface text-semantic-damage'
          )}
        >
          {fn.text}
        </div>
      ))}

      <div className="flex w-full min-w-0 flex-col gap-1.5">
        <CombatantHeader
          combatant={combatant}
          isActiveTurn={isActiveTurn}
          isTarget={isTarget}
          isEditingInit={isEditingInit}
          tempInit={tempInit}
          setTempInit={setTempInit}
          onSaveInit={handleSaveInit}
          onStartEditingInit={() => {
            setIsEditingInit(true);
            setTempInit(String(combatant.initiative));
          }}
          onCancelEditingInit={() => setIsEditingInit(false)}
          onToggleTarget={() => toggleCurrentTargetId(combatant.id)}
          onShowcase={() => {
            broadcastService.send({
              type: 'BROADCAST_NPC_SHOWCASE',
              payload: {
                id: combatant.id,
                name: cardDisplayName,
                nameRu: combatant.nameRu ? cleanRussianText(combatant.nameRu) : undefined,
                avatarUrl: combatant.tokenUrl,
                creatureType: cleanRussianText(combatant.creatureType),
                notes: combatant.statblock?.senses || combatant.speed,
                timestamp: Date.now(),
              },
            });
          }}
          onRemove={() => removeCombatant(combatant.id)}
        />

        <div className="flex min-w-0 items-center justify-between gap-2 border-t border-hairline pt-1.5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 font-mono text-[10px] text-muted">
            {subtitle && (
              <span
                className={clsx(
                  'shrink-0 whitespace-nowrap font-bold',
                  combatant.isPlayer ? 'font-sans text-semantic-heal' : 'text-accent'
                )}
                title={combatant.isPlayer ? t('combat.playerTooltip') : t('combat.crTooltip')}
              >
                {subtitle}
              </span>
            )}

            <Badge
              variant="neutral"
              size="sm"
              className="shrink-0 gap-1 font-mono"
              title={t('combat.acTooltipDetails', {
                ac: effectiveStats.effectiveAc,
                mod:
                  effectiveStats.acBonus !== 0
                    ? t('combat.acModDetails', {
                        base: combatant.ac,
                        delta:
                          effectiveStats.acBonus > 0
                            ? `+${effectiveStats.acBonus}`
                            : effectiveStats.acBonus,
                      })
                    : '',
              })}
            >
              <Shield className="h-2.5 w-2.5 text-muted" />
              <strong
                className={clsx(
                  'leading-none',
                  effectiveStats.acBonus > 0
                    ? 'text-semantic-heal'
                    : effectiveStats.acBonus < 0
                    ? 'text-semantic-damage'
                    : 'text-primary'
                )}
              >
                {effectiveStats.effectiveAc}
              </strong>
              {effectiveStats.acBonus !== 0 && (
                <span
                  className={clsx(
                    'text-[9px] leading-none',
                    effectiveStats.acBonus > 0 ? 'text-semantic-heal' : 'text-semantic-damage'
                  )}
                >
                  ({effectiveStats.acBonus > 0 ? `+${effectiveStats.acBonus}` : effectiveStats.acBonus})
                </span>
              )}
            </Badge>

            {(isActiveTurn || isInspected) && (
              <>
                <Button
                  variant={combatantEffects.length > 0 ? 'outline' : 'secondary'}
                  size="xs"
                  icon={<Sparkles className="h-2.5 w-2.5 text-semantic-magic" />}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEffectsModalOpen(true);
                  }}
                  title={t('combat.effectsBtnTooltip')}
                  className={clsx(
                    'h-5 shrink-0 px-1.5 font-mono text-[10px]',
                    combatantEffects.length > 0 &&
                      'border-semantic-magic/60 bg-semantic-magic/15 text-semantic-magic'
                  )}
                >
                  <span>{t('combat.effectsButton')}</span>
                  {combatantEffects.length > 0 && (
                    <Badge variant="magic" size="sm" className="px-1 py-0 text-[9px]">
                      {combatantEffects.length}
                    </Badge>
                  )}
                </Button>

                <div
                  className="inline-flex shrink-0 items-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Select
                    value={combatant.size || 'Medium'}
                    onChange={(e) => {
                      const newSize = e.target.value as CreatureSize;
                      updateCombatant(combatant.id, {
                        size: newSize,
                        tokenScale: CREATURE_SIZE_SCALE[newSize] || 1.0,
                      });
                    }}
                    options={SIZE_GRID_OPTIONS}
                    title={t('combat.sizeGridTooltip')}
                    className="h-5 w-14 px-1 py-0 font-mono text-[10px] font-semibold text-secondary"
                  />
                </div>

                {combatant.speed && (
                  <span
                    className="min-w-0 max-w-[70px] shrink truncate font-sans leading-tight text-muted sm:max-w-[100px]"
                    title={t('combat.speedTooltip', {
                      speed: formatSpeed(combatant.speed, language),
                    })}
                  >
                    {formatSpeed(combatant.speed, language)}
                  </span>
                )}
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <CombatantHealthControls
              combatant={combatant}
              isDying={isDying}
              deathSaves={deathSaves}
              onRollDeathSave={handleRollDeathSave}
              onDamage={handleDamage}
              onHeal={handleHeal}
              onApplyCustom={handleApplyCustom}
              isHpPopoverOpen={isHpPopoverOpen}
              setIsHpPopoverOpen={setIsHpPopoverOpen}
            />

            {(isActiveTurn || isInspected) && (
              <CombatantConditionToggles
                combatant={combatant}
                roundCounter={roundCounter}
                onToggleReaction={() => toggleReaction(combatant.id)}
                onToggleConcentration={() => toggleConcentration(combatant.id)}
                onAddCondition={(cond) => addCondition(combatant.id, cond)}
              />
            )}
          </div>
        </div>
      </div>

      {isActiveTurn && (
        <CombatantQuickActions
          combatant={combatant}
          onAttack={() => {
            setInspectedCombatantId(combatant.id);
            const actions = combatant.statblock?.actions;
            if (actions && actions.length > 0) {
              const firstAtk =
                actions.find((a: any) => {
                  const details = parseActionDetails(a);
                  return details.attackBonus !== null || details.damageFormula !== null;
                }) || actions[0];
              if (currentTargetId) {
                executeTargetedStrike(combatant.id, currentTargetId, firstAtk);
              } else {
                const actionLabel =
                  language === 'en'
                    ? firstAtk.name_en || firstAtk.name
                    : cleanRussianText(firstAtk.name);
                startTargetingMode(
                  combatant.id,
                  firstAtk,
                  t('combat.selectTargetForAction', { action: actionLabel })
                );
              }
            } else {
              openTargetedAttack(combatant.id);
            }
          }}
          onToggleHpPopover={() => setIsHpPopoverOpen((prev) => !prev)}
          onRollSave={handleQuickSaveRoll}
          onNextTurn={nextTurn}
        />
      )}

      <CombatantConditions
        combatant={combatant}
        onRemoveCondition={(type) => removeCondition(combatant.id, type)}
      />

      {combatantEffects.length > 0 && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1 border-t border-hairline pt-1.5">
          {combatantEffects.map((eff) => (
            <div
              key={eff.id}
              onClick={(e) => {
                e.stopPropagation();
                setIsEffectsModalOpen(true);
              }}
              title={eff.description || eff.name}
              className="inline-flex cursor-pointer"
            >
              <Badge variant="magic" size="sm" className="gap-1 pr-1 font-mono">
                <Sparkles className="h-2.5 w-2.5 shrink-0" />
                <span className="max-w-[110px] truncate font-sans font-semibold">{eff.name}</span>
                {eff.modifiers?.acBonus !== undefined && (
                  <span className="font-bold text-semantic-heal">
                    {eff.modifiers.acBonus > 0
                      ? `+${eff.modifiers.acBonus}`
                      : eff.modifiers.acBonus}{' '}
                    {t('combat.ac')}
                  </span>
                )}
                {eff.aura?.enabled && (
                  <span className="text-accent">
                    {t('combat.auraFt', { ft: eff.aura.radiusFeet })}
                  </span>
                )}
                <span className="text-[9px] text-muted">
                  {eff.durationRounds === 'permanent'
                    ? t('combat.permShort')
                    : `${eff.durationRounds} ${t('combat.roundShortUnit')}`}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeEffectFromCombatant(combatant.id, eff.id);
                  }}
                  title={t('combat.removeEffectTitle')}
                  className="h-4 w-4 rounded-full p-0 text-muted hover:text-primary"
                >
                  <X className="h-2.5 w-2.5" />
                </Button>
              </Badge>
            </div>
          ))}
        </div>
      )}

      <CombatantEffectsModal
        combatant={combatant}
        isOpen={isEffectsModalOpen}
        onClose={() => setIsEffectsModalOpen(false)}
      />
    </div>
  );
});
