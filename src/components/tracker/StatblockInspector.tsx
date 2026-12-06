import React from 'react';
import clsx from 'clsx';
import { Shield, X, Sparkles } from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { broadcastService } from '../../services/broadcastService';
import { audioService } from '../../services/audioService';
import { useDice3dStore } from '../../store/dice3dStore';
import { useDiceAnimationStore } from '../../store/diceAnimationStore';
import {
  cleanRussianText,
  cleanEnglishText,
  localizeStat,
  localizeTraitName,
  extractEnglishParenthetical,
} from '../../utils/textUtils';
import { useTranslation } from '../../i18n';
import { PlayerActionResultPanel } from './PlayerActionResultPanel';
import { dbService } from '../../services/dbService';
import { ParsedSpell } from '../../types/database';
import { CreatureSize, CREATURE_SIZE_SCALE } from '../../types/dnd5e';
import { Badge, Button, Card, EmptyState, SectionHeader } from '../ui';
import {
  StatblockHeader,
  StatblockSurvival,
  StatblockAbilities,
  StatblockSavingThrows,
  StatblockDefenses,
  StatblockActions,
  StatblockSpells,
  CombatDiceLog,
  SpellDetailsModal,
  renderTextWithSpellBadges,
  AbilityStat,
  SaveStat,
} from './statblock';

export function TaperedRule({ className }: { className?: string }) {
  return (
    <div className={clsx('my-2 border-t border-hairline', className)} />
  );
}

export function StatblockInspector() {
  const {
    combatants,
    inspectedCombatantId,
    diceLog,
    clearDiceLog,
    openTargetedAttack,
    currentTargetId,
    setCurrentTargetId,
    startTargetingMode,
    cancelTargetingMode,
    executeTargetedStrike,
    executeMultiattackSeries,
    attackAdvantageMode,
    setAttackAdvantageMode,
    toggleConcentration,
    addCondition,
    updateCombatant,
    addDiceLog,
  } = useCombatStore();
  const { t, language } = useTranslation();

  const combatant = combatants.find((c) => c.id === inspectedCombatantId) || null;
  const currentTarget = combatants.find((c) => c.id === currentTargetId) || null;
  const sb = combatant?.statblock;

  const [activeTargetingActionKey, setActiveTargetingActionKey] = React.useState<string | null>(
    null
  );

  interface RollToast {
    id: string;
    title: string;
    details: string;
    total: number;
    isNat20?: boolean;
    isNat1?: boolean;
  }
  const [activeRollToast, setActiveRollToast] = React.useState<RollToast | null>(null);

  React.useEffect(() => {
    if (!activeRollToast) return;
    const timer = setTimeout(() => {
      setActiveRollToast(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [activeRollToast]);

  const [inspectedSpell, setInspectedSpell] = React.useState<ParsedSpell | null>(null);
  const [, setIsLoadingSpell] = React.useState(false);

  const handleInspectSpell = async (spellName: string) => {
    setIsLoadingSpell(true);
    try {
      const results = await dbService.searchSpells(spellName, undefined, undefined, 5);
      if (results && results.length > 0) {
        const match =
          results.find(
            (s) =>
              s.name_ru?.toLowerCase() === spellName.toLowerCase() ||
              s.name_en?.toLowerCase() === spellName.toLowerCase()
          ) || results[0];
        setInspectedSpell(match);
      } else {
        setInspectedSpell({
          id: `spell-${spellName}`,
          name_ru: spellName,
          name_en: spellName,
          level: 1,
          school: 'Evocation',
          school_ru: 'Evocation',
          casting_time: t('statblock.fallbackSpellTime'),
          range: t('statblock.fallbackSpellRange'),
          duration: t('statblock.fallbackSpellDuration'),
          description_ru: t('statblock.fallbackSpellDesc'),
          description_en: t('statblock.fallbackSpellDesc'),
        } as any);
      }
    } catch (err) {
      console.warn('Error searching spell:', err);
    } finally {
      setIsLoadingSpell(false);
    }
  };

  const livingTargets = React.useMemo(() => {
    if (!combatant) return [];
    return combatants
      .filter((c) => c.id !== combatant.id && !c.isDead && c.hp > 0)
      .sort((a, b) => {
        const aEnemy = combatant.isPlayer ? !a.isPlayer : a.isPlayer;
        const bEnemy = combatant.isPlayer ? !b.isPlayer : b.isPlayer;
        if (aEnemy && !bEnemy) return -1;
        if (!aEnemy && bEnemy) return 1;
        if (a.id === currentTargetId) return -1;
        if (b.id === currentTargetId) return 1;
        return 0;
      });
  }, [combatants, combatant, currentTargetId]);

  const handleToggleTargetPicker = (actionKey: string, action: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!combatant) return;

    if (activeTargetingActionKey === actionKey) {
      setActiveTargetingActionKey(null);
      cancelTargetingMode();
    } else {
      setActiveTargetingActionKey(actionKey);
      const actionTitle =
        language === 'en'
          ? action?.name_en || action?.name || t('combatServices.sliceDefaultAction')
          : cleanRussianText(action?.name || t('combatServices.sliceDefaultAction'));
      startTargetingMode(
        combatant.id,
        action,
        t('combat.selectTargetForAction', { action: actionTitle })
      );
    }
  };

  const handleSelectInlineTarget = (targetId: string, action: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!combatant) return;

    if (action?._isMultiattack) {
      executeMultiattackSeries(combatant.id, targetId);
    } else {
      executeTargetedStrike(combatant.id, targetId, action, attackAdvantageMode);
    }

    setActiveTargetingActionKey(null);
    cancelTargetingMode();
  };

  const handlePerformAttack = (
    action: any,
    actionKey: string = 'action-default',
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    if (!combatant) return;

    if (currentTargetId) {
      executeTargetedStrike(combatant.id, currentTargetId, action, attackAdvantageMode);
    } else {
      handleToggleTargetPicker(actionKey, action, e);
    }
  };

  const executeActionRoll = (
    action: any,
    actionKey: string = 'action-default',
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    if (!combatant) return;
    handlePerformAttack(action, actionKey, e);
  };

  const stats: AbilityStat[] = React.useMemo(
    () => [
      {
        label: localizeStat('str', false, language),
        key: 'str',
        fullRu: localizeStat('str', true, language),
        score: sb?.str ?? 10,
      },
      {
        label: localizeStat('dex', false, language),
        key: 'dex',
        fullRu: localizeStat('dex', true, language),
        score: sb?.dex ?? 10,
      },
      {
        label: localizeStat('con', false, language),
        key: 'con',
        fullRu: localizeStat('con', true, language),
        score: sb?.con ?? 10,
      },
      {
        label: localizeStat('intellect', false, language),
        key: 'intellect',
        fullRu: localizeStat('intellect', true, language),
        score: sb?.intellect ?? 10,
      },
      {
        label: localizeStat('wis', false, language),
        key: 'wis',
        fullRu: localizeStat('wis', true, language),
        score: sb?.wis ?? 10,
      },
      {
        label: localizeStat('cha', false, language),
        key: 'cha',
        fullRu: localizeStat('cha', true, language),
        score: sb?.cha ?? 10,
      },
    ],
    [sb, language]
  );

  const allSaves: SaveStat[] = React.useMemo(() => {
    return stats.map((st) => {
      const explicitSave =
        sb?.saves?.[st.key.toUpperCase()] ??
        sb?.saves?.[st.key] ??
        sb?.saves?.[st.label] ??
        sb?.saves?.[st.label.toUpperCase()] ??
        (st.key === 'str'
          ? sb?.saves?.['STR'] ?? sb?.saves?.['str'] ?? sb?.saves?.['СИЛ'] ?? sb?.saves?.['сил']
          : st.key === 'dex'
          ? sb?.saves?.['DEX'] ?? sb?.saves?.['dex'] ?? sb?.saves?.['ЛОВ'] ?? sb?.saves?.['лов']
          : st.key === 'con'
          ? sb?.saves?.['CON'] ?? sb?.saves?.['con'] ?? sb?.saves?.['ТЕЛ'] ?? sb?.saves?.['тел']
          : st.key === 'intellect' || st.key === 'int'
          ? sb?.saves?.['INT'] ??
            sb?.saves?.['int'] ??
            sb?.saves?.['ИНТ'] ??
            sb?.saves?.['инт'] ??
            sb?.saves?.['intellect']
          : st.key === 'wis'
          ? sb?.saves?.['WIS'] ??
            sb?.saves?.['wis'] ??
            sb?.saves?.['МДР'] ??
            sb?.saves?.['мдр'] ??
            sb?.saves?.['МУД'] ??
            sb?.saves?.['муд']
          : st.key === 'cha'
          ? sb?.saves?.['CHA'] ?? sb?.saves?.['cha'] ?? sb?.saves?.['ХАР'] ?? sb?.saves?.['хар']
          : undefined);
      const mod = Math.floor((st.score - 10) / 2);
      const bonus = explicitSave !== undefined ? Number(explicitSave) : mod;
      const isProficient = explicitSave !== undefined;
      return {
        stat: st.key,
        nameRu: st.label,
        fullName: st.fullRu,
        bonus,
        isProficient,
      };
    });
  }, [sb, stats]);

  const handleRollAbilityScore = (st: AbilityStat) => {
    if (!combatant) return;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const mod = Math.floor((st.score - 10) / 2);
    const total = d20 + mod;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const isSecret = useDice3dStore.getState().isSecretRoll;
    const is3d = useDice3dStore.getState().is3dEnabled;

    audioService.playDiceRoll();

    const rollerName =
      (language === 'en'
        ? combatant.name || combatant.nameRu
        : cleanRussianText(combatant.nameRu || combatant.name)) || '';

    const modText = mod >= 0 ? `+${mod}` : `${mod}`;
    const baseCheck = `${t('statblock.checkLabel')}: ${st.fullRu} (${st.label})`;
    const checkActionName = isSecret
      ? t('combatServices.sliceSecretPrefix', { name: baseCheck })
      : baseCheck;
    const critTag = isNat20
      ? t('statblock.crit20Tag')
      : isNat1
      ? t('statblock.fumble1Tag')
      : '';
    const rollTitle = t('statblock.checkToastTitle', { roller: rollerName, ability: st.fullRu });

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: isSecret
        ? t('combatServices.sliceSecretPrefix', { name: rollerName })
        : rollerName,
      actionName: checkActionName,
      attackRoll: {
        d20,
        modifier: mod,
        total,
        isNat20,
        isNat1,
      },
      note: t('statblock.checkLogNote', {
        ability: st.fullRu,
        d20,
        mod: modText,
        total,
        crit: critTag,
      }),
    });

    useDiceAnimationStore.getState().triggerRoll({
      title: rollTitle,
      subtitle: t('statblock.abilitySubtitle', { short: st.label }),
      sides: 20,
      r1: d20,
      kept: d20,
      modifier: mod,
      total,
      mode: 'normal',
      isNat20,
      isNat1,
      rollerName,
    });

    if (is3d) {
      useDice3dStore.getState().rollDice3d({
        dice: [{ sides: 20, result: d20 }],
        title: rollTitle,
        total,
        isSecret,
      });
    }

    if (!isSecret) {
      broadcastService.send({
        type: 'BROADCAST_ROLL',
        payload: {
          id: crypto.randomUUID(),
          title: rollTitle,
          formula: `1d20 ${mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`}`,
          resultDisplay: `${total} [d20: ${d20}]`,
          total,
          isCritical: isNat20,
          isCriticalMiss: isNat1,
          timestamp: Date.now(),
          dice3d: [{ sides: 20, result: d20 }],
        },
      });
    }

    setActiveRollToast({
      id: crypto.randomUUID(),
      title: t('statblock.checkSummaryTitle', { ability: st.fullRu }),
      details: `1d20 (${d20}) ${mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`} = ${total}`,
      total,
      isNat20,
      isNat1,
    });
  };

  const handleRollSavingThrow = (
    _saveStat: string,
    saveNameRu: string,
    saveBonus: number,
    fullName: string
  ) => {
    if (!combatant) return;
    const d20 = Math.floor(Math.random() * 20) + 1;
    const total = d20 + saveBonus;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const isSecret = useDice3dStore.getState().isSecretRoll;
    const is3d = useDice3dStore.getState().is3dEnabled;

    audioService.playDiceRoll();

    const rollerName =
      (language === 'en'
        ? combatant.name || combatant.nameRu
        : cleanRussianText(combatant.nameRu || combatant.name)) || '';

    const modText = saveBonus >= 0 ? `+${saveBonus}` : `${saveBonus}`;
    const baseSave = `${t('statblock.saveThrow')}: ${fullName} (${saveNameRu})`;
    const saveActionName = isSecret
      ? t('combatServices.sliceSecretPrefix', { name: baseSave })
      : baseSave;
    const critTag = isNat20
      ? t('statblock.crit20Tag')
      : isNat1
      ? t('statblock.fumble1Tag')
      : '';
    const saveToastTitle = t('statblock.saveToastTitle', { roller: rollerName, ability: fullName });

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: isSecret
        ? t('combatServices.sliceSecretPrefix', { name: rollerName })
        : rollerName,
      actionName: saveActionName,
      attackRoll: {
        d20,
        modifier: saveBonus,
        total,
        isNat20,
        isNat1,
      },
      note: t('statblock.saveLogNote', {
        ability: fullName,
        d20,
        mod: modText,
        total,
        crit: critTag,
      }),
    });

    useDiceAnimationStore.getState().triggerRoll({
      title: saveToastTitle,
      subtitle: t('statblock.saveSubtitle', { short: saveNameRu }),
      sides: 20,
      r1: d20,
      kept: d20,
      modifier: saveBonus,
      total,
      mode: 'normal',
      isNat20,
      isNat1,
      rollerName,
    });

    if (is3d) {
      useDice3dStore.getState().rollDice3d({
        dice: [{ sides: 20, result: d20 }],
        title: saveToastTitle,
        total,
        isSecret,
      });
    }

    if (!isSecret) {
      broadcastService.send({
        type: 'BROADCAST_ROLL',
        payload: {
          id: crypto.randomUUID(),
          title: saveToastTitle,
          formula: `1d20 ${saveBonus >= 0 ? `+ ${saveBonus}` : `- ${Math.abs(saveBonus)}`}`,
          resultDisplay: `${total} [d20: ${d20}]`,
          total,
          isCritical: isNat20,
          isCriticalMiss: isNat1,
          timestamp: Date.now(),
          dice3d: [{ sides: 20, result: d20 }],
        },
      });
    }

    setActiveRollToast({
      id: crypto.randomUUID(),
      title: t('statblock.saveSummaryTitle', { ability: fullName }),
      details: `1d20 (${d20}) ${saveBonus >= 0 ? `+ ${saveBonus}` : `- ${Math.abs(saveBonus)}`} = ${total}`,
      total,
      isNat20,
      isNat1,
    });
  };

  const spellSlotsData: Record<number, { max: number; used: number }> | null = React.useMemo(() => {
    if (!combatant) return null;
    if (combatant.spellSlots && Object.keys(combatant.spellSlots).length > 0) {
      return combatant.spellSlots;
    }
    if (combatant.isPlayer) {
      const pMember = usePartyStore
        .getState()
        .members.find(
          (m) => m.name.toLowerCase() === (combatant.nameRu || combatant.name).toLowerCase()
        );
      if (pMember?.spellSlots) {
        return pMember.spellSlots;
      }
    }
    if (sb?.spells && sb.spells.length > 0) {
      const slots: Record<number, { max: number; used: number }> = {};
      const traitText = sb.traits?.map((tr) => `${tr.name} ${tr.desc}`).join(' ') || '';
      for (let lvl = 1; lvl <= 9; lvl++) {
        const regex = new RegExp(`${lvl}\\s*(?:круг|уровень|level)[^:]*:\\s*(\\d+)\\s*(?:яче|slot)`, 'i');
        const match = traitText.match(regex);
        if (match) {
          slots[lvl] = { max: parseInt(match[1], 10), used: 0 };
        }
      }
      if (Object.keys(slots).length > 0) return slots;
      const maxSpellLvl = Math.max(
        ...sb.spells.map((s: any) => (typeof s === 'object' ? s.level || 0 : 0)),
        0
      );
      if (maxSpellLvl > 0) {
        for (let l = 1; l <= Math.min(maxSpellLvl, 9); l++) {
          slots[l] = { max: l === 1 ? 4 : l <= 3 ? 3 : l <= 5 ? 2 : 1, used: 0 };
        }
        return slots;
      }
    }
    return null;
  }, [combatant, sb]);

  const handleToggleSpellSlot = (level: number, slotIndex: number) => {
    if (!combatant) return;
    const currentSlots = spellSlotsData ? { ...spellSlotsData } : {};
    const levelSlot = currentSlots[level] || { max: 1, used: 0 };
    const newUsed = slotIndex < levelSlot.used ? slotIndex : slotIndex + 1;
    currentSlots[level] = {
      ...levelSlot,
      used: Math.max(0, Math.min(levelSlot.max, newUsed)),
    };
    updateCombatant(combatant.id, { spellSlots: currentSlots });
    audioService.playSfx('magic');
  };

  const handleRestoreAllSpellSlots = () => {
    if (!combatant || !spellSlotsData) return;
    const restored: Record<number, { max: number; used: number }> = {};
    Object.entries(spellSlotsData).forEach(([lvl, data]) => {
      restored[Number(lvl)] = { ...data, used: 0 };
    });
    updateCombatant(combatant.id, { spellSlots: restored });
    audioService.playSfx('magic');
  };

  const executeMultiattack = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!combatant || !sb?.actions) return;

    const multiattackAction = sb?.actions?.find((a: any) =>
      /мультиатака|multiattack/i.test(a.name)
    );
    if (!multiattackAction) return;

    if (currentTargetId) {
      executeMultiattackSeries(combatant.id, currentTargetId);
    } else {
      const multiattackActionRef = {
        ...multiattackAction,
        _isMultiattack: true,
        name: t('statblock.multiattackSeriesName', { count: 1 }),
      };
      handleToggleTargetPicker('multiattack', multiattackActionRef, e);
    }
  };

  if (!combatant) {
    return (
      <aside className="flex h-full w-full shrink-0 flex-col items-center justify-center overflow-y-auto bg-surface p-6 text-center select-none">
        <EmptyState
          icon={<Shield className="h-8 w-8 text-accent" />}
          title={t('statblock.emptyTitle')}
          description={t('statblock.emptyDesc')}
        />
      </aside>
    );
  }

  return (
    <aside className="relative flex h-full w-full shrink-0 flex-col overflow-hidden bg-surface select-none">
      {activeRollToast && (
        <Card
          variant="elevated"
          className="absolute top-3 right-3 left-3 z-50 flex items-center justify-between gap-3 border-border-accent p-3 shadow-panel"
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={clsx(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold tabular-nums',
                activeRollToast.isNat20
                  ? 'border-semantic-heal bg-semantic-heal/15 text-semantic-heal'
                  : activeRollToast.isNat1
                  ? 'border-semantic-damage bg-semantic-damage/15 text-semantic-damage'
                  : 'border-border-accent bg-elevated text-accent'
              )}
            >
              {activeRollToast.total}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                <span className="truncate">{activeRollToast.title}</span>
                {activeRollToast.isNat20 && (
                  <Badge variant="heal" size="sm" className="font-bold uppercase">
                    {t('statblock.critExclaim')}
                  </Badge>
                )}
                {activeRollToast.isNat1 && (
                  <Badge variant="damage" size="sm" className="font-bold uppercase">
                    {t('statblock.fumbleExclaim')}
                  </Badge>
                )}
              </div>
              <div className="mt-0.5 truncate font-mono text-xs tabular-nums text-muted">
                {activeRollToast.details}
              </div>
            </div>
          </div>
          <Button
            variant="icon"
            size="xs"
            onClick={() => setActiveRollToast(null)}
            title={t('statblock.closeNotification')}
          >
            <X className="h-4 w-4" />
          </Button>
        </Card>
      )}

      {/* Calm Typographic Header */}
      <div className="shrink-0 border-b border-hairline bg-surface p-3.5 pr-11">
        <StatblockHeader
          combatant={combatant}
          currentTarget={currentTarget}
          onClearTarget={() => setCurrentTargetId(null)}
          onPerformAttack={handlePerformAttack}
          onOpenTargetedAttack={openTargetedAttack}
          onShowcase={() => {
            broadcastService.send({
              type: 'BROADCAST_NPC_SHOWCASE',
              payload: {
                id: combatant.id,
                name: combatant.nameRu || combatant.name,
                nameRu: combatant.nameRu,
                avatarUrl: combatant.tokenUrl,
                creatureType: combatant.creatureType,
                notes: combatant.statblock?.senses || combatant.speed,
                timestamp: Date.now(),
              },
            });
          }}
          onUpdateSize={(size: CreatureSize) => {
            updateCombatant(combatant.id, {
              size,
              tokenScale: CREATURE_SIZE_SCALE[size] || 1.0,
            });
          }}
        />

        <StatblockSurvival combatant={combatant} />

        <StatblockAbilities
          stats={stats}
          onRollAbilityScore={handleRollAbilityScore}
          variant="grid"
        />
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden p-3 pb-16 text-xs select-none">
        <Card variant="surface" className="space-y-2.5 p-3 text-xs">
          <StatblockSavingThrows
            saves={allSaves}
            onRollSavingThrow={handleRollSavingThrow}
          />
          <StatblockDefenses combatant={combatant} />
        </Card>

        {combatant.isPlayer ? (
          <PlayerActionResultPanel player={combatant} />
        ) : (
          <>
            {sb?.traits && sb.traits.length > 0 && (
              <Card variant="surface" className="space-y-2.5 p-3.5">
                <SectionHeader
                  title={t('statblock.traitsUpper')}
                  icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
                />
                <div className="space-y-2.5">
                  {sb.traits.map((trait: any, i: number) => {
                    const traitTitle =
                      language === 'en'
                        ? trait.name_en ||
                          extractEnglishParenthetical(trait.name) ||
                          localizeTraitName(trait.name, 'en') ||
                          trait.name
                        : cleanRussianText(trait.name);
                    const traitDesc =
                      language === 'en'
                        ? trait.desc_en || cleanEnglishText(trait.desc)
                        : cleanRussianText(trait.desc);
                    return (
                      <div
                        key={i}
                        className="text-xs leading-relaxed text-secondary break-words [overflow-wrap:anywhere]"
                      >
                        <span className="font-bold tracking-wide text-primary">{traitTitle}: </span>
                        <span>{renderTextWithSpellBadges(traitDesc, handleInspectSpell)}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            <StatblockSpells
              combatant={combatant}
              spellSlotsData={spellSlotsData}
              onInspectSpell={handleInspectSpell}
              onToggleSpellSlot={handleToggleSpellSlot}
              onRestoreAllSpellSlots={handleRestoreAllSpellSlots}
            />

            <StatblockActions
              combatant={combatant}
              currentTarget={currentTarget}
              livingTargets={livingTargets}
              activeTargetingActionKey={activeTargetingActionKey}
              attackAdvantageMode={attackAdvantageMode}
              setAttackAdvantageMode={setAttackAdvantageMode}
              onPerformAttack={handlePerformAttack}
              onExecuteActionRoll={executeActionRoll}
              onExecuteMultiattack={executeMultiattack}
              onSelectInlineTarget={handleSelectInlineTarget}
              onCloseInlineTargetPicker={() => {
                setActiveTargetingActionKey(null);
                cancelTargetingMode();
              }}
              onInspectSpell={handleInspectSpell}
            />
          </>
        )}
      </div>

      <CombatDiceLog
        diceLog={diceLog}
        onClearLog={clearDiceLog}
        onToggleConcentration={toggleConcentration}
        onAddCondition={(targetId, cond) => addCondition(targetId, cond as any)}
      />

      <SpellDetailsModal spell={inspectedSpell} onClose={() => setInspectedSpell(null)} />
    </aside>
  );
}
