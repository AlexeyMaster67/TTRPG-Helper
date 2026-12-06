import { useState, useMemo } from 'react';
import { useCombatStore } from '../../store/combatStore';
import { localizeDamageType } from '../../utils/textUtils';
import { rollDiceFormula } from '../../engine/rolls';
import { DamageType } from '../../types/dnd5e';
import { getLocalizedName, useTranslation } from '../../i18n';
import {
  Modal,
  Card,
  SectionHeader,
  Input,
  Select,
  Tabs,
  RangeSlider,
  Switch,
  Badge,
  Button,
} from '../ui';
import { Users, Swords, Shield, Sparkles, Copy, Check, Flame } from 'lucide-react';

/**
 * Official DMG Chapter 8 "Handling Mobs" table:
 * Maps required d20 roll to hit (Target AC - Attack Bonus) to number of attackers needed for 1 hit.
 */
export function getDmgAttackersNeeded(d20Needed: number): number {
  if (d20Needed <= 5) return 1;
  if (d20Needed <= 12) return 2;
  if (d20Needed <= 14) return 3;
  if (d20Needed <= 16) return 4;
  if (d20Needed <= 18) return 5;
  if (d20Needed === 19) return 10;
  return 20;
}

const DAMAGE_TYPES: DamageType[] = [
  'slashing',
  'piercing',
  'bludgeoning',
  'fire',
  'cold',
  'necrotic',
  'radiant',
  'poison',
  'force',
];

export function MobCombatModal() {
  const { isMobModalOpen, setMobModalOpen, combatants, applyDamage, addCombatLog, roundCounter } = useCombatStore();
  const { t, language } = useTranslation();

  const [mobName, setMobName] = useState('');
  const [mobCount, setMobCount] = useState(12);
  const [attackBonus, setAttackBonus] = useState(4);
  const [advantageMode, setAdvantageMode] = useState<'normal' | 'advantage' | 'disadvantage'>('normal');
  const [targetId, setTargetId] = useState<string>('');
  const [customAc, setCustomAc] = useState(15);
  const [damageFormula, setDamageFormula] = useState('1d6+2');
  const [avgDamage, setAvgDamage] = useState(5);
  const [useLiveDice, setUseLiveDice] = useState(false);
  const [damageType, setDamageType] = useState<DamageType>('piercing');
  const [copied, setCopied] = useState(false);
  const [lastResult, setLastResult] = useState<{
    hits: number;
    totalDamage: number;
    details: string;
  } | null>(null);

  const resolvedMobName = mobName.trim() || t('mobCombat.defaultMobName');

  const target = useMemo(() => {
    return combatants.find((c) => c.id === targetId) || null;
  }, [combatants, targetId]);

  const effectiveAc = target ? target.ac : customAc;

  const effectiveBonus = useMemo(() => {
    if (advantageMode === 'advantage') return attackBonus + 5;
    if (advantageMode === 'disadvantage') return attackBonus - 5;
    return attackBonus;
  }, [attackBonus, advantageMode]);

  const d20Needed = useMemo(() => {
    return Math.max(1, effectiveAc - effectiveBonus);
  }, [effectiveAc, effectiveBonus]);

  const attackersNeeded = useMemo(() => {
    return getDmgAttackersNeeded(d20Needed);
  }, [d20Needed]);

  const hitsScored = useMemo(() => {
    return Math.floor(mobCount / attackersNeeded);
  }, [mobCount, attackersNeeded]);

  const nonPlayerAttackers = useMemo(() => combatants.filter((c) => !c.isPlayer), [combatants]);

  const handleSelectAttackerCombatant = (cid: string) => {
    const c = combatants.find((item) => item.id === cid);
    if (!c) return;
    const name = getLocalizedName(c, language);
    setMobName(t('mobCombat.hordePrefix', { name }));

    const firstAction = c.statblock?.actions?.[0];
    if (firstAction) {
      if (firstAction.attack_bonus !== undefined && firstAction.attack_bonus !== null) {
        setAttackBonus(firstAction.attack_bonus);
      }
      if (firstAction.damage_dice) {
        const bonusPart = firstAction.damage_bonus ? `+${firstAction.damage_bonus}` : '';
        setDamageFormula(`${firstAction.damage_dice}${bonusPart}`);
      }
      if (firstAction.damage_type) {
        setDamageType(firstAction.damage_type.toLowerCase() as DamageType);
      }
    }
  };

  const handleApplyDamage = () => {
    if (hitsScored <= 0) {
      setLastResult({
        hits: 0,
        totalDamage: 0,
        details: t('mobCombat.zeroHitsAlert'),
      });
      return;
    }

    let totalDmg = 0;
    let rollDetails = '';

    if (useLiveDice && damageFormula) {
      const rolledAmounts: number[] = [];
      for (let i = 0; i < hitsScored; i++) {
        const r = rollDiceFormula(damageFormula);
        rolledAmounts.push(r.total);
        totalDmg += r.total;
      }
      rollDetails = t('mobCombat.liveRollsDetails', {
        hits: hitsScored,
        rolls: rolledAmounts.join(', '),
        total: totalDmg,
      });
    } else {
      totalDmg = hitsScored * avgDamage;
      rollDetails = t('mobCombat.avgRollsDetails', {
        hits: hitsScored,
        avg: avgDamage,
        total: totalDmg,
      });
    }

    const targetName = target
      ? getLocalizedName(target, language)
      : t('mobCombat.manualTargetName', { ac: effectiveAc });

    if (target) {
      applyDamage(target.id, [{ amount: totalDmg, type: damageType }], false, false);
    }

    addCombatLog({
      type: 'mob_attack',
      round: roundCounter || 1,
      actorName: resolvedMobName,
      targetName,
      text: t('mobCombat.logText', {
        mob: resolvedMobName,
        count: mobCount,
        target: targetName,
        hits: hitsScored,
        total: totalDmg,
        type: localizeDamageType(damageType, language),
      }),
      details: t('mobCombat.logDetails', {
        ac: effectiveAc,
        bonus: attackBonus,
        needed: d20Needed,
        ratio: attackersNeeded,
        details: rollDetails,
      }),
      value: totalDmg,
    });

    setLastResult({
      hits: hitsScored,
      totalDamage: totalDmg,
      details: rollDetails,
    });
  };

  const handleCopySummary = async () => {
    const targetName = target
      ? getLocalizedName(target, language)
      : `${t('mobCombat.acShort')} ${effectiveAc}`;
    const modeLabel =
      advantageMode === 'advantage'
        ? t('mobCombat.advMode')
        : advantageMode === 'disadvantage'
        ? t('mobCombat.disadvMode')
        : t('mobCombat.normalMode');

    const text = [
      t('mobCombat.clipTitle'),
      t('mobCombat.clipAttackers', { mob: resolvedMobName, count: mobCount, bonus: attackBonus }),
      t('mobCombat.clipTarget', { target: targetName, ac: effectiveAc }),
      t('mobCombat.clipMode', { mode: modeLabel }),
      t('mobCombat.clipD20Needed', { needed: d20Needed }),
      t('mobCombat.clipRatio', { ratio: attackersNeeded }),
      t('mobCombat.clipHits', { hits: hitsScored, count: mobCount }),
      t('mobCombat.clipTotalDmg', {
        damage: hitsScored * avgDamage,
        type: localizeDamageType(damageType, language),
      }),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const attackerOptions = [
    { value: '', label: t('mobCombat.copyFromRoster') },
    ...nonPlayerAttackers.map((c) => ({
      value: c.id,
      label: getLocalizedName(c, language),
    })),
  ];

  const targetOptions = [
    { value: '', label: t('mobCombat.manualTargetAc') },
    ...combatants.map((c) => ({
      value: c.id,
      label: `${c.isPlayer ? t('mobCombat.playerPrefix') : t('mobCombat.monsterPrefix')}${getLocalizedName(c, language)} — ${t('mobCombat.acShort')} ${c.ac} (${c.hp}/${c.maxHp} ${t('mobCombat.hpShort')})`,
    })),
  ];

  const advantageTabs = [
    { id: 'normal' as const, label: t('mobCombat.normalMode') },
    { id: 'advantage' as const, label: t('mobCombat.advMode') },
    { id: 'disadvantage' as const, label: t('mobCombat.disadvMode') },
  ];

  const damageTypeOptions = DAMAGE_TYPES.map((dt) => ({
    value: dt,
    label: localizeDamageType(dt, language),
  }));

  return (
    <Modal
      isOpen={isMobModalOpen}
      onClose={() => setMobModalOpen(false)}
      size="lg"
      icon={<Users className="w-4 h-4" />}
      title={
        <span className="flex items-center gap-2">
          <span>{t('mobCombat.title')}</span>
          <Badge variant="accent" size="sm">
            {t('mobCombat.badgeDmgRules')}
          </Badge>
        </span>
      }
      subtitle={t('mobCombat.subtitle')}
      footer={
        <div className="flex items-center justify-between gap-2 w-full">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopySummary}
            title={t('mobCombat.copySummaryTitle')}
            icon={
              copied ? (
                <Check className="w-3.5 h-3.5 text-semantic-heal" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-accent" />
              )
            }
          >
            <span className={copied ? 'text-semantic-heal font-semibold' : undefined}>
              {copied ? t('mobCombat.copiedBtn') : t('mobCombat.copySummaryBtn')}
            </span>
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setMobModalOpen(false)}>
              {t('mobCombat.cancelBtn')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleApplyDamage}
              disabled={hitsScored <= 0}
              icon={<Flame className="w-3.5 h-3.5" />}
            >
              {t('mobCombat.applyDamageBtn', { damage: hitsScored * avgDamage })}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-xs select-none">
        <Card variant="subtle" className="p-3.5 flex flex-col gap-3">
          <SectionHeader
            icon={<Swords className="w-3.5 h-3.5 text-accent" />}
            title={t('mobCombat.attackingMobHeading')}
            action={
              nonPlayerAttackers.length > 0 ? (
                <div className="w-52">
                  <Select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) handleSelectAttackerCombatant(e.target.value);
                    }}
                    options={attackerOptions}
                    className="h-7 min-h-[28px] text-[11px]"
                  />
                </div>
              ) : undefined
            }
            className="mb-0 pb-2"
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.mobNameLabel')}</span>
              <Input
                type="text"
                value={mobName}
                placeholder={t('mobCombat.defaultMobName')}
                onChange={(e) => setMobName(e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-muted">{t('mobCombat.mobCountLabel')}</span>
                <span className="font-mono tabular-nums font-bold text-accent">{mobCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <RangeSlider
                  min={1}
                  max={40}
                  value={mobCount}
                  onChange={(e) => setMobCount(parseInt(e.target.value, 10))}
                />
                <Input
                  type="number"
                  numeric
                  min={1}
                  max={100}
                  value={mobCount}
                  onChange={(e) => setMobCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-16 text-center"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.attackBonusPlus')}</span>
              <Input
                type="number"
                numeric
                value={attackBonus}
                onChange={(e) => setAttackBonus(parseInt(e.target.value, 10) || 0)}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-muted">{t('mobCombat.modifierLabel')}</span>
            <Tabs
              variant="segmented"
              size="xs"
              items={advantageTabs}
              activeId={advantageMode}
              onChange={setAdvantageMode}
            />
          </div>
        </Card>

        <Card variant="subtle" className="p-3.5 flex flex-col gap-3">
          <SectionHeader
            icon={<Shield className="w-3.5 h-3.5 text-semantic-save" />}
            title={t('mobCombat.attackTargetHeading')}
            className="mb-0 pb-2"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.selectCombatantTarget')}</span>
              <Select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                options={targetOptions}
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.targetAc')}</span>
              <Input
                type="number"
                numeric
                min={1}
                max={35}
                value={effectiveAc}
                disabled={Boolean(target)}
                onChange={(e) => setCustomAc(parseInt(e.target.value, 10) || 10)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-hairline">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.damageFormulaLabel')}</span>
              <Input
                type="text"
                numeric
                value={damageFormula}
                onChange={(e) => setDamageFormula(e.target.value)}
                placeholder="1d6+2"
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.avgDamagePerHit')}</span>
              <Input
                type="number"
                numeric
                min={1}
                disabled={useLiveDice}
                value={avgDamage}
                onChange={(e) => setAvgDamage(parseInt(e.target.value, 10) || 1)}
              />
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[11px] text-muted">{t('mobCombat.damageTypeLabel')}</span>
              <Select
                value={damageType}
                onChange={(e) => setDamageType(e.target.value as DamageType)}
                options={damageTypeOptions}
              />
            </div>
          </div>

          <div className="pt-2 border-t border-hairline">
            <Switch
              size="sm"
              checked={useLiveDice}
              onChange={setUseLiveDice}
              label={t('mobCombat.useLiveDice')}
              description={t('mobCombat.useLiveDiceHint')}
            />
          </div>
        </Card>

        <Card variant="elevated" active className="p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-hairline pb-2">
            <span className="font-semibold text-accent uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('mobCombat.dmgRuleCalcHeading')}</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-secondary">
              {t('mobCombat.needsD20Label')}{' '}
              <strong className="text-primary font-bold">{d20Needed}+</strong> ({t('mobCombat.acShort')} {effectiveAc}{' '}
              {effectiveBonus >= 0 ? `- ${effectiveBonus}` : `+ ${Math.abs(effectiveBonus)}`})
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2.5 bg-canvas rounded-md border border-hairline">
              <div className="text-[10px] text-muted">{t('mobCombat.ratioLabel')}</div>
              <div className="font-mono text-xs font-semibold text-primary mt-0.5 tabular-nums">
                {t('mobCombat.ratioValue', { count: attackersNeeded })}
              </div>
            </div>

            <div className="p-2.5 bg-canvas rounded-md border border-hairline">
              <div className="text-[10px] text-muted">{t('mobCombat.mobAttacksLabel')}</div>
              <div className="font-mono text-sm font-bold text-primary mt-0.5 tabular-nums">{mobCount}</div>
            </div>

            <div className="p-2.5 bg-canvas rounded-md border border-semantic-heal/30">
              <div className="text-[10px] text-semantic-heal font-semibold">{t('mobCombat.hitsUpper')}</div>
              <div className="font-mono text-lg font-bold text-semantic-heal tabular-nums">{hitsScored}</div>
            </div>

            <div className="p-2.5 bg-canvas rounded-md border border-semantic-damage/30">
              <div className="text-[10px] text-semantic-damage font-semibold">{t('mobCombat.totalDamageUpper')}</div>
              <div className="font-mono text-lg font-bold text-semantic-damage tabular-nums">
                {hitsScored * avgDamage}
              </div>
            </div>
          </div>

          {lastResult && (
            <div className="bg-canvas p-2.5 rounded-md border border-semantic-heal/40 text-[11px] text-semantic-heal flex items-center justify-between gap-2">
              <span className="font-mono">{lastResult.details}</span>
              <Check className="w-4 h-4 flex-shrink-0" />
            </div>
          )}
        </Card>
      </div>
    </Modal>
  );
}
