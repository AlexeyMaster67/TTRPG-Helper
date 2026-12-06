import { useState, useMemo, useEffect } from 'react';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { useDice3dStore } from '../../store/dice3dStore';
import { useDiceAnimationStore } from '../../store/diceAnimationStore';
import { DamageType, RollMode } from '../../types/dnd5e';
import { rollD20, rollDiceFormula } from '../../engine/rolls';
import { broadcastService } from '../../services/broadcastService';
import { Crosshair, Send, Zap, Swords, Dices, Sparkles } from 'lucide-react';
import { cleanRussianText, localizeDamageType } from '../../utils/textUtils';
import { getLocalizedName, useTranslation } from '../../i18n';
import {
  parseActionDetails,
  parseMultiattackPlan,
  computeDamageWithDefenses,
  parseSaveDetails,
  getCombatantSaveModifier,
  AbilityKey,
  SaveOutcome,
  ABILITY_LABELS,
} from '../../utils/attackParser';
import { Modal, Tabs, Switch, Button, Badge } from '../ui';
import {
  TargetSelector,
  DamagePreview,
  MultiattackStepLog,
  SingleAttackView,
  MultiattackView,
  SaveAoeView,
} from './targeted';

type ResolutionTab = 'single' | 'multiattack' | 'save_aoe';

function formatFormulaBreakdown(dmg: {
  formula: string;
  rolls: { count: number; sides: number; values: number[] }[];
  modifier: number;
  total: number;
}): string {
  const diceParts = dmg.rolls.flatMap((r) => r.values).join(' + ');
  const modPart = dmg.modifier > 0 ? ` + ${dmg.modifier}` : dmg.modifier < 0 ? ` - ${Math.abs(dmg.modifier)}` : '';
  return `${diceParts || dmg.total}${modPart} = ${dmg.total}`;
}

export function TargetedAttackModal() {
  const { t, language } = useTranslation();

  const {
    combatants,
    targetedAttackModalOpen,
    targetedAttackAttackerId,
    targetedAttackActionName,
    closeTargetedAttack,
    applyDamage,
    addDiceLog,
  } = useCombatStore();

  const attacker = combatants.find((c) => c.id === targetedAttackAttackerId) || combatants[0];

  const availableTargets = useMemo(() => {
    return combatants.filter((c) => c.id !== attacker?.id && !c.isDead);
  }, [combatants, attacker]);

  const defaultTargetId = useMemo(() => {
    if (!attacker) return '';
    const enemy = availableTargets.find((item) => (attacker.isPlayer ? !item.isPlayer : item.isPlayer));
    return enemy ? enemy.id : availableTargets[0]?.id || '';
  }, [availableTargets, attacker]);

  const [selectedTargetId, setSelectedTargetId] = useState<string>(defaultTargetId);
  const [isAoEMode, setIsAoEMode] = useState(false);
  const [selectedAoETargetIds, setSelectedAoETargetIds] = useState<string[]>([]);
  const [cover, setCover] = useState<'none' | 'half' | 'threeQuarters' | 'total'>('none');

  const [activeTab, setActiveTab] = useState<ResolutionTab>('single');

  const [saveAbility, setSaveAbility] = useState<AbilityKey>('dex');
  const [saveDc, setSaveDc] = useState<number>(15);
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome>('half');
  const [saveDamageFormula, setSaveDamageFormula] = useState<string>('8d6');
  const [saveDamageType, setSaveDamageType] = useState<DamageType>('fire');

  const [rollMode, setRollMode] = useState<'digital' | 'physical'>('digital');
  const [advMode, setAdvMode] = useState<RollMode>('normal');

  const [actionMode, setActionMode] = useState<'action' | 'custom'>('action');
  const [selectedActionIndex, setSelectedActionIndex] = useState<number>(0);

  const [customName, setCustomName] = useState('');
  const [customToHit, setCustomToHit] = useState(5);
  const [customFormula, setCustomFormula] = useState('1d8+3');
  const [customDamageType, setCustomDamageType] = useState<DamageType>('slashing');

  const [physicalD20, setPhysicalD20] = useState('');
  const [physicalRawDamage, setPhysicalRawDamage] = useState('');
  const [physicalTotalOverride, setPhysicalTotalOverride] = useState('');
  const [physicalDamageType, setPhysicalDamageType] = useState<DamageType>('slashing');

  const [hasCalculated, setHasCalculated] = useState(false);
  const [isHit, setIsHit] = useState(false);
  const [isCrit, setIsCrit] = useState(false);
  const [hitOutcomeText, setHitOutcomeText] = useState('');
  const [damageDetailText, setDamageDetailText] = useState('');
  const [defenseNoticeText, setDefenseNoticeText] = useState('');
  const [finalCalculatedDamage, setFinalCalculatedDamage] = useState(0);
  const [multiattackLogs, setMultiattackLogs] = useState<MultiattackStepLog[]>([]);
  const [concentrationCheckDc, setConcentrationCheckDc] = useState<number | null>(null);

  const [broadcastToPlayers, setBroadcastToPlayers] = useState(true);

  useEffect(() => {
    if (targetedAttackActionName && attacker?.statblock?.actions) {
      const idx = attacker.statblock.actions.findIndex(
        (a) => a.name.toLowerCase() === targetedAttackActionName.toLowerCase()
      );
      if (idx >= 0) {
        setSelectedActionIndex(idx);
        setActionMode('action');
      }
    }
  }, [targetedAttackActionName, attacker]);

  useEffect(() => {
    if (attacker?.isPlayer) {
      setRollMode('physical');
    }
  }, [attacker?.isPlayer]);

  useEffect(() => {
    if (!selectedTargetId && defaultTargetId) {
      setSelectedTargetId(defaultTargetId);
    }
  }, [defaultTargetId, selectedTargetId]);

  const target = combatants.find((c) => c.id === selectedTargetId);
  const coverAcBonus = cover === 'half' ? 2 : cover === 'threeQuarters' ? 5 : 0;
  const effectiveTargetAc = (target?.ac ?? 10) + coverAcBonus;

  const currentAction =
    actionMode === 'action' && attacker?.statblock?.actions?.[selectedActionIndex]
      ? attacker.statblock.actions[selectedActionIndex]
      : null;

  const resolvedCustomName = customName.trim() || t('targetedAttack.customAttackDefault');

  const currentActionDetails = useMemo(() => {
    let actName = resolvedCustomName;
    let toHitMod = customToHit;
    let formula = customFormula;
    let dmgType: DamageType = customDamageType;

    if (currentAction) {
      const parsed = parseActionDetails(currentAction);
      actName = language === 'en' ? currentAction.name : cleanRussianText(currentAction.name);
      toHitMod = parsed.attackBonus ?? 5;
      formula = parsed.damageFormula || '1d8+3';
      dmgType = (parsed.damageType?.toLowerCase() || 'slashing') as DamageType;
    }

    return {
      name: actName,
      attackBonus: toHitMod,
      damageFormula: formula,
      damageType: dmgType,
    };
  }, [currentAction, resolvedCustomName, customToHit, customFormula, customDamageType, language]);

  const resetResults = () => {
    setHasCalculated(false);
    setIsHit(false);
    setIsCrit(false);
    setHitOutcomeText('');
    setDamageDetailText('');
    setDefenseNoticeText('');
    setFinalCalculatedDamage(0);
    setMultiattackLogs([]);
    setConcentrationCheckDc(null);
  };

  useEffect(() => {
    if (actionMode === 'action' && currentAction) {
      const parsedSave = parseSaveDetails(currentAction);
      if (parsedSave.isSave) {
        setActiveTab('save_aoe');
        setSaveAbility(parsedSave.saveAbility);
        setSaveDc(parsedSave.dc);
        setSaveOutcome(parsedSave.saveOutcome);
        setSaveDamageFormula(parsedSave.damageFormula);
        setSaveDamageType(parsedSave.damageType);
        if (parsedSave.isAoE) {
          setIsAoEMode(true);
        }
      } else {
        setActiveTab((prev) => (prev === 'save_aoe' ? 'single' : prev));
      }
      resetResults();
    }
  }, [currentAction, actionMode]);

  useEffect(() => {
    setPhysicalDamageType(currentActionDetails.damageType);
  }, [currentActionDetails.damageType]);

  const critFormula = useMemo(() => {
    return currentActionDetails.damageFormula.replace(/(\d+)d(\d+)/g, (_m, count, sides) => {
      return `${parseInt(count, 10) * 2}d${sides}`;
    });
  }, [currentActionDetails.damageFormula]);

  const calculatePhysicalOutcome = (
    d20ValStr: string,
    rawDmgStr?: string,
    totalOverrideStr?: string
  ) => {
    if (!target) return;

    if (!d20ValStr || d20ValStr.trim() === '') {
      resetResults();
      return;
    }

    const num = parseInt(d20ValStr, 10);
    const mod = currentActionDetails.attackBonus;
    const targetAc = effectiveTargetAc;

    if (isNaN(num) || num < 1 || num > 20) {
      setHasCalculated(true);
      setIsHit(false);
      setIsCrit(false);
      setHitOutcomeText(t('targetedAttack.invalidD20Range'));
      setDamageDetailText('');
      setDefenseNoticeText('');
      setFinalCalculatedDamage(0);
      setConcentrationCheckDc(null);
      return;
    }

    if (cover === 'total') {
      setHasCalculated(true);
      setIsHit(false);
      setIsCrit(false);
      setHitOutcomeText(t('targetedAttack.totalCoverHeading'));
      setDamageDetailText(t('targetedAttack.totalCoverDetail'));
      setDefenseNoticeText('');
      setFinalCalculatedDamage(0);
      setConcentrationCheckDc(null);
      return;
    }

    setHasCalculated(true);

    let hit = false;
    let crit = false;
    const modStr = mod >= 0 ? `+${mod}` : `${mod}`;

    if (num === 20) {
      hit = true;
      crit = true;
      const sum = 20 + mod;
      setHitOutcomeText(t('targetedAttack.physCritOutcome', { mod: modStr, sum, ac: targetAc }));
    } else if (num === 1) {
      setHitOutcomeText(t('targetedAttack.physNat1Outcome', { mod: modStr, sum: 1 + mod, ac: targetAc }));
      setDamageDetailText(t('targetedAttack.physNat1Detail'));
      setDefenseNoticeText('');
      setFinalCalculatedDamage(0);
      setConcentrationCheckDc(null);
      setIsHit(false);
      setIsCrit(false);
      return;
    } else {
      const sum = num + mod;
      hit = sum >= targetAc;
      const badge = hit ? t('targetedAttack.hitBanner') : t('targetedAttack.missBanner');
      setHitOutcomeText(t('targetedAttack.physNormalOutcome', { badge, d20: num, mod: modStr, sum, ac: targetAc }));
    }

    setIsHit(hit);
    setIsCrit(crit);

    if (!hit) {
      const sum = num + mod;
      setDamageDetailText(t('targetedAttack.physMissDetail', { sum, ac: targetAc }));
      setDefenseNoticeText('');
      setFinalCalculatedDamage(0);
      setConcentrationCheckDc(null);
      return;
    }

    const dmgType = physicalDamageType || currentActionDetails.damageType;
    let finalDmg = 0;
    let detailText = '';
    let noticeText = '';

    if (totalOverrideStr !== undefined && totalOverrideStr.trim() !== '') {
      finalDmg = Math.max(0, parseInt(totalOverrideStr, 10) || 0);
      detailText = t('targetedAttack.physOverrideDetail', {
        dmg: finalDmg,
        type: localizeDamageType(dmgType, language),
      });
      noticeText = t('targetedAttack.physOverrideNotice');
    } else {
      const effectiveRawStr = rawDmgStr !== undefined ? rawDmgStr : physicalRawDamage;
      if (effectiveRawStr && effectiveRawStr.trim() !== '') {
        const rawDmg = Math.max(0, parseInt(effectiveRawStr, 10) || 0);
        const def = computeDamageWithDefenses(rawDmg, dmgType, target, language);
        finalDmg = def.finalDmg;
        detailText = t('targetedAttack.physRawDetail', {
          dmg: rawDmg,
          type: localizeDamageType(dmgType, language),
        });
        noticeText = def.notice;
      } else {
        detailText = t('targetedAttack.physPromptRawNotice');
      }
    }

    setFinalCalculatedDamage(finalDmg);
    setDamageDetailText(detailText);
    setDefenseNoticeText(noticeText);

    if (finalDmg > 0 && target.isConcentrating) {
      setConcentrationCheckDc(Math.max(10, Math.floor(finalDmg / 2)));
    } else {
      setConcentrationCheckDc(null);
    }
  };

  const handleRollFormulaInPhysicalMode = () => {
    if (!target) return;
    const formulaToRoll = isCrit ? critFormula : currentActionDetails.damageFormula;
    const dmgRoll = rollDiceFormula(formulaToRoll);
    const raw = dmgRoll.total;

    setPhysicalRawDamage(String(raw));
    setPhysicalTotalOverride('');

    const dmgType = physicalDamageType || currentActionDetails.damageType;
    const def = computeDamageWithDefenses(raw, dmgType, target, language);

    setFinalCalculatedDamage(def.finalDmg);
    setDamageDetailText(
      t('targetedAttack.physFormulaRollDetail', {
        mode: isCrit ? t('targetedAttack.critX2Dice') : t('targetedAttack.normalRollWord'),
        breakdown: formatFormulaBreakdown(dmgRoll),
        type: localizeDamageType(dmgType, language),
      })
    );
    setDefenseNoticeText(def.notice);

    if (def.finalDmg > 0 && target.isConcentrating) {
      setConcentrationCheckDc(Math.max(10, Math.floor(def.finalDmg / 2)));
    } else {
      setConcentrationCheckDc(null);
    }
  };

  // 1. AUTO ROLL SINGLE ATTACK (DIGITAL D20)
  const handleAutoRoll = () => {
    if (!target && !isAoEMode) return;

    const actName = currentActionDetails.name;
    const toHitMod = currentActionDetails.attackBonus;
    const formula = currentActionDetails.damageFormula;
    const dmgType: DamageType = currentActionDetails.damageType;

    if (isAoEMode) {
      handleAoEAutoRoll(actName, toHitMod, formula, dmgType);
      return;
    }

    if (!target) return;

    if (cover === 'total') {
      setHasCalculated(true);
      setIsHit(false);
      setIsCrit(false);
      setHitOutcomeText(t('targetedAttack.totalCoverHeading'));
      setDamageDetailText(t('targetedAttack.totalCoverDetail'));
      setDefenseNoticeText('');
      setFinalCalculatedDamage(0);
      setConcentrationCheckDc(null);
      return;
    }

    const d20 = rollD20(advMode, toHitMod);
    const attackTotal = d20.total;
    const isNat20 = d20.isNatural20;
    const isNat1 = d20.isNatural1;
    const targetAc = effectiveTargetAc;
    const rollLog = `[d20: ${d20.keptRoll} + ${d20.modifier} = ${d20.total}]`;

    const hit = !isNat1 && (isNat20 || attackTotal >= targetAc);
    setHasCalculated(true);
    setIsHit(hit);
    setIsCrit(isNat20);
    const diceToRoll: Array<{ sides: number; result: number }> =
      d20.d20_2 !== undefined
        ? [
            { sides: 20, result: d20.d20_1 },
            { sides: 20, result: d20.d20_2 },
          ]
        : [{ sides: 20, result: d20.keptRoll }];

    const attackerName = getLocalizedName(attacker, language);
    const targetName = getLocalizedName(target, language);

    if (!hit) {
      setHitOutcomeText(t('targetedAttack.digitalMissOutcome', { rollLog, ac: targetAc }));
      setDamageDetailText(t('targetedAttack.digitalMissDetail'));
      setDefenseNoticeText('');
      setFinalCalculatedDamage(0);
      setConcentrationCheckDc(null);

      useDiceAnimationStore.getState().triggerRoll({
        title: t('targetedAttack.toastMissTitle', { attacker: attackerName, action: actName }),
        subtitle: t('targetedAttack.toastMissSubtitle', {
          target: targetName,
          total: attackTotal,
          ac: targetAc,
        }),
        sides: 20,
        r1: d20.d20_1,
        r2: d20.d20_2,
        kept: d20.keptRoll,
        modifier: toHitMod,
        total: attackTotal,
        mode: advMode,
        isNat1: d20.isNatural1,
        isNat20: false,
        rollerName: attackerName,
        targetName,
      });

      if (useDice3dStore.getState().is3dEnabled) {
        useDice3dStore.getState().rollDice3d({
          dice: diceToRoll,
          title: t('targetedAttack.toastMissTitle', { attacker: attackerName, action: actName }),
          total: attackTotal,
          isSecret: useDice3dStore.getState().isSecretRoll,
          rollMode: advMode,
        });
      }
      return;
    }

    let damageFormulaToRoll = formula;
    if (isNat20) {
      damageFormulaToRoll = formula.replace(/(\d+)d(\d+)/g, (_m, count, sides) => {
        return `${parseInt(count, 10) * 2}d${sides}`;
      });
    }

    const dmgRoll = rollDiceFormula(damageFormulaToRoll);
    const rawDamage = dmgRoll.total;
    const { finalDmg, notice } = computeDamageWithDefenses(rawDamage, dmgType, target, language);
    const breakdown = formatFormulaBreakdown(dmgRoll);

    const poolDice: Array<{ id: string; sides: number; value: number }> = [];
    if (dmgRoll.rolls) {
      let dIdx = 0;
      for (const r of dmgRoll.rolls) {
        for (const val of r.values) {
          diceToRoll.push({ sides: r.sides, result: val });
          poolDice.push({ id: `dmg-${r.sides}-${dIdx++}`, sides: r.sides, value: val });
        }
      }
    }

    const outcomeBadge = isNat20 ? t('targetedAttack.critBanner') : t('targetedAttack.hitBanner');

    useDiceAnimationStore.getState().triggerRoll({
      title: t('targetedAttack.toastHitTitle', {
        attacker: attackerName,
        action: actName,
        badge: outcomeBadge,
      }),
      subtitle: t('targetedAttack.toastHitSubtitle', { target: targetName, ac: targetAc }),
      dice: poolDice.length > 0 ? poolDice : [{ id: 'dmg-static', sides: 6, value: finalDmg }],
      modifier: dmgRoll.modifier || 0,
      total: rawDamage,
      damageType: localizeDamageType(dmgType, language),
      isNat20,
      rollerName: attackerName,
      targetName,
    });

    if (useDice3dStore.getState().is3dEnabled) {
      useDice3dStore.getState().rollDice3d({
        dice: diceToRoll,
        title: `${attackerName}: ${actName}`,
        total: rawDamage,
        isSecret: useDice3dStore.getState().isSecretRoll,
        rollMode: advMode,
      });
    }

    setFinalCalculatedDamage(finalDmg);
    setHitOutcomeText(
      t('targetedAttack.digitalHitOutcome', {
        prefix: isNat20 ? `${t('targetedAttack.criticalHit')} ` : `${t('targetedAttack.hit')} `,
        rollLog,
        ac: targetAc,
      })
    );
    setDamageDetailText(
      t('targetedAttack.digitalHitDetail', {
        breakdown,
        type: localizeDamageType(dmgType, language),
      })
    );
    setDefenseNoticeText(notice);

    if (finalDmg > 0 && target.isConcentrating) {
      setConcentrationCheckDc(Math.max(10, Math.floor(finalDmg / 2)));
    } else {
      setConcentrationCheckDc(null);
    }
  };

  // 2. MULTIATTACK SERIES (DIGITAL)
  const handleMultiattackSeries = () => {
    if (!target || !attacker?.statblock?.actions) return;
    const multiattackAction = attacker.statblock.actions.find((a) => /мультиатака|multiattack/i.test(a.name));
    const attacks = parseMultiattackPlan(multiattackAction, attacker.statblock.actions);

    if (attacks.length === 0) {
      handleAutoRoll();
      return;
    }

    const logs: MultiattackStepLog[] = [];
    let totalDmg = 0;
    let highestDmg = 0;
    const multiDice: Array<{ id: string; sides: number; value: number }> = [];
    const attackerName = getLocalizedName(attacker, language);
    const targetName = getLocalizedName(target, language);
    const targetAc = effectiveTargetAc;

    for (const act of attacks) {
      const parsed = parseActionDetails(act);
      const toHitMod = parsed.attackBonus ?? 5;
      const formula = parsed.damageFormula || '1d8+3';
      const dmgType: DamageType = (parsed.damageType?.toLowerCase() || 'slashing') as DamageType;

      const d20 = rollD20(advMode, toHitMod);
      const isNat20 = d20.isNatural20;
      const isNat1 = d20.isNatural1;
      const hit = !isNat1 && (isNat20 || d20.total >= targetAc) && cover !== 'total';
      const rollLog = `[d20: ${d20.keptRoll} + ${d20.modifier} = ${d20.total}]`;

      if (!hit) {
        logs.push({
          targetId: target.id,
          actionName: language === 'en' ? act.name : cleanRussianText(act.name),
          d20Log: t('targetedAttack.d20LogVsAc', { rollLog, ac: targetAc }),
          isHit: false,
          isCrit: false,
          damage: 0,
          damageType: dmgType,
          notes: t('targetedAttack.missBanner'),
        });
        continue;
      }

      let rollFormula = formula;
      if (isNat20) {
        rollFormula = formula.replace(/(\d+)d(\d+)/g, (_m, count, sides) => `${parseInt(count, 10) * 2}d${sides}`);
      }

      const dmgResult = rollDiceFormula(rollFormula);
      if (dmgResult.rolls) {
        for (const r of dmgResult.rolls) {
          for (const v of r.values) {
            multiDice.push({
              id: `m-${r.sides}-${multiDice.length}`,
              sides: r.sides,
              value: v,
            });
          }
        }
      }
      const { finalDmg, notice } = computeDamageWithDefenses(dmgResult.total, dmgType, target, language);
      totalDmg += finalDmg;
      if (finalDmg > highestDmg) highestDmg = finalDmg;

      logs.push({
        targetId: target.id,
        actionName: language === 'en' ? act.name : cleanRussianText(act.name),
        d20Log: t('targetedAttack.d20LogVsAc', { rollLog, ac: targetAc }),
        isHit: true,
        isCrit: isNat20,
        damage: finalDmg,
        damageType: dmgType,
        notes: isNat20
          ? `${t('targetedAttack.critBanner')}${notice ? ` ${notice}` : ''}`
          : notice || t('targetedAttack.hitBanner'),
      });
    }

    setMultiattackLogs(logs);
    setFinalCalculatedDamage(totalDmg);
    setIsHit(totalDmg > 0);
    setIsCrit(logs.some((l) => l.isCrit));
    setHasCalculated(true);

    const hitsCount = logs.filter((l) => l.isHit).length;
    const missCount = logs.filter((l) => !l.isHit).length;

    setHitOutcomeText(t('targetedAttack.multiPlanOutcome', { count: attacks.length, target: targetName }));
    setDamageDetailText(t('targetedAttack.multiPlanDetail', { total: totalDmg }));
    setDefenseNoticeText(t('targetedAttack.multiPlanNotice', { hits: hitsCount, misses: missCount }));

    if (totalDmg > 0) {
      useDiceAnimationStore.getState().triggerRoll({
        title: t('targetedAttack.multiToastHitTitle', {
          attacker: attackerName,
          hits: hitsCount,
          total: attacks.length,
        }),
        subtitle: t('targetedAttack.multiToastHitSubtitle', { target: targetName, total: totalDmg }),
        dice: multiDice.length > 0 ? multiDice : [{ id: 'm-static', sides: 6, value: totalDmg }],
        total: totalDmg,
        isNat20: logs.some((l) => l.isCrit),
        rollerName: attackerName,
        targetName,
      });
    } else {
      useDiceAnimationStore.getState().triggerRoll({
        title: t('targetedAttack.multiToastMissTitle', { attacker: attackerName }),
        subtitle: t('targetedAttack.multiToastMissSubtitle', { target: targetName, total: attacks.length }),
        sides: 20,
        kept: 0,
        modifier: 0,
        total: 0,
        rollerName: attackerName,
        targetName,
      });
    }

    if (totalDmg > 0 && target.isConcentrating) {
      setConcentrationCheckDc(Math.max(10, Math.floor(highestDmg / 2)));
    } else {
      setConcentrationCheckDc(null);
    }
  };

  // 3. AOE AUTO ROLL
  const handleAoEAutoRoll = (actName: string, toHitMod: number, formula: string, dmgType: DamageType) => {
    const targets = combatants.filter((c) => selectedAoETargetIds.includes(c.id));
    if (targets.length === 0) return;

    const baseDmgRoll = rollDiceFormula(formula);
    let totalDmg = 0;
    const logs: MultiattackStepLog[] = [];

    for (const tgt of targets) {
      const d20 = rollD20(advMode, toHitMod);
      const isNat20 = d20.isNatural20;
      const isNat1 = d20.isNatural1;
      const hit = !isNat1 && (isNat20 || d20.total >= tgt.ac);
      const rollLog = `[d20: ${d20.keptRoll} + ${d20.modifier} = ${d20.total}]`;
      const tName = getLocalizedName(tgt, language);

      if (!hit) {
        logs.push({
          targetId: tgt.id,
          actionName: tName,
          d20Log: t('targetedAttack.d20LogVsAc', { rollLog, ac: tgt.ac }),
          isHit: false,
          isCrit: false,
          damage: 0,
          damageType: dmgType,
          notes: t('targetedAttack.missBanner'),
        });
        continue;
      }

      let raw = baseDmgRoll.total;
      if (isNat20) raw = Math.round(raw * 1.5);
      const { finalDmg, notice } = computeDamageWithDefenses(raw, dmgType, tgt, language);
      totalDmg += finalDmg;

      logs.push({
        targetId: tgt.id,
        actionName: tName,
        d20Log: t('targetedAttack.d20LogVsAc', { rollLog, ac: tgt.ac }),
        isHit: true,
        isCrit: isNat20,
        damage: finalDmg,
        damageType: dmgType,
        notes: isNat20
          ? `${t('targetedAttack.critBanner')}${notice ? ` ${notice}` : ''}`
          : notice || t('targetedAttack.hitBanner'),
      });
    }

    setMultiattackLogs(logs);
    setFinalCalculatedDamage(totalDmg);
    setIsHit(totalDmg > 0);
    setHasCalculated(true);
    setHitOutcomeText(t('targetedAttack.aoeOutcome', { action: actName, count: targets.length }));
    setDamageDetailText(
      t('targetedAttack.aoeDetail', {
        breakdown: formatFormulaBreakdown(baseDmgRoll),
        type: localizeDamageType(dmgType, language),
        total: totalDmg,
      })
    );
    setDefenseNoticeText(t('targetedAttack.aoeNotice'));
  };

  // 4. ROLL SAVING THROWS (SINGLE TARGET OR AOE)
  const handleRollSave = () => {
    const targets = isAoEMode
      ? combatants.filter((c) => selectedAoETargetIds.includes(c.id))
      : target
      ? [target]
      : [];

    if (targets.length === 0) return;

    const dmgRoll = rollDiceFormula(saveDamageFormula || '1d8');
    const baseDamage = Math.max(0, dmgRoll.total);
    const formulaBreakdown = formatFormulaBreakdown(dmgRoll);
    const abilityInfo = ABILITY_LABELS[saveAbility];
    const abilityName = language === 'en' ? abilityInfo.en : abilityInfo.ru;
    const abilityShort = language === 'en' ? abilityInfo.en : abilityInfo.shortRu;
    const partyMembers = usePartyStore.getState().members;
    const attackerName = getLocalizedName(attacker, language);

    const savePoolDice: Array<{ id: string; sides: number; value: number }> = [];
    if (dmgRoll.rolls) {
      let sIdx = 0;
      for (const r of dmgRoll.rolls) {
        for (const val of r.values) {
          savePoolDice.push({ id: `save-dmg-${r.sides}-${sIdx++}`, sides: r.sides, value: val });
        }
      }
    }

    useDiceAnimationStore.getState().triggerRoll({
      title: t('targetedAttack.saveToastTitle', { attacker: attackerName, ability: abilityName, dc: saveDc }),
      subtitle: t('targetedAttack.saveToastSubtitle', { breakdown: formulaBreakdown }),
      dice: savePoolDice.length > 0 ? savePoolDice : [{ id: 'save-static', sides: 6, value: baseDamage }],
      modifier: dmgRoll.modifier || 0,
      total: baseDamage,
      damageType: localizeDamageType(saveDamageType, language),
      rollerName: attackerName,
    });

    if (useDice3dStore.getState().is3dEnabled) {
      const diceToRoll: Array<{ sides: number; result: number }> = [];
      if (dmgRoll.rolls) {
        for (const r of dmgRoll.rolls) {
          for (const val of r.values) {
            diceToRoll.push({ sides: r.sides, result: val });
          }
        }
      }
      if (diceToRoll.length > 0) {
        useDice3dStore.getState().rollDice3d({
          dice: diceToRoll,
          title: t('targetedAttack.save3dTitle', { attacker: attackerName, ability: abilityName }),
          total: baseDamage,
          isSecret: useDice3dStore.getState().isSecretRoll,
        });
      }
    }

    const logs: MultiattackStepLog[] = [];
    let totalAppliedDamage = 0;
    let highestDmg = 0;
    let successes = 0;
    let fails = 0;

    for (const tgt of targets) {
      const d20 = Math.floor(Math.random() * 20) + 1;
      const partyMember = tgt.isPlayer
        ? partyMembers.find((m) => m.id === tgt.id || m.name === tgt.name)
        : undefined;
      const { modifier: mod } = getCombatantSaveModifier(tgt, saveAbility, partyMember);
      const coverBonus = saveAbility === 'dex' ? (cover === 'half' ? 2 : cover === 'threeQuarters' ? 5 : 0) : 0;
      const totalMod = mod + coverBonus;
      const total = d20 + totalMod;
      const isSuccess = total >= saveDc;
      if (isSuccess) successes += 1;
      else fails += 1;

      const modStr = totalMod >= 0 ? `+${totalMod}` : `${totalMod}`;

      let rawDamage = 0;
      if (isSuccess) {
        rawDamage = saveOutcome === 'half' ? Math.floor(baseDamage / 2) : 0;
      } else {
        rawDamage = baseDamage;
      }

      const { finalDmg, notice } = computeDamageWithDefenses(rawDamage, saveDamageType, tgt, language);
      totalAppliedDamage += finalDmg;
      if (finalDmg > highestDmg) highestDmg = finalDmg;

      const outcomeLabel = isSuccess ? t('targetedAttack.saveSuccessUpper') : t('targetedAttack.saveFailUpper');
      const outcomeNote = notice ? `${outcomeLabel}! ${notice}` : outcomeLabel;
      const tName = getLocalizedName(tgt, language);

      logs.push({
        targetId: tgt.id,
        actionName: tName,
        d20Log: t('targetedAttack.saveStepLog', {
          d20,
          mod: modStr,
          total,
          dc: saveDc,
          ability: abilityShort,
          outcome: outcomeLabel,
        }),
        isHit: !isSuccess || finalDmg > 0,
        isCrit: false,
        damage: finalDmg,
        damageType: saveDamageType,
        notes: outcomeNote,
      });
    }

    setMultiattackLogs(logs);
    setFinalCalculatedDamage(totalAppliedDamage);
    setIsHit(totalAppliedDamage > 0);
    setHasCalculated(true);

    const rawActionTitle =
      currentAction?.name || resolvedCustomName || t('targetedAttack.saveDefaultTitle');
    const actionTitle = language === 'en' ? rawActionTitle : cleanRussianText(rawActionTitle);

    if (targets.length === 1) {
      const singleLog = logs[0];
      setHitOutcomeText(
        t('targetedAttack.saveSingleOutcome', {
          ability: abilityName,
          dc: saveDc,
          log: singleLog.d20Log,
        })
      );
      setDamageDetailText(
        t('targetedAttack.saveSingleDetail', {
          breakdown: formulaBreakdown,
          type: localizeDamageType(saveDamageType, language),
          dmg: singleLog.damage,
        })
      );
      setDefenseNoticeText(singleLog.notes);
    } else {
      setHitOutcomeText(
        t('targetedAttack.saveMultiOutcome', {
          ability: abilityName,
          dc: saveDc,
          title: actionTitle,
          count: targets.length,
        })
      );
      setDamageDetailText(
        t('targetedAttack.saveMultiDetail', {
          breakdown: formulaBreakdown,
          type: localizeDamageType(saveDamageType, language),
          total: totalAppliedDamage,
        })
      );
      setDefenseNoticeText(t('targetedAttack.saveMultiNotice', { successes, fails }));
    }

    if (
      totalAppliedDamage > 0 &&
      targets.some((tgt) => tgt.isConcentrating && (logs.find((l) => l.targetId === tgt.id)?.damage || 0) > 0)
    ) {
      setConcentrationCheckDc(Math.max(10, Math.floor(highestDmg / 2)));
    } else {
      setConcentrationCheckDc(null);
    }
  };

  // 5. APPLY DAMAGE & BROADCAST (targetId-safe lookup)
  const handleApplyDamage = () => {
    if (!hasCalculated || finalCalculatedDamage <= 0) {
      closeTargetedAttack();
      return;
    }

    const attackerName = getLocalizedName(attacker, language);

    if (activeTab === 'save_aoe') {
      const targets = isAoEMode
        ? combatants.filter((c) => selectedAoETargetIds.includes(c.id))
        : target
        ? [target]
        : [];

      for (const log of multiattackLogs) {
        if (log.damage > 0) {
          const tgt = log.targetId
            ? targets.find((c) => c.id === log.targetId)
            : targets.find((c) => getLocalizedName(c, language) === log.actionName);
          if (tgt) {
            applyDamage(tgt.id, [{ amount: log.damage, type: log.damageType as DamageType }], false, true);
          }
        }
      }

      const isSecret = useDice3dStore.getState().isSecretRoll;
      const abilityInfo = ABILITY_LABELS[saveAbility];
      const abilityName = language === 'en' ? abilityInfo.en : abilityInfo.ru;
      const abilityShort = language === 'en' ? abilityInfo.en : abilityInfo.shortRu;
      const secretPrefix = isSecret ? t('targetedAttack.secretPrefix') : '';

      for (const tgt of targets) {
        const tName = getLocalizedName(tgt, language);
        const log =
          multiattackLogs.find((l) => l.targetId === tgt.id) ??
          multiattackLogs.find((l) => l.actionName === tName);
        const effectiveDamage = log?.damage || 0;
        const rollerName = attackerName || t('targetedAttack.defaultAttacker');
        const baseActName = currentAction?.name || resolvedCustomName || t('targetedAttack.saveDefaultTitle');
        const actName = t('targetedAttack.saveLogAction', {
          name: language === 'en' ? baseActName : cleanRussianText(baseActName),
          dc: saveDc,
          ability: abilityShort,
        });

        addDiceLog({
          id: crypto.randomUUID(),
          timestamp: new Date().toLocaleTimeString(),
          combatantName: `${secretPrefix}${rollerName}`,
          actionName: `${secretPrefix}${actName}`,
          targetName: tName,
          targetId: tgt.id,
          isHit: effectiveDamage > 0,
          effectiveDamage,
          damageRoll:
            effectiveDamage > 0
              ? {
                  formula: saveDamageFormula,
                  total: effectiveDamage,
                  damageType: localizeDamageType(saveDamageType, language),
                  details: log?.d20Log || '',
                }
              : undefined,
          note: log?.notes || '',
          concentrationPrompt:
            tgt.isConcentrating && effectiveDamage > 0
              ? {
                  dc: Math.max(10, Math.floor(effectiveDamage / 2)),
                  targetId: tgt.id,
                }
              : undefined,
        });
      }

      if (broadcastToPlayers && !isSecret) {
        const titleAction = currentAction?.name || resolvedCustomName || t('targetedAttack.saveDefaultTitle');
        broadcastService.send({
          type: 'BROADCAST_ROLL',
          payload: {
            id: crypto.randomUUID(),
            title: `${attackerName}: ${language === 'en' ? titleAction : cleanRussianText(titleAction)}`,
            formula: t('targetedAttack.broadcastSaveFormula', {
              ability: abilityName,
              dc: saveDc,
              formula: saveDamageFormula,
            }),
            resultDisplay:
              targets.length === 1
                ? t('targetedAttack.broadcastSaveSingleResult', {
                    log: multiattackLogs[0]?.d20Log || '',
                    dmg: multiattackLogs[0]?.damage || 0,
                    type: localizeDamageType(saveDamageType, language),
                  })
                : t('targetedAttack.broadcastSaveAoeResult', {
                    count: targets.length,
                    total: finalCalculatedDamage,
                    type: localizeDamageType(saveDamageType, language),
                  }),
            total: finalCalculatedDamage,
            damageType: localizeDamageType(saveDamageType, language),
            isCritical: false,
            timestamp: Date.now(),
          },
        });
      }

      closeTargetedAttack();
      return;
    }

    const actionTitle = currentActionDetails.name;
    const dmgType =
      rollMode === 'physical' ? physicalDamageType || currentActionDetails.damageType : currentActionDetails.damageType;

    if (isAoEMode && multiattackLogs.length > 0) {
      for (const log of multiattackLogs) {
        if (log.isHit && log.damage > 0) {
          const tgt = log.targetId
            ? combatants.find((c) => c.id === log.targetId)
            : combatants.find((c) => getLocalizedName(c, language) === log.actionName);
          if (tgt) {
            applyDamage(tgt.id, [{ amount: log.damage, type: log.damageType as DamageType }], log.isCrit, true);
          }
        }
      }
    } else if (multiattackLogs.length > 0 && target) {
      for (const log of multiattackLogs) {
        if (log.isHit && log.damage > 0) {
          applyDamage(target.id, [{ amount: log.damage, type: log.damageType as DamageType }], log.isCrit, true);
        }
      }
    } else if (target) {
      applyDamage(target.id, [{ amount: finalCalculatedDamage, type: dmgType }], isCrit, true);
    }

    const isSecretDirect = useDice3dStore.getState().isSecretRoll;
    const directRollerName = attackerName || t('targetedAttack.defaultAttacker');
    const directSecretPrefix = isSecretDirect ? t('targetedAttack.secretPrefix') : '';

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString(),
      combatantName: `${directSecretPrefix}${directRollerName}`,
      actionName: `${directSecretPrefix}${actionTitle}`,
      targetName: target ? getLocalizedName(target, language) : undefined,
      targetId: target?.id,
      isHit,
      effectiveDamage: finalCalculatedDamage,
      attackRoll: {
        d20: rollMode === 'physical' ? parseInt(physicalD20, 10) || 0 : 0,
        modifier: currentActionDetails.attackBonus,
        total:
          rollMode === 'physical'
            ? (parseInt(physicalD20, 10) || 0) + currentActionDetails.attackBonus
            : 0,
        isNat20: isCrit,
        isNat1: rollMode === 'physical' ? physicalD20 === '1' : false,
      },
      damageRoll:
        finalCalculatedDamage > 0
          ? {
              formula: damageDetailText || currentActionDetails.damageFormula,
              total: finalCalculatedDamage,
              damageType: localizeDamageType(dmgType, language),
              details: hitOutcomeText,
            }
          : undefined,
      note: defenseNoticeText ? `${hitOutcomeText} | ${defenseNoticeText}` : hitOutcomeText,
      concentrationPrompt:
        target?.isConcentrating && finalCalculatedDamage > 0
          ? {
              dc: Math.max(10, Math.floor(finalCalculatedDamage / 2)),
              targetId: target.id,
            }
          : undefined,
    });

    if (broadcastToPlayers && !isSecretDirect) {
      broadcastService.send({
        type: 'BROADCAST_ROLL',
        payload: {
          id: crypto.randomUUID(),
          title: `${attackerName}: ${actionTitle}`,
          formula: isAoEMode
            ? t('targetedAttack.broadcastAoeFormula')
            : damageDetailText || currentActionDetails.damageFormula,
          resultDisplay: isHit
            ? t('targetedAttack.broadcastHitResult', {
                outcome: hitOutcomeText,
                dmg: finalCalculatedDamage,
                type: localizeDamageType(dmgType, language),
                target: target ? getLocalizedName(target, language) : '',
              })
            : hitOutcomeText,
          total: finalCalculatedDamage,
          damageType: localizeDamageType(dmgType, language),
          isCritical: isCrit,
          timestamp: Date.now(),
        },
      });
    }

    closeTargetedAttack();
  };

  if (!targetedAttackModalOpen) return null;

  const attackerInit =
    attacker?.initBonus !== undefined
      ? attacker.initBonus >= 0
        ? `+${attacker.initBonus}`
        : `${attacker.initBonus}`
      : '+0';

  const attackerName = getLocalizedName(attacker, language);
  const targetName = getLocalizedName(target, language);

  const resolutionTabs = [
    { id: 'single' as const, label: t('targetedAttack.tabSingle'), icon: <Dices className="w-3.5 h-3.5" /> },
    { id: 'multiattack' as const, label: t('targetedAttack.tabMultiattack'), icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'save_aoe' as const, label: t('targetedAttack.tabSaveAoe'), icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  const canApplyDamage = hasCalculated && (finalCalculatedDamage > 0 || isHit);

  return (
    <Modal
      isOpen={targetedAttackModalOpen}
      onClose={closeTargetedAttack}
      size="lg"
      icon={<Crosshair className="w-4 h-4" />}
      title={
        <span className="flex items-center gap-2">
          <span>{t('targetedAttack.modalTitle')}</span>
          <Badge variant="accent" size="sm" className="font-mono">
            {t('targetedAttack.badgeRules')}
          </Badge>
        </span>
      }
      subtitle={
        <span>
          {t('targetedAttack.attackerLabel')} <strong className="text-primary">{attackerName}</strong> (
          {t('mobCombat.acShort')}: {attacker?.ac ?? 10}, {t('targetedAttack.initShort')}: {attackerInit})
        </span>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <Switch
            size="sm"
            checked={broadcastToPlayers}
            onChange={setBroadcastToPlayers}
            label={
              <span className="inline-flex items-center gap-1.5">
                <Send className="h-3.5 w-3.5 text-accent" />
                <span>{t('targetedAttack.broadcastToggle')}</span>
              </span>
            }
          />

          <div className="flex items-center gap-2 ml-auto">
            <Button variant="ghost" size="sm" onClick={closeTargetedAttack}>
              {t('targetedAttack.cancelBtn')}
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={!canApplyDamage}
              onClick={handleApplyDamage}
              icon={<Zap className="h-3.5 w-3.5" />}
            >
              {isAoEMode && (activeTab === 'save_aoe' || multiattackLogs.length > 0)
                ? t('targetedAttack.applyAllTargetsBtn')
                : t('targetedAttack.applyDamageBtn')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-3.5 select-none">
        <Tabs
          variant="underline"
          size="sm"
          fullWidth
          items={resolutionTabs}
          activeId={activeTab}
          onChange={(tab) => {
            setActiveTab(tab);
            resetResults();
          }}
        />

        <TargetSelector
          availableTargets={availableTargets}
          attacker={attacker}
          selectedTargetId={selectedTargetId}
          onSelectTarget={(id) => {
            setSelectedTargetId(id);
            resetResults();
          }}
          target={target}
          isAoEMode={isAoEMode}
          onToggleAoEMode={(aoe) => {
            setIsAoEMode(aoe);
            resetResults();
          }}
          selectedAoETargetIds={selectedAoETargetIds}
          onSelectAoETargetIds={(ids) => {
            setSelectedAoETargetIds(ids);
            resetResults();
          }}
          cover={cover}
          onCoverChange={(cov) => {
            setCover(cov);
            resetResults();
          }}
        />

        {activeTab === 'single' && (
          <SingleAttackView
            attacker={attacker}
            actionMode={actionMode}
            onActionModeChange={(mode) => {
              setActionMode(mode);
              resetResults();
            }}
            selectedActionIndex={selectedActionIndex}
            onSelectActionIndex={(idx) => {
              setSelectedActionIndex(idx);
              resetResults();
            }}
            customName={customName}
            onCustomNameChange={setCustomName}
            customToHit={customToHit}
            onCustomToHitChange={setCustomToHit}
            customFormula={customFormula}
            onCustomFormulaChange={setCustomFormula}
            customDamageType={customDamageType}
            onCustomDamageTypeChange={setCustomDamageType}
            rollMode={rollMode}
            onRollModeChange={(mode) => {
              setRollMode(mode);
              resetResults();
              if (mode === 'digital') {
                setPhysicalD20('');
                setPhysicalRawDamage('');
                setPhysicalTotalOverride('');
              }
            }}
            advMode={advMode}
            onAdvModeChange={(mode) => {
              setAdvMode(mode);
              resetResults();
            }}
            isAoEMode={isAoEMode}
            onRollAutoAttack={handleAutoRoll}
            onRollMultiattackSeries={handleMultiattackSeries}
            physicalProps={{
              physicalD20,
              onPhysicalD20Change: setPhysicalD20,
              physicalRawDamage,
              onPhysicalRawDamageChange: setPhysicalRawDamage,
              physicalTotalOverride,
              onPhysicalTotalOverrideChange: setPhysicalTotalOverride,
              physicalDamageType,
              attackBonus: currentActionDetails.attackBonus,
              effectiveTargetAc,
              isHit,
              isCrit,
              hitOutcomeText,
              damageFormula: currentActionDetails.damageFormula,
              critFormula,
              finalCalculatedDamage,
              defenseNoticeText,
              target,
              onRecalculate: calculatePhysicalOutcome,
              onRollFormula: handleRollFormulaInPhysicalMode,
            }}
          />
        )}

        {activeTab === 'multiattack' && (
          <MultiattackView
            attacker={attacker}
            advMode={advMode}
            onAdvModeChange={(mode) => {
              setAdvMode(mode);
              resetResults();
            }}
            onRollMultiattackSeries={handleMultiattackSeries}
          />
        )}

        {activeTab === 'save_aoe' && (
          <SaveAoeView
            saveAbility={saveAbility}
            onSaveAbilityChange={(ability) => {
              setSaveAbility(ability);
              resetResults();
            }}
            saveDc={saveDc}
            onSaveDcChange={(dc) => {
              setSaveDc(dc);
              resetResults();
            }}
            saveOutcome={saveOutcome}
            onSaveOutcomeChange={(outcome) => {
              setSaveOutcome(outcome);
              resetResults();
            }}
            saveDamageFormula={saveDamageFormula}
            onSaveDamageFormulaChange={(formula) => {
              setSaveDamageFormula(formula);
              resetResults();
            }}
            saveDamageType={saveDamageType}
            onSaveDamageTypeChange={(dmgType) => {
              setSaveDamageType(dmgType);
              resetResults();
            }}
            isAoEMode={isAoEMode}
            selectedAoETargetCount={selectedAoETargetIds.length}
            targetName={targetName}
            onRollSave={handleRollSave}
          />
        )}

        <DamagePreview
          hasCalculated={hasCalculated}
          isHit={isHit}
          finalCalculatedDamage={finalCalculatedDamage}
          hitOutcomeText={hitOutcomeText}
          damageDetailText={damageDetailText}
          defenseNoticeText={defenseNoticeText}
          concentrationCheckDc={concentrationCheckDc}
          multiattackLogs={multiattackLogs}
        />
      </div>
    </Modal>
  );
}
