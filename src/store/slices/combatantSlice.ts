import { StateCreator } from 'zustand';
import { createDefaultCombatant, CombatLogEntry } from '../../types/combat';
import { DamageComponent, DamageType } from '../../types/dnd5e';
import {
  processDamagePipeline,
  processHealing,
  addTempHp,
  addCondition,
  removeCondition,
  evaluateDeathSave,
} from '../../engine';
import { cleanRussianText, localizeDamageType } from '../../utils/textUtils';
import { t, getCurrentLanguage, getLocalizedName } from '../../i18n';
import { checkHasDefense } from '../../utils/attackParser';

const displayCombatantName = (c: any, fallback?: string): string => {
  if (!c) return fallback || t('combatServices.sliceDefaultCombatant');
  const lang = getCurrentLanguage();
  const raw = getLocalizedName(c, lang) || fallback || t('combatServices.sliceDefaultCombatant');
  return lang === 'en' ? raw : cleanRussianText(raw);
};
import { useMapStore } from '../mapStore';
import { CombatState, CombatantSlice } from './types';
import {
  debouncedAutosave,
  createSnapshot,
  getCombatantConMod,
  defaultInitialCombatants,
} from './sliceUtils';

export const createCombatantSlice: StateCreator<
  CombatState,
  [],
  [],
  CombatantSlice
> = (set, get) => ({
  combatants: defaultInitialCombatants,
  activeEffects: {},
  concentrationAlert: null,

  clearConcentrationAlert: () => set({ concentrationAlert: null }),

  removeConcentration: (id: string) => {
    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            isConcentrating: false,
            concentratingSpell: undefined,
            conditions: (c.conditions || []).filter((cond: any) => {
              const t = String(cond?.type || cond?.name || cond || '').toLowerCase();
              const s = String(cond?.source || '').toLowerCase();
              return !t.includes('concentration') && !t.includes('концентрация') && !s.includes('concentration') && !s.includes('концентрация');
            }),
          };
        }
        return c;
      });
      const newState = { combatants };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
    get().triggerAutosave();
  },

  updateCombatantPosition: (id, x, y) => {
    set((state) => {
      const combatants = state.combatants.map((c) =>
        c.id === id ? { ...c, tokenX: Math.round(x), tokenY: Math.round(y) } : c
      );
      const newState = { combatants };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
    get().broadcastCurrentState();
  },

  autoArrangeCombatantsOnMap: () => {
    const { combatants } = get();
    const cellSize = useMapStore.getState().gridCellSize || 50;
    let playerIdx = 0;
    let enemyIdx = 0;

    const updated = combatants.map((c) => {
      if (c.isPlayer) {
        const x = (playerIdx % 2) * cellSize * 2 + cellSize * 2;
        const y = Math.floor(playerIdx / 2) * cellSize * 2 + cellSize * 3;
        playerIdx++;
        return { ...c, tokenX: Math.round(x), tokenY: Math.round(y) };
      } else {
        const x = (enemyIdx % 3) * cellSize * 2 + cellSize * 8;
        const y = Math.floor(enemyIdx / 3) * cellSize * 2 + cellSize * 3;
        enemyIdx++;
        return { ...c, tokenX: Math.round(x), tokenY: Math.round(y) };
      }
    });

    set({ combatants: updated });
    get().triggerAutosave();
  },

  addCombatant: (data) => {
    set((state) => {
      let candidateX = data.tokenX;
      let candidateY = data.tokenY;

      if (candidateX === undefined || candidateY === undefined) {
        const occupied = new Set(
          state.combatants.map((c) => `${c.tokenX ?? 80},${c.tokenY ?? 80}`)
        );
        let slot = 0;
        while (occupied.has(`${(slot % 4) * 80 + 80},${Math.floor(slot / 4) * 80 + 80}`)) {
          slot++;
        }
        if (candidateX === undefined) candidateX = (slot % 4) * 80 + 80;
        if (candidateY === undefined) candidateY = Math.floor(slot / 4) * 80 + 80;
      }

      const newCombatant = createDefaultCombatant(
        {
          ...data,
          tokenX: candidateX,
          tokenY: candidateY,
        },
        state.combatants.length
      );
      const cName = displayCombatantName(newCombatant);
      const snapshot = createSnapshot(state, t('combatServices.sliceAddedSnap', { name: cName }));
      const combatants = [...state.combatants, newCombatant];
      const activeCombatantId =
        state.activeCombatantId || (combatants.length > 0 ? combatants[0].id : null);
      const inspectedCombatantId = state.inspectedCombatantId || newCombatant.id;
      const addLog: CombatLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: state.roundCounter,
        type: 'custom',
        actorName: cName,
        text: t('combatServices.sliceAddedLog', {
          name: cName,
          init: newCombatant.initiative,
          hp: newCombatant.hp,
          maxHp: newCombatant.maxHp,
        }),
      };
      const newState = {
        combatants,
        activeCombatantId,
        inspectedCombatantId,
        undoStack: [...state.undoStack, snapshot].slice(-30),
        redoStack: [],
        combatLog: [addLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  removeCombatant: (id) => {
    set((state) => {
      const removed = state.combatants.find((c) => c.id === id);
      const remName = displayCombatantName(removed);
      const snapshot = createSnapshot(state, t('combatServices.sliceRemovedSnap', { name: remName }));
      const filtered = state.combatants.filter((c) => c.id !== id);
      let nextIndex = state.currentTurnIndex;
      if (nextIndex >= filtered.length) {
        nextIndex = Math.max(0, filtered.length - 1);
      }
      const activeCombatantId = filtered[nextIndex]?.id || null;
      const inspectedCombatantId =
        state.inspectedCombatantId === id ? activeCombatantId : state.inspectedCombatantId;
      const remLog: CombatLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: state.roundCounter,
        type: 'custom',
        text: t('combatServices.sliceRemovedLog', { name: remName }),
      };
      const nextActiveEffects = { ...state.activeEffects };
      delete nextActiveEffects[id];
      const newState = {
        combatants: filtered,
        activeEffects: nextActiveEffects,
        currentTurnIndex: nextIndex,
        activeCombatantId,
        inspectedCombatantId,
        undoStack: [...state.undoStack, snapshot].slice(-30),
        redoStack: [],
        combatLog: [remLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  updateCombatant: (id, updates) => {
    set((state) => {
      const combatants = state.combatants.map((c) => (c.id === id ? { ...c, ...updates } : c));
      const newState = { combatants };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  applyDamage: (id, damages, isCritical = false, skipDefenses = false) => {
    const normDamages: DamageComponent[] = typeof damages === 'number'
      ? [{ amount: damages, type: 'slashing' as DamageType }]
      : damages;

    const { combatants, addDiceLog } = get();
    const target = combatants.find((c) => c.id === id);
    if (!target) return;

    const immunities = new Set(target.damageImmunities || []);
    const resistances = new Set(target.damageResistances || []);
    const vulnerabilities = new Set(target.damageVulnerabilities || []);

    if (!skipDefenses) {
      const allTypes: DamageType[] = [
        'acid', 'bludgeoning', 'cold', 'fire', 'force',
        'lightning', 'necrotic', 'piercing', 'poison',
        'psychic', 'radiant', 'slashing', 'thunder',
      ];
      for (const t of allTypes) {
        if (!immunities.has(t) && checkHasDefense(target.statblock?.damage_immunities, t)) {
          immunities.add(t);
        }
        if (!resistances.has(t) && checkHasDefense(target.statblock?.damage_resistances, t)) {
          resistances.add(t);
        }
        if (!vulnerabilities.has(t) && checkHasDefense(target.statblock?.damage_vulnerabilities, t)) {
          vulnerabilities.add(t);
        }
      }
    }

    const result = processDamagePipeline(
      normDamages,
      {
        hp: target.hp,
        maxHp: target.maxHp,
        tempHp: target.tempHp,
        isDying: target.isDying,
        isDead: target.isDead,
        deathSaveFailures: target.deathSaves?.failures ?? 0,
        defenses: {
          damageImmunities: Array.from(immunities),
          damageResistances: Array.from(resistances),
          damageVulnerabilities: Array.from(vulnerabilities),
        },
      },
      { isCritical, skipDefenses }
    );

    const updatedDeathSaves = {
      successes: result.newHp > 0 ? 0 : (target.deathSaves?.successes ?? 0),
      failures: result.newDeathSaveFailures,
    };

    const targetName = displayCombatantName(target);
    const dmgAmount = result.totalEffectiveDamage > 0
      ? result.totalEffectiveDamage
      : (typeof damages === 'number' ? damages : normDamages.reduce((sum, d) => sum + d.amount, 0));

    // Check if target has concentration
    const hasConcCondition = Array.isArray(target.conditions) && target.conditions.some((c: any) => {
      const t = String(c?.type || c?.name || c || '').toLowerCase();
      const s = String(c?.source || '').toLowerCase();
      return t.includes('concentration') || t.includes('концентрация') || s.includes('concentration') || s.includes('концентрация');
    });
    const isTargetConcentrating = Boolean(target.isConcentrating) || hasConcCondition;

    let nextAlert = get().concentrationAlert;
    if (isTargetConcentrating && dmgAmount > 0) {
      const dc = Math.max(10, Math.floor(dmgAmount / 2));
      const conMod = getCombatantConMod(target);

      nextAlert = {
        combatantId: target.id,
        combatantName: targetName,
        damage: dmgAmount,
        dc,
        conMod,
      };

      // Add prominent entry into diceHistory / combat log
      addDiceLog({
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        combatantName: targetName,
        actionName: t('combatServices.sliceConcCheckTitle'),
        note: t('combatServices.sliceConcCheckNote', { name: targetName, damage: dmgAmount, dc }),
        concentrationPrompt: {
          dc,
          targetId: target.id,
        },
      });
    }

    // If target took damage while concentrating, concentration is broken if knocked out
    let finalIsConcentrating = target.isConcentrating;
    if (result.totalEffectiveDamage > 0 && target.hp > 0 && result.newHp <= 0) {
      finalIsConcentrating = false; // incapacitated / knocked out breaks concentration
    }

    const snapshot = createSnapshot(get(), t('combatServices.sliceDamageSnap', { name: targetName }));
    const nextUndoStack = [...get().undoStack, snapshot].slice(-30);

    const dmgLog: CombatLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      round: get().roundCounter,
      type: isCritical ? 'attack' : 'damage',
      targetName,
      text: t('combatServices.sliceDamageLog', {
        name: targetName,
        damage: dmgAmount,
        hpBefore: target.hp,
        hpAfter: result.newHp,
        maxHp: target.maxHp,
        crit: isCritical ? t('combatServices.sliceCritTag') : '',
      }),
      value: dmgAmount,
      isCritical,
      details: result.components?.map((c) => `${c.effectiveAmount} ${localizeDamageType(c.type)}`).join(', '),
    };

    const statusLogs: CombatLogEntry[] = [];
    if (result.newHp <= 0 && target.hp > 0) {
      statusLogs.push({
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: get().roundCounter,
        type: 'knockout',
        targetName,
        text: t('combatServices.sliceUnconsciousLog', { name: targetName }),
      });
    }
    if (result.isDead && !target.isDead) {
      statusLogs.push({
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: get().roundCounter,
        type: 'death',
        targetName,
        text: t('combatServices.sliceDeadLog', { name: targetName }),
      });
    }

    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            hp: result.newHp,
            tempHp: result.newTempHp,
            isDying: result.isDying,
            isDead: result.isDead,
            deathSaves: updatedDeathSaves,
            isConcentrating: finalIsConcentrating,
            conditions: result.newHp <= 0
              ? (c.conditions || []).filter((cond: any) => {
                  const t = String(cond?.type || cond?.name || cond || '').toLowerCase();
                  const s = String(cond?.source || '').toLowerCase();
                  return !t.includes('concentration') && !t.includes('концентрация') && !s.includes('concentration') && !s.includes('концентрация');
                })
              : c.conditions,
          };
        }
        return c;
      });
      const newState = {
        combatants,
        concentrationAlert: nextAlert,
        undoStack: nextUndoStack,
        redoStack: [],
        combatLog: [...statusLogs, dmgLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  applyHealing: (id, amount) => {
    const { combatants } = get();
    const target = combatants.find((c) => c.id === id);
    if (!target) return;

    const targetName = displayCombatantName(target);
    const snapshot = createSnapshot(get(), t('combatServices.sliceHealSnap', { name: targetName }));
    const nextUndoStack = [...get().undoStack, snapshot].slice(-30);

    const result = processHealing(target.hp, target.maxHp, amount);
    const healLog: CombatLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      round: get().roundCounter,
      type: 'heal',
      targetName,
      text: t('combatServices.sliceHealLog', {
        name: targetName,
        amount,
        hpBefore: target.hp,
        hpAfter: result.newHp,
        maxHp: target.maxHp,
      }),
      value: amount,
    };

    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            hp: result.newHp,
            isDying: result.newHp > 0 ? false : c.isDying,
            isDead: result.newHp > 0 ? false : c.isDead,
            deathSaves: result.newHp > 0 ? { successes: 0, failures: 0 } : c.deathSaves,
          };
        }
        return c;
      });
      const newState = {
        combatants,
        undoStack: nextUndoStack,
        redoStack: [],
        combatLog: [healLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  applyTempHp: (id, amount) => {
    const { combatants } = get();
    const target = combatants.find((c) => c.id === id);
    if (!target) return;
    const targetName = displayCombatantName(target);
    const snapshot = createSnapshot(get(), t('combatServices.sliceTempHpSnap', { name: targetName }));
    const nextUndoStack = [...get().undoStack, snapshot].slice(-30);

    const tempLog: CombatLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      round: get().roundCounter,
      type: 'temp_hp',
      targetName,
      text: t('combatServices.sliceTempHpLog', { name: targetName, amount }),
      value: amount,
    };

    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            tempHp: addTempHp(c.tempHp, amount),
          };
        }
        return c;
      });
      const newState = {
        combatants,
        undoStack: nextUndoStack,
        redoStack: [],
        combatLog: [tempLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  rollDeathSave: (id, customRoll) => {
    const { combatants } = get();
    const target = combatants.find((c) => c.id === id);
    if (!target || !target.isDying || target.isDead) return null;

    const targetName = displayCombatantName(target);
    const snapshot = createSnapshot(get(), t('combatServices.sliceDeathSaveSnap', { name: targetName }));
    const nextUndoStack = [...get().undoStack, snapshot].slice(-30);

    const d20 = customRoll ?? (Math.floor(Math.random() * 20) + 1);
    const result = evaluateDeathSave(target.deathSaves || { successes: 0, failures: 0 }, d20);

    let outcome = '';
    if (result.revived) outcome = t('combatServices.sliceDeathCrit20');
    else if (result.isDead) outcome = t('combatServices.sliceDeath3Fails');
    else if (result.successesAdded > 0) outcome = t('combatServices.sliceDeathSuccess', { d20, count: result.newSuccesses });
    else outcome = t('combatServices.sliceDeathFail', { d20, count: result.newFailures });

    const dsLog: CombatLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      round: get().roundCounter,
      type: 'death_save',
      targetName,
      text: t('combatServices.sliceDeathSaveLog', { name: targetName, d20, outcome }),
      value: d20,
      isCritical: d20 === 20 || d20 === 1,
    };

    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            hp: result.revived ? result.hpGained : c.hp,
            isDying: result.revived ? false : c.isDying,
            isDead: result.isDead,
            deathSaves: {
              successes: result.newSuccesses,
              failures: result.newFailures,
            },
          };
        }
        return c;
      });
      const newState = {
        combatants,
        undoStack: nextUndoStack,
        redoStack: [],
        combatLog: [dsLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });

    return result;
  },

  addCondition: (id, condition) => {
    const { combatants } = get();
    const target = combatants.find((c) => c.id === id);
    if (!target) return;
    const targetName = displayCombatantName(target);
    const snapshot = createSnapshot(get(), t('combatServices.sliceConditionSnap', { type: condition.type, name: targetName }));
    const nextUndoStack = [...get().undoStack, snapshot].slice(-30);

    const condLog: CombatLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      round: get().roundCounter,
      type: 'condition_add',
      targetName,
      text: t('combatServices.sliceConditionAddedLog', { name: targetName, type: condition.type }),
      details: condition.source ? t('combatServices.sliceConditionSource', { source: condition.source }) : undefined,
    };

    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          const { conditions, isDead } = addCondition(c.conditions, condition);
          return {
            ...c,
            conditions,
            isDead: isDead || c.isDead,
          };
        }
        return c;
      });
      const newState = {
        combatants,
        undoStack: nextUndoStack,
        redoStack: [],
        combatLog: [condLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  removeCondition: (id, type) => {
    const { combatants } = get();
    const target = combatants.find((c) => c.id === id);
    if (!target) return;
    const targetName = displayCombatantName(target);
    const snapshot = createSnapshot(get(), t('combatServices.sliceConditionRemoveSnap', { type, name: targetName }));
    const nextUndoStack = [...get().undoStack, snapshot].slice(-30);

    const condLog: CombatLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      round: get().roundCounter,
      type: 'condition_remove',
      targetName,
      text: t('combatServices.sliceConditionRemovedLog', { type, name: targetName }),
    };

    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return {
            ...c,
            conditions: removeCondition(c.conditions, type),
          };
        }
        return c;
      });
      const newState = {
        combatants,
        undoStack: nextUndoStack,
        redoStack: [],
        combatLog: [condLog, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  spendLegendaryAction: (id, count = 1) => {
    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id && c.legendaryActions.max > 0) {
          const nextVal = Math.max(0, c.legendaryActions.current - count);
          return {
            ...c,
            legendaryActions: { ...c.legendaryActions, current: nextVal },
          };
        }
        return c;
      });
      const newState = { combatants };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  toggleReaction: (id) => {
    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          return { ...c, reactionUsed: !c.reactionUsed };
        }
        return c;
      });
      const newState = { combatants };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  toggleConcentration: (id, spellName) => {
    set((state) => {
      const combatants = state.combatants.map((c) => {
        if (c.id === id) {
          const nextVal = !c.isConcentrating;
          return {
            ...c,
            isConcentrating: nextVal,
            concentratingSpell: nextVal ? spellName || c.concentratingSpell : undefined,
          };
        }
        return c;
      });
      const newState = { combatants };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  addEffectToCombatant: (combatantId, effect) => {
    set((state) => {
      const combatant = state.combatants.find((c) => c.id === combatantId);
      const cName = displayCombatantName(combatant);
      const snapshot = createSnapshot(state, t('combatServices.sliceEffectApplySnap', { effect: effect.name, name: cName }));
      const currentList = state.activeEffects[combatantId] || [];
      const updatedList = [...currentList, effect];
      const nextActiveEffects = {
        ...state.activeEffects,
        [combatantId]: updatedList,
      };

      const durText = effect.durationRounds === 'permanent'
        ? t('combatServices.sliceEffectPermanent')
        : t('combatServices.sliceEffectRounds', { rounds: effect.durationRounds });

      const logEntry: CombatLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: state.roundCounter,
        type: 'custom',
        actorName: cName,
        text: t('combatServices.sliceEffectApplyLog', { effect: effect.name, name: cName, duration: durText }),
      };

      const newState = {
        activeEffects: nextActiveEffects,
        undoStack: [...state.undoStack, snapshot].slice(-30),
        redoStack: [],
        combatLog: [logEntry, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  removeEffectFromCombatant: (combatantId, effectId) => {
    set((state) => {
      const combatant = state.combatants.find((c) => c.id === combatantId);
      const cName = displayCombatantName(combatant);
      const currentList = state.activeEffects[combatantId] || [];
      const removedEffect = currentList.find((e) => e.id === effectId);
      const updatedList = currentList.filter((e) => e.id !== effectId);
      const effName = removedEffect?.name || t('combatServices.sliceEffectDefaultName');
      const snapshot = createSnapshot(state, t('combatServices.sliceEffectRemoveSnap', { effect: removedEffect?.name || '', name: cName }));
      const nextActiveEffects = {
        ...state.activeEffects,
        [combatantId]: updatedList,
      };

      const logEntry: CombatLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: state.roundCounter,
        type: 'custom',
        actorName: cName,
        text: t('combatServices.sliceEffectRemoveLog', { effect: effName, name: cName }),
      };

      const newState = {
        activeEffects: nextActiveEffects,
        undoStack: [...state.undoStack, snapshot].slice(-30),
        redoStack: [],
        combatLog: [logEntry, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },

  clearCombatantEffects: (combatantId) => {
    set((state) => {
      const combatant = state.combatants.find((c) => c.id === combatantId);
      const cName = displayCombatantName(combatant);
      const snapshot = createSnapshot(state, t('combatServices.sliceEffectClearSnap', { name: cName }));
      const nextActiveEffects = {
        ...state.activeEffects,
        [combatantId]: [],
      };

      const logEntry: CombatLogEntry = {
        id: crypto.randomUUID(),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        round: state.roundCounter,
        type: 'custom',
        actorName: cName,
        text: t('combatServices.sliceEffectClearLog', { name: cName }),
      };

      const newState = {
        activeEffects: nextActiveEffects,
        undoStack: [...state.undoStack, snapshot].slice(-30),
        redoStack: [],
        combatLog: [logEntry, ...state.combatLog].slice(0, 300),
      };
      debouncedAutosave({ ...state, ...newState });
      return newState;
    });
  },
});
