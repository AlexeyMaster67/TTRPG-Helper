import React, { useState, useEffect, useMemo } from 'react';
import { usePartyStore } from '../../store/partyStore';
import { useCombatStore } from '../../store/combatStore';
import { useTranslation } from '../../i18n';
import { rollDie } from '../../engine/rolls';
import { resolveCharacterHitDice } from '../../utils/characterCalculations';
import { Flame, Sparkles, Check, RotateCcw, HeartPulse, Zap } from 'lucide-react';
import { Badge, Button, Card, EmptyState, HealthBar, Modal } from '../ui';

interface RestParticipant {
  id: string;
  partyMemberId?: string;
  combatantId?: string;
  name: string;
  color: string;
  characterClass: string;
  currentHp: number;
  maxHp: number;
  tempHp: number;
  hitDiceCurrent: number;
  hitDiceMax: number;
  hitDiceType: string;
  conScore: number;
  conMod: number;
  isWarlock: boolean;
  shortRestResources: Array<{ name: string; current: number; max: number }>;
}

export const ShortRestModal: React.FC = () => {
  const { t, language } = useTranslation();
  const isEn = language === 'en';

  const {
    members,
    isShortRestModalOpen,
    shortRestTargetId,
    closeShortRestModal,
    shortRest,
    showToast,
  } = usePartyStore();

  const combatants = useCombatStore((s) => s.combatants);
  const updateCombatant = useCombatStore((s) => s.updateCombatant);

  const [spentDiceMap, setSpentDiceMap] = useState<Record<string, number>>({});
  const [recoveredHpMap, setRecoveredHpMap] = useState<Record<string, number>>({});
  const [rollHistoryMap, setRollHistoryMap] = useState<Record<string, number[]>>({});

  useEffect(() => {
    if (isShortRestModalOpen) {
      setSpentDiceMap({});
      setRecoveredHpMap({});
      setRollHistoryMap({});
    }
  }, [isShortRestModalOpen]);

  const participants = useMemo<RestParticipant[]>(() => {
    const list: RestParticipant[] = [];
    const playerCombatants = combatants.filter((c) => c.isPlayer);
    const matchedCombatantIds = new Set<string>();

    members.forEach((m) => {
      const matched = playerCombatants.find(
        (c) =>
          c.id === m.id ||
          c.name.trim().toLowerCase() === m.name.trim().toLowerCase()
      );
      if (matched) {
        matchedCombatantIds.add(matched.id);
      }

      const conScore = m.stats?.con ?? 10;
      const conMod = Math.floor((conScore - 10) / 2);
      const isWarlock =
        (m.characterClass || '').toLowerCase().includes('колдун') ||
        (m.characterClass || '').toLowerCase().includes('warlock');

      const currentHp =
        matched !== undefined ? matched.hp : m.currentHp !== undefined ? m.currentHp : m.maxHp;
      const maxHp = matched !== undefined ? matched.maxHp : m.maxHp;
      const tempHp = matched !== undefined ? matched.tempHp : m.tempHp || 0;

      const resolvedDice = resolveCharacterHitDice({
        level: m.level,
        hitDiceCurrent: m.hitDiceCurrent,
        hitDiceMax: m.hitDiceMax,
        hitDiceType: m.hitDiceType,
        characterClass: m.characterClass,
      });

      list.push({
        id: m.id,
        partyMemberId: m.id,
        combatantId: matched?.id,
        name: m.name,
        color: m.color || '#10B981',
        characterClass: m.characterClass || t('party.heroFallback'),
        currentHp,
        maxHp,
        tempHp,
        hitDiceCurrent: resolvedDice.hitDiceCurrent,
        hitDiceMax: resolvedDice.hitDiceMax,
        hitDiceType: resolvedDice.hitDiceType,
        conScore,
        conMod,
        isWarlock,
        shortRestResources: (m.resources || []).filter((r) => r.resetOn === 'short'),
      });
    });

    playerCombatants.forEach((c) => {
      if (!matchedCombatantIds.has(c.id)) {
        const conMod = c.statblock?.con ? Math.floor((c.statblock.con - 10) / 2) : 1;
        const conScore = c.statblock?.con || 12;
        const isWarlock =
          (c.creatureType || '').toLowerCase().includes('колдун') ||
          (c.creatureType || '').toLowerCase().includes('warlock') ||
          c.name.toLowerCase().includes('колдун') ||
          c.name.toLowerCase().includes('warlock');

        const resolvedCombatantDice = resolveCharacterHitDice({
          characterClass: c.creatureType,
          hpFormula: c.statblock?.hp_formula,
        });

        list.push({
          id: c.id,
          combatantId: c.id,
          name: isEn ? c.name || c.nameRu || '' : c.nameRu || c.name || '',
          color: c.color || '#3b82f6',
          characterClass: c.creatureType || t('party.defaultCreatureType'),
          currentHp: c.hp,
          maxHp: c.maxHp,
          tempHp: c.tempHp || 0,
          hitDiceCurrent: resolvedCombatantDice.hitDiceCurrent,
          hitDiceMax: resolvedCombatantDice.hitDiceMax,
          hitDiceType: resolvedCombatantDice.hitDiceType,
          conScore,
          conMod,
          isWarlock,
          shortRestResources: [],
        });
      }
    });

    if (shortRestTargetId) {
      return list.filter(
        (p) =>
          p.id === shortRestTargetId ||
          p.partyMemberId === shortRestTargetId ||
          p.combatantId === shortRestTargetId
      );
    }

    return list;
  }, [members, combatants, shortRestTargetId, isEn, t]);

  if (!isShortRestModalOpen) return null;

  const handleRollHitDie = (participant: RestParticipant) => {
    const currentDice = participant.hitDiceCurrent;
    const spentSoFar = spentDiceMap[participant.id] || 0;
    if (spentSoFar >= currentDice) return;

    const dieMatch = participant.hitDiceType.match(/\d+/);
    const dieSides = dieMatch ? parseInt(dieMatch[0], 10) : 8;

    const roll = rollDie(dieSides);
    const totalRecovered = Math.max(1, roll + participant.conMod);

    setSpentDiceMap((prev) => ({
      ...prev,
      [participant.id]: (prev[participant.id] || 0) + 1,
    }));

    setRecoveredHpMap((prev) => ({
      ...prev,
      [participant.id]: (prev[participant.id] || 0) + totalRecovered,
    }));

    setRollHistoryMap((prev) => ({
      ...prev,
      [participant.id]: [...(prev[participant.id] || []), roll],
    }));
  };

  const handleAutoRecover = (participant: RestParticipant) => {
    const currentDice = participant.hitDiceCurrent;
    let spentSoFar = spentDiceMap[participant.id] || 0;
    let totalRecovered = recoveredHpMap[participant.id] || 0;
    const currentHp = participant.currentHp;
    const maxHp = participant.maxHp;

    const dieMatch = participant.hitDiceType.match(/\d+/);
    const dieSides = dieMatch ? parseInt(dieMatch[0], 10) : 8;

    const rolls: number[] = [...(rollHistoryMap[participant.id] || [])];

    while (spentSoFar < currentDice && currentHp + totalRecovered < maxHp) {
      const roll = rollDie(dieSides);
      const gain = Math.max(1, roll + participant.conMod);
      spentSoFar += 1;
      totalRecovered += gain;
      rolls.push(roll);
    }

    setSpentDiceMap((prev) => ({ ...prev, [participant.id]: spentSoFar }));
    setRecoveredHpMap((prev) => ({ ...prev, [participant.id]: totalRecovered }));
    setRollHistoryMap((prev) => ({ ...prev, [participant.id]: rolls }));
  };

  const handleResetParticipant = (id: string) => {
    setSpentDiceMap((prev) => ({ ...prev, [id]: 0 }));
    setRecoveredHpMap((prev) => ({ ...prev, [id]: 0 }));
    setRollHistoryMap((prev) => ({ ...prev, [id]: [] }));
  };

  const handleCompleteRest = () => {
    participants.forEach((p) => {
      const spent = spentDiceMap[p.id] || 0;
      const recovered = recoveredHpMap[p.id] || 0;

      if (p.partyMemberId) {
        shortRest(p.partyMemberId, spent, recovered);
      }

      if (p.combatantId) {
        const combatant = combatants.find((c) => c.id === p.combatantId);
        if (combatant) {
          const newHp = Math.min(combatant.maxHp, combatant.hp + recovered);
          const updates: Record<string, unknown> = { hp: newHp };

          if (combatant.hp === 0 && newHp > 0) {
            updates.isDying = false;
            updates.isDead = false;
            updates.deathSaves = { successes: 0, failures: 0 };
          }

          if (p.isWarlock && combatant.spellSlots) {
            const resetSlots = { ...combatant.spellSlots };
            Object.keys(resetSlots).forEach((lvl) => {
              const numLvl = Number(lvl);
              if (resetSlots[numLvl]) {
                resetSlots[numLvl] = { ...resetSlots[numLvl], used: 0 };
              }
            });
            updates.spellSlots = resetSlots;
          }

          updateCombatant(combatant.id, updates);
        }
      }
    });

    showToast(t('party.toastShortRestWarlock'));
    closeShortRestModal();
  };

  return (
    <Modal
      isOpen={isShortRestModalOpen}
      onClose={closeShortRestModal}
      size="lg"
      icon={<Flame className="h-5 w-5 text-accent" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>{t('party.shortRestTitle')}</span>
          <Badge variant="accent" size="sm" className="font-mono">
            {t('party.shortRestBadge')}
          </Badge>
        </div>
      }
      subtitle={t('party.shortRestSubtitle')}
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <Button variant="secondary" size="sm" onClick={closeShortRestModal}>
            {t('party.cancelBtn')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={handleCompleteRest}
            icon={<Check className="w-4 h-4" />}
          >
            {t('party.finishShortRestBtn')}
          </Button>
        </div>
      }
      className="select-none"
    >
      <div className="space-y-3">
        {participants.length === 0 ? (
          <EmptyState
            compact
            icon={<Flame className="w-8 h-8 text-dim" />}
            title={t('party.shortRestNoChars')}
          />
        ) : (
          participants.map((p) => {
            const currentDice = p.hitDiceCurrent;
            const maxDice = p.hitDiceMax;
            const diceType = p.hitDiceType;
            const spent = spentDiceMap[p.id] || 0;
            const recovered = recoveredHpMap[p.id] || 0;
            const rolls = rollHistoryMap[p.id] || [];

            const currentHp = p.currentHp;
            const projectedHp = Math.min(p.maxHp, currentHp + recovered);
            const remainingDice = Math.max(0, currentDice - spent);
            const isFullHp = projectedHp >= p.maxHp;
            const modSigned = p.conMod >= 0 ? `+${p.conMod}` : String(p.conMod);
            const modSpaced = p.conMod >= 0 ? `+ ${p.conMod}` : `- ${Math.abs(p.conMod)}`;

            return (
              <Card key={p.id} variant="elevated" className="p-4 border-hairline flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs text-primary shrink-0 border border-border-strong"
                      style={{ backgroundColor: p.color }}
                    >
                      {p.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-semibold text-primary truncate">{p.name}</h4>
                        {p.combatantId && (
                          <Badge variant="info" size="sm" className="font-mono">
                            {t('party.inCombatBadge')}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted truncate tabular-nums">
                        {p.characterClass} • {t('party.constitutionLabel')} {p.conScore} ({modSigned})
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-xs font-mono tabular-nums font-bold text-semantic-heal flex items-center justify-end gap-1">
                      <span>{projectedHp}</span>
                      <span className="text-dim font-normal">/</span>
                      <span>
                        {p.maxHp} {t('party.hpAbbr')}
                      </span>
                      {recovered > 0 && (
                        <span className="text-[11px] text-semantic-heal font-bold ml-1">
                          (+{recovered})
                        </span>
                      )}
                    </div>
                    {p.tempHp > 0 && (
                      <span className="text-[10px] font-mono tabular-nums text-semantic-save">
                        +{p.tempHp} {t('party.tempHpShort')}
                      </span>
                    )}
                  </div>
                </div>

                <HealthBar current={projectedHp} max={p.maxHp} temp={p.tempHp} size="sm" />

                <Card
                  variant="subtle"
                  className="flex items-center justify-between p-2.5 border-hairline gap-2 flex-wrap text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-muted text-xs font-medium">
                      {t('party.hitDiceLabel')}
                    </span>
                    <Badge variant="accent" size="sm" className="font-mono tabular-nums">
                      [{diceType}] {remainingDice} / {maxDice}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleRollHitDie(p)}
                      disabled={remainingDice <= 0 || isFullHp}
                      title={t('party.rollHitDieTooltip', { die: diceType, mod: modSpaced })}
                      icon={<Sparkles className="w-3.5 h-3.5 text-accent" />}
                      className="border-border-accent"
                    >
                      {t('party.rollHitDieBtn', { die: diceType, mod: modSigned })}
                    </Button>

                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => handleAutoRecover(p)}
                      disabled={remainingDice <= 0 || isFullHp}
                      title={t('party.autoHealTooltip')}
                      icon={<HeartPulse className="w-3.5 h-3.5" />}
                    >
                      {t('party.autoHealBtn')}
                    </Button>

                    {spent > 0 && (
                      <Button
                        variant="icon"
                        size="sm"
                        onClick={() => handleResetParticipant(p.id)}
                        title={t('party.resetRollsTooltip')}
                        aria-label={t('party.resetRollsTooltip')}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </Card>

                <div className="flex items-center justify-between text-xs text-muted flex-wrap gap-2 pt-0.5">
                  <div>
                    {rolls.length > 0 && (
                      <span className="font-mono tabular-nums text-secondary text-[11px]">
                        {t('party.rollsPrefix')}{' '}
                        {rolls.map((r) => `${r}${modSigned}`).join(', ')}
                      </span>
                    )}
                  </div>

                  {(p.shortRestResources.length > 0 || p.isWarlock) && (
                    <div className="flex items-center gap-1.5 text-[11px] text-semantic-heal font-mono">
                      <Zap className="w-3 h-3" />
                      <span>{t('party.willRestorePrefix')}</span>
                      <span className="font-semibold">
                        {[
                          ...p.shortRestResources.map((r) => r.name),
                          ...(p.isWarlock ? [t('party.pactMagicSlots')] : []),
                        ].join(', ')}
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </Modal>
  );
};
export default ShortRestModal;
