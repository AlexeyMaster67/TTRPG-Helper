import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Swords,
  Heart,
  Activity,
  Check,
  Crosshair,
  ChevronRight,
  Sparkles,
  BookOpen,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { Combatant } from '../../types/combat';
import { DamageType, ConditionType } from '../../types/dnd5e';
import { CONDITIONS_2024_DATA } from '../../engine/conditions';
import {
  cleanRussianText,
  cleanEnglishText,
  localizeDamageType,
  localizeMonsterName,
  localizeActionName,
} from '../../utils/textUtils';
import { computeDamageWithDefenses } from '../../utils/attackParser';
import { broadcastService } from '../../services/broadcastService';
import { resolveTokenUrl } from '../../services/tokenResolver';
import { useTranslation } from '../../i18n';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  Switch,
  Tabs,
  TabItem,
} from '../ui';

interface PlayerActionResultPanelProps {
  player: Combatant;
}

type ActionTab = 'damage' | 'heal' | 'condition';

const COMMON_DAMAGE_TYPES: DamageType[] = [
  'slashing',
  'piercing',
  'bludgeoning',
  'fire',
  'radiant',
  'force',
  'lightning',
  'necrotic',
  'cold',
  'poison',
  'acid',
  'psychic',
  'thunder',
];

export function PlayerActionResultPanel({ player }: PlayerActionResultPanelProps) {
  const { t, language } = useTranslation();

  const {
    combatants,
    currentTargetId,
    setCurrentTargetId,
    applyDamage,
    applyHealing,
    addCondition,
    addDiceLog,
    nextTurn,
  } = useCombatStore();

  const [activeTab, setActiveTab] = useState<ActionTab>('damage');
  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
    };
  }, []);

  const showFeedback = (message: string) => {
    setFeedback(message);
    if (feedbackTimerRef.current !== null) {
      clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 3500);
  };

  const getCombatantDisplayName = (c?: Combatant | null) => {
    if (!c) return '';
    if (language === 'en') {
      return c.name_en || localizeMonsterName(c.name, 'en') || c.name;
    }
    return cleanRussianText(c.nameRu || c.name);
  };

  const livingEnemies = useMemo(
    () => combatants.filter((c) => !c.isPlayer && !c.isDead && c.hp > 0),
    [combatants]
  );

  const livingAllies = useMemo(
    () => combatants.filter((c) => c.isPlayer && !c.isDead),
    [combatants]
  );

  const [selectedTargetId, setSelectedTargetId] = useState<string>(() => {
    if (currentTargetId && livingEnemies.some((e) => e.id === currentTargetId)) {
      return currentTargetId;
    }
    return livingEnemies[0]?.id || '';
  });

  useEffect(() => {
    if (currentTargetId && livingEnemies.some((e) => e.id === currentTargetId)) {
      setSelectedTargetId(currentTargetId);
    } else if (!selectedTargetId && livingEnemies.length > 0) {
      setSelectedTargetId(livingEnemies[0].id);
    }
  }, [currentTargetId, livingEnemies, selectedTargetId]);

  const [damageInput, setDamageInput] = useState<string>('0');
  const [damageType, setDamageType] = useState<DamageType>('slashing');
  const [isCrit, setIsCrit] = useState<boolean>(false);
  const [attackRollNote, setAttackRollNote] = useState<string>('');

  const [healingTargetId, setHealingTargetId] = useState<string>(() => player.id);
  const [healInput, setHealInput] = useState<string>('8');

  const [conditionTargetId, setConditionTargetId] = useState<string>(() => {
    return selectedTargetId || livingEnemies[0]?.id || '';
  });
  const [selectedCondition, setSelectedCondition] = useState<ConditionType>('Prone');
  const [isRefExpanded, setIsRefExpanded] = useState<boolean>(false);

  const selectedTarget = combatants.find((c) => c.id === selectedTargetId);
  const selectedAlly = combatants.find((c) => c.id === healingTargetId);

  const tabItems: TabItem<ActionTab>[] = useMemo(
    () => [
      {
        id: 'damage',
        label: t('playerAction.tabDamage'),
        icon: <Swords className="h-3.5 w-3.5 text-semantic-damage" />,
        title: t('playerAction.tabDamageTitle'),
      },
      {
        id: 'heal',
        label: t('playerAction.tabHeal'),
        icon: <Heart className="h-3.5 w-3.5 text-semantic-heal" />,
        title: t('playerAction.tabHealTitle'),
      },
      {
        id: 'condition',
        label: t('playerAction.tabCondition'),
        icon: <Activity className="h-3.5 w-3.5 text-semantic-save" />,
        title: t('playerAction.tabCondTitle'),
      },
    ],
    [t]
  );

  const damageTypeOptions = useMemo(
    () =>
      COMMON_DAMAGE_TYPES.map((dt) => ({
        value: dt,
        label: localizeDamageType(dt, language),
      })),
    [language]
  );

  const conditionOptions = useMemo(
    () =>
      Object.entries(CONDITIONS_2024_DATA).map(([key, info]) => ({
        value: key,
        label:
          language === 'en'
            ? `${info.nameEn} (${info.nameRu})`
            : `${info.nameRu} (${info.nameEn})`,
      })),
    [language]
  );

  const addDamageDelta = (delta: number) => {
    const current = parseInt(damageInput, 10) || 0;
    const next = Math.max(0, current + delta);
    setDamageInput(String(next));
  };

  const halveDamage = () => {
    const current = parseInt(damageInput, 10) || 0;
    setDamageInput(String(Math.floor(current / 2)));
  };

  const handleApplyDamage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedTarget) {
      setFeedback(t('playerAction.errSelectTarget'));
      return;
    }

    const dmgAmount = parseInt(damageInput, 10);
    if (isNaN(dmgAmount) || dmgAmount <= 0) {
      setFeedback(t('playerAction.errEnterDamage'));
      return;
    }

    const defense = computeDamageWithDefenses(dmgAmount, damageType, selectedTarget);
    const effectiveDmg = defense.finalDmg;

    applyDamage(selectedTarget.id, [{ amount: effectiveDmg, type: damageType }], isCrit, true);

    let concPrompt: any = undefined;
    if (selectedTarget.isConcentrating) {
      const dc = Math.max(10, Math.floor(effectiveDmg / 2));
      concPrompt = {
        targetId: selectedTarget.id,
        targetName: getCombatantDisplayName(selectedTarget),
        dc,
      };
    }

    const playerName = getCombatantDisplayName(player);
    const targetName = getCombatantDisplayName(selectedTarget);
    const dmgTypeLocalized = localizeDamageType(damageType, language);

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      combatantName: playerName,
      actionName: isCrit ? t('playerAction.logCritHit') : t('playerAction.logAttackHit'),
      targetName,
      targetId: selectedTarget.id,
      isHit: true,
      effectiveDamage: effectiveDmg,
      attackRoll: attackRollNote.trim()
        ? {
            d20: isCrit ? 20 : 10,
            modifier: 0,
            total: parseInt(attackRollNote, 10) || 20,
            isNat20: isCrit,
            isNat1: false,
          }
        : undefined,
      damageRoll: {
        formula: t('playerAction.tableEntryFormula', { amount: dmgAmount }),
        total: effectiveDmg,
        damageType: dmgTypeLocalized,
        details: t('playerAction.tableDamageDetails', {
          amount: effectiveDmg,
          type: dmgTypeLocalized,
        }),
      },
      note: defense.notice || (isCrit ? t('playerAction.tableCritNote') : undefined),
      concentrationPrompt: concPrompt,
    });

    broadcastService.send({
      type: 'BROADCAST_ROLL',
      payload: {
        id: crypto.randomUUID(),
        title: t('playerAction.broadcastStrikeTitle', { player: playerName }),
        formula: `${effectiveDmg} ${dmgTypeLocalized}`,
        total: effectiveDmg,
        resultDisplay: t('playerAction.broadcastStrikeResult', {
          player: playerName,
          amount: effectiveDmg,
          type: dmgTypeLocalized,
          target: targetName,
          crit: isCrit ? t('combatServices.sliceCritTag') : '',
        }),
        isCritical: isCrit,
        timestamp: Date.now(),
      },
    });

    showFeedback(
      t('playerAction.feedbackDealtDamage', {
        amount: effectiveDmg,
        type: dmgTypeLocalized,
        target: targetName,
      })
    );
    setDamageInput('0');
    setIsCrit(false);
    setAttackRollNote('');
  };

  const handleApplyHealing = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedAlly) {
      setFeedback(t('playerAction.errSelectAlly'));
      return;
    }

    const amount = parseInt(healInput, 10);
    if (isNaN(amount) || amount <= 0) {
      setFeedback(t('playerAction.errEnterHeal'));
      return;
    }

    applyHealing(selectedAlly.id, amount);

    const playerName = getCombatantDisplayName(player);
    const allyName = getCombatantDisplayName(selectedAlly);
    const hpUnit = t('combat.hpShort');

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      combatantName: playerName,
      actionName: t('playerAction.logHealingAction'),
      targetName: allyName,
      targetId: selectedAlly.id,
      isHit: true,
      effectiveDamage: -amount,
      damageRoll: {
        formula: `${amount} ${hpUnit}`,
        total: amount,
        damageType: t('playerAction.tabHeal'),
        details: t('playerAction.restoredDetails', { amount }),
      },
    });

    broadcastService.send({
      type: 'BROADCAST_ROLL',
      payload: {
        id: crypto.randomUUID(),
        title: t('playerAction.broadcastHealTitle', { player: playerName }),
        formula: `+${amount} ${hpUnit}`,
        total: amount,
        resultDisplay: t('playerAction.broadcastHealResult', {
          player: playerName,
          amount,
          target: allyName,
        }),
        timestamp: Date.now(),
      },
    });

    showFeedback(
      t('playerAction.feedbackHealed', { amount, target: allyName })
    );
  };

  const handleApplyCondition = () => {
    const tgt = combatants.find((c) => c.id === conditionTargetId);
    if (!tgt) {
      setFeedback(t('playerAction.errSelectCondTarget'));
      return;
    }

    addCondition(tgt.id, { type: selectedCondition });

    const playerName = getCombatantDisplayName(player);
    const tgtName = getCombatantDisplayName(tgt);
    const condName =
      language === 'en'
        ? CONDITIONS_2024_DATA[selectedCondition]?.nameEn || selectedCondition
        : CONDITIONS_2024_DATA[selectedCondition]?.nameRu || selectedCondition;

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      combatantName: playerName,
      actionName: t('playerAction.logCondAction'),
      targetName: tgtName,
      targetId: tgt.id,
      isHit: true,
      effectiveDamage: 0,
      note: t('playerAction.logCondNote', { cond: condName }),
    });

    broadcastService.send({
      type: 'BROADCAST_ROLL',
      payload: {
        id: crypto.randomUUID(),
        title: t('playerAction.broadcastCondTitle', { player: playerName }),
        formula: condName,
        total: 0,
        resultDisplay: t('playerAction.broadcastCondResult', {
          player: playerName,
          cond: condName,
          target: tgtName,
        }),
        timestamp: Date.now(),
      },
    });

    showFeedback(
      t('playerAction.feedbackCondApplied', { cond: condName, target: tgtName })
    );
  };

  const playerNameDisplay = getCombatantDisplayName(player);
  const selectedCondLabel =
    language === 'en'
      ? CONDITIONS_2024_DATA[selectedCondition]?.nameEn || selectedCondition
      : CONDITIONS_2024_DATA[selectedCondition]?.nameRu || selectedCondition;

  return (
    <div className="flex flex-col space-y-4 pt-2">
      <Card variant="subtle" className="flex flex-col gap-1.5 border-semantic-heal/35 bg-semantic-heal/10 p-3">
        <div className="flex min-w-0 items-center justify-between gap-1.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="shrink-0 rounded bg-semantic-heal/20 p-1 text-semantic-heal">
              <Sparkles className="h-4 w-4" />
            </span>
            <span
              className="min-w-0 truncate text-xs font-bold text-primary"
              title={t('playerAction.playerTurnBanner', { name: playerNameDisplay })}
            >
              {t('playerAction.playerTurnBanner', { name: playerNameDisplay })}
            </span>
          </div>
          <Badge variant="heal" size="sm" className="shrink-0 whitespace-nowrap font-mono">
            {t('playerAction.tableRollsTag')}
          </Badge>
        </div>
        <p className="text-[11px] leading-snug text-secondary break-words [overflow-wrap:anywhere]">
          {t('playerAction.tableRollsHint')}
        </p>
      </Card>

      {feedback && (
        <Card
          variant="elevated"
          className="flex items-center gap-2 border-semantic-heal/60 bg-semantic-heal/10 p-2.5 text-xs text-semantic-heal"
        >
          <Check className="h-4 w-4 shrink-0" />
          <span className="break-words [overflow-wrap:anywhere]">{feedback}</span>
        </Card>
      )}

      <Tabs
        variant="underline"
        fullWidth
        items={tabItems}
        activeId={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'damage' && (
        <form onSubmit={handleApplyDamage} className="space-y-3.5">
          <div>
            <label className="mb-1.5 flex min-w-0 items-center justify-between gap-1 text-[11px] font-semibold text-secondary">
              <span className="flex min-w-0 items-center gap-1 truncate">
                <Crosshair className="h-3.5 w-3.5 shrink-0 text-accent" />
                <span className="truncate">{t('playerAction.stepSelectMonster')}</span>
              </span>
              {selectedTarget && (
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-accent">
                  {t('combat.ac')} {selectedTarget.ac} • {selectedTarget.hp}/{selectedTarget.maxHp}{' '}
                  {t('combat.hpShort')}
                </span>
              )}
            </label>

            {livingEnemies.length === 0 ? (
              <EmptyState
                compact
                icon={<Crosshair className="h-5 w-5 text-muted" />}
                title={t('playerAction.noActiveEnemies')}
              />
            ) : (
              <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto rounded-md border border-hairline bg-canvas p-1.5 sm:grid-cols-2">
                {livingEnemies.map((enemy) => {
                  const isSelected = enemy.id === selectedTargetId;
                  const token = resolveTokenUrl(enemy.name, enemy.nameRu, enemy.tokenUrl);
                  const enemyDisplayName = getCombatantDisplayName(enemy);

                  return (
                    <Button
                      key={enemy.id}
                      variant={isSelected ? 'danger' : 'secondary'}
                      size="sm"
                      active={isSelected}
                      onClick={() => {
                        setSelectedTargetId(enemy.id);
                        setCurrentTargetId(enemy.id);
                      }}
                      className="h-auto justify-start gap-2 px-2 py-1.5 text-left"
                      title={enemyDisplayName}
                    >
                      <div className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full border border-hairline bg-surface">
                        {token ? (
                          <img src={token} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[9px] font-bold">
                            {(enemy.nameRu || enemy.name).slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold leading-tight">
                          {enemyDisplayName}
                        </div>
                        <div className="truncate font-mono text-[10px] text-muted">
                          {t('combat.ac')} {enemy.ac} • {enemy.hp} {t('combat.hpShort')}
                        </div>
                      </div>
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <Card variant="subtle" className="space-y-3 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="truncate text-xs font-semibold text-primary">
                {t('playerAction.stepDamageDealt')}
              </label>
              <Switch
                size="sm"
                checked={isCrit}
                onChange={setIsCrit}
                label={
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-accent">
                    <Sparkles className="h-3 w-3" />
                    <span>{t('playerAction.nat20Crit')}</span>
                  </span>
                }
              />
            </div>

            <div className="flex min-w-0 items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Input
                  type="number"
                  numeric
                  min={0}
                  value={damageInput}
                  onChange={(e) => setDamageInput(e.target.value)}
                  placeholder="0"
                  className="min-h-[38px] pr-10 text-base font-bold text-accent"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs font-bold text-muted">
                  {t('combat.hpShort')}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => addDamageDelta(1)}
                  title={t('playerAction.plus1DmgTitle')}
                  className="font-mono font-bold"
                >
                  +1
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => addDamageDelta(5)}
                  title={t('playerAction.plus5DmgTitle')}
                  className="font-mono font-bold"
                >
                  +5
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => addDamageDelta(10)}
                  title={t('playerAction.plus10DmgTitle')}
                  className="font-mono font-bold"
                >
                  +10
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={halveDamage}
                  title={t('playerAction.halfDmgTitle')}
                  className="font-mono font-bold text-accent"
                >
                  ½
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDamageInput('0')}
                  title={t('playerAction.resetDmgTitle')}
                  className="font-mono text-muted hover:text-semantic-damage"
                >
                  C
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <span className="mb-1 block text-[10px] leading-none text-muted">
                  {t('playerAction.damageTypeColon')}
                </span>
                <Select
                  value={damageType}
                  onChange={(e) => setDamageType(e.target.value as DamageType)}
                  options={damageTypeOptions}
                />
              </div>

              <div>
                <span className="mb-1 block text-[10px] leading-none text-muted">
                  {t('playerAction.attackTotalColon')}
                </span>
                <Input
                  type="text"
                  value={attackRollNote}
                  onChange={(e) => setAttackRollNote(e.target.value)}
                  placeholder={t('playerAction.attackTotalPlaceholder')}
                  className="font-mono"
                />
              </div>
            </div>
          </Card>

          <Button
            type="submit"
            variant="danger"
            size="md"
            icon={<Crosshair className="h-4 w-4 shrink-0" />}
            disabled={!selectedTarget || (parseInt(damageInput, 10) || 0) <= 0}
            className="w-full"
            title={
              selectedTarget
                ? t('playerAction.deductDamageCta', {
                    amount: damageInput,
                    target: getCombatantDisplayName(selectedTarget),
                  })
                : t('playerAction.selectTargetAndDamage')
            }
          >
            <span className="truncate">
              {selectedTarget
                ? t('playerAction.deductDamageCta', {
                    amount: damageInput,
                    target: getCombatantDisplayName(selectedTarget),
                  })
                : t('playerAction.selectTargetAndDamage')}
            </span>
          </Button>
        </form>
      )}

      {activeTab === 'heal' && (
        <form onSubmit={handleApplyHealing} className="space-y-3.5">
          <div>
            <label className="mb-1.5 flex min-w-0 items-center justify-between gap-1 text-[11px] font-semibold text-secondary">
              <span className="truncate">{t('playerAction.healingRecipientLabel')}</span>
              {selectedAlly && (
                <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-semantic-heal">
                  {selectedAlly.hp}/{selectedAlly.maxHp} {t('combat.hpShort')}
                </span>
              )}
            </label>
            <div className="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto rounded-md border border-hairline bg-canvas p-1.5 sm:grid-cols-2">
              {livingAllies.map((ally) => {
                const isSelected = ally.id === healingTargetId;
                const allyDisplayName = getCombatantDisplayName(ally);
                return (
                  <Button
                    key={ally.id}
                    variant={isSelected ? 'success' : 'secondary'}
                    size="sm"
                    active={isSelected}
                    onClick={() => setHealingTargetId(ally.id)}
                    className="h-auto justify-between px-2.5 py-1.5 text-left"
                    title={allyDisplayName}
                  >
                    <span className="min-w-0 flex-1 truncate text-xs">{allyDisplayName}</span>
                    <span className="ml-1 shrink-0 whitespace-nowrap font-mono text-[10px] text-muted">
                      {ally.hp}/{ally.maxHp}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>

          <Card variant="subtle" className="space-y-2 p-3">
            <label className="block truncate text-xs font-semibold text-primary">
              {t('playerAction.healthToRestoreLabel')}
            </label>
            <div className="flex min-w-0 items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Input
                  type="number"
                  numeric
                  min={1}
                  value={healInput}
                  onChange={(e) => setHealInput(e.target.value)}
                  className="min-h-[38px] pr-10 text-lg font-bold text-semantic-heal"
                />
                <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-xs font-bold text-muted">
                  {t('combat.hpShort')}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHealInput(String((parseInt(healInput, 10) || 0) + 5))}
                  title={`+5 ${t('combat.hpShort')}`}
                  className="font-mono font-bold text-semantic-heal"
                >
                  +5
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHealInput(String((parseInt(healInput, 10) || 0) + 10))}
                  title={`+10 ${t('combat.hpShort')}`}
                  className="font-mono font-bold text-semantic-heal"
                >
                  +10
                </Button>
              </div>
            </div>
          </Card>

          <Button
            type="submit"
            variant="success"
            size="md"
            icon={<Heart className="h-4 w-4 shrink-0" />}
            disabled={!selectedAlly || (parseInt(healInput, 10) || 0) <= 0}
            className="w-full"
          >
            <span className="truncate">
              {selectedAlly
                ? t('playerAction.restoreTargetCta', {
                    amount: healInput,
                    target: getCombatantDisplayName(selectedAlly),
                  })
                : t('playerAction.restoreFallbackCta', { amount: healInput })}
            </span>
          </Button>
        </form>
      )}

      {activeTab === 'condition' && (
        <div className="space-y-3.5">
          <div>
            <label className="mb-1.5 block truncate text-[11px] font-semibold text-secondary">
              {t('playerAction.condTargetLabel')}
            </label>
            <Select
              value={conditionTargetId}
              onChange={(e) => setConditionTargetId(e.target.value)}
            >
              <optgroup label={t('playerAction.groupMonsters')}>
                {livingEnemies.map((e) => (
                  <option key={e.id} value={e.id} className="bg-surface text-primary">
                    {getCombatantDisplayName(e)} ({t('combat.ac')} {e.ac})
                  </option>
                ))}
              </optgroup>
              <optgroup label={t('playerAction.groupPlayers')}>
                {livingAllies.map((a) => (
                  <option key={a.id} value={a.id} className="bg-surface text-primary">
                    {getCombatantDisplayName(a)}
                  </option>
                ))}
              </optgroup>
            </Select>
          </div>

          <Card variant="subtle" className="space-y-2 p-3">
            <label className="block truncate text-xs font-semibold text-primary">
              {t('playerAction.dnd2024CondLabel')}
            </label>
            <Select
              value={selectedCondition}
              onChange={(e) => setSelectedCondition(e.target.value as ConditionType)}
              options={conditionOptions}
            />
            <p className="mt-1 text-[11px] leading-relaxed text-muted break-words [overflow-wrap:anywhere]">
              {language === 'en'
                ? CONDITIONS_2024_DATA[selectedCondition]?.descriptionEn ||
                  CONDITIONS_2024_DATA[selectedCondition]?.descriptionRu
                : CONDITIONS_2024_DATA[selectedCondition]?.descriptionRu}
            </p>
          </Card>

          <Button
            variant="info"
            size="md"
            icon={<Check className="h-4 w-4 shrink-0" />}
            onClick={handleApplyCondition}
            className="w-full"
          >
            <span className="truncate">
              {t('playerAction.applyNamedCondition', { cond: selectedCondLabel })}
            </span>
          </Button>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
        <span className="truncate text-[11px] text-muted">
          {t('playerAction.finishedActionPrompt')}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => nextTurn()}
          title={t('playerAction.endPlayerTurnTitle')}
          className="shrink-0 whitespace-nowrap"
        >
          <span>{t('playerAction.endPlayerTurnBtn')}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </Button>
      </div>

      {(player.statblock?.traits || player.statblock?.actions) && (
        <div className="border-t border-hairline pt-2">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setIsRefExpanded(!isRefExpanded)}
            className="w-full justify-between px-1 text-[11px]"
          >
            <span className="flex min-w-0 items-center gap-1 font-semibold">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate">{t('playerAction.abilityRefTitle')}</span>
            </span>
            <span className="ml-1 shrink-0 text-muted">
              {isRefExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </span>
          </Button>

          {isRefExpanded && (
            <div className="mt-2 space-y-2 rounded-md border border-hairline bg-canvas p-2.5 text-xs">
              {player.statblock?.actions?.map((act: any, i: number) => {
                const actionTitle =
                  language === 'en'
                    ? act.name_en || localizeActionName(act.name, 'en')
                    : cleanRussianText(act.name);
                const actionDesc =
                  language === 'en'
                    ? act.desc_en || cleanEnglishText(act.desc)
                    : cleanRussianText(act.desc);
                return (
                  <div
                    key={i}
                    className="border-b border-hairline pb-1.5 text-secondary last:border-b-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center justify-between gap-1.5 font-bold text-primary">
                      <span className="min-w-0 flex-1 truncate" title={actionTitle}>
                        {actionTitle}
                      </span>
                      {act.damage_type && (
                        <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-muted">
                          {localizeDamageType(act.damage_type, language)}
                        </span>
                      )}
                    </div>
                    {actionDesc && (
                      <div className="mt-0.5 text-[11px] leading-relaxed text-muted break-words [overflow-wrap:anywhere]">
                        {actionDesc}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
