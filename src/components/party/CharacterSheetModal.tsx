import { useState } from 'react';
import { usePartyStore } from '../../store/partyStore';
import { useCombatStore } from '../../store/combatStore';
import { useTranslation } from '../../i18n';
import { audioService } from '../../services/audioService';
import { rollDie, rollDiceFormula } from '../../engine/rolls';
import { resolveCharacterHitDice } from '../../utils/characterCalculations';
import {
  CharacterStats,
  ClassResource,
  PreparedSpell,
  CharacterWeapon,
  EquipmentItem,
} from '../../types/party';
import {
  Shield,
  Zap,
  Sparkles,
  Backpack,
  Activity,
  Award,
  BookOpen,
  Plus,
  Minus,
  Flame,
  Moon,
  FileDown,
} from 'lucide-react';
import { dbService } from '../../services/dbService';
import { ParsedSpell } from '../../types/database';
import { cleanRussianText, DAMAGE_TYPES_EN } from '../../utils/textUtils';
import { downloadTtrpghFile } from '../../services/ttrpghFormat';
import { Badge, Button, Card, HealthBar, Modal, Tabs } from '../ui';
import { SheetMainTab } from './sheet/SheetMainTab';
import { SheetSpellsTab } from './sheet/SheetSpellsTab';
import { SheetSkillsTab } from './sheet/SheetSkillsTab';
import { SheetResourcesTab } from './sheet/SheetResourcesTab';
import { SheetInventoryTab } from './sheet/SheetInventoryTab';

function getMod(score: number): number {
  return Math.floor((score - 10) / 2);
}

function formatMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`;
}

export function CharacterSheetModal() {
  const { t, language } = useTranslation();
  const isEn = language === 'en';

  const {
    members,
    activeSheetMemberId,
    closeCharacterSheet,
    updateMember,
    openShortRestModal,
    longRest,
    showToast,
  } = usePartyStore();

  const [activeTab, setActiveTab] = useState<
    'main' | 'spells' | 'skills' | 'resources' | 'inventory'
  >('main');

  const [selectedSpell, setSelectedSpell] = useState<ParsedSpell | null>(null);

  const [newSpellName, setNewSpellName] = useState('');
  const [newSpellLevel, setNewSpellLevel] = useState(1);
  const [newResourceName, setNewResourceName] = useState('');
  const [newResourceMax, setNewResourceMax] = useState(3);
  const [newResourceReset, setNewResourceReset] = useState<'short' | 'long'>('short');
  const [newWeaponName, setNewWeaponName] = useState('');
  const [newWeaponDamage, setNewWeaponDamage] = useState('1d8+3');
  const [newWeaponType, setNewWeaponType] = useState(isEn ? 'Slashing' : 'Рубящий');
  const [newEqName, setNewEqName] = useState('');
  const [newEqQty, setNewEqQty] = useState(1);

  const member = members.find((m) => m.id === activeSheetMemberId);

  if (!member || !activeSheetMemberId) return null;

  const stats: CharacterStats = member.stats || {
    str: 10,
    dex: 10,
    con: 10,
    int: 10,
    wis: 10,
    cha: 10,
  };

  const pb = member.proficiencyBonus || 2 + Math.floor(((member.level || 1) - 1) / 4);
  const currentHp = member.currentHp !== undefined ? member.currentHp : member.maxHp;
  const tempHp = member.tempHp || 0;

  const resolvedHitDice = resolveCharacterHitDice({
    level: member.level,
    hitDiceCurrent: member.hitDiceCurrent,
    hitDiceMax: member.hitDiceMax,
    hitDiceType: member.hitDiceType,
    characterClass: member.characterClass,
  });
  const hitDiceCurrent = resolvedHitDice.hitDiceCurrent;
  const hitDiceMax = resolvedHitDice.hitDiceMax;
  const hitDiceType = resolvedHitDice.hitDiceType;
  const exhaustion = member.exhaustion || 0;

  const spellAbility = member.spellcastingAbility || 'cha';
  const spellMod = getMod(stats[spellAbility] || 10);
  const defaultSpellAttack = member.spellAttackBonus ?? spellMod + pb;
  const defaultSpellDc = member.spellSaveDc ?? 8 + pb + spellMod;

  const handleRollAbilityCheck = (label: string, mod: number) => {
    const d20 = rollDie(20);
    const total = d20 + mod;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    useCombatStore.getState().addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: member.name,
      actionName: t('sheet.abilityCheckAction', { label }),
      attackRoll: {
        d20,
        modifier: mod,
        total,
        isNat20,
        isNat1,
      },
      note: `1d20(${d20}) ${mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`} = ${total}${
        isNat20 ? t('sheet.critSuccessTag') : isNat1 ? t('sheet.critFailureTag') : ''
      }`,
    });

    audioService.playDiceRoll();
    if (isNat20) audioService.playCriticalHit();
    showToast(t('sheet.toastAbilityCheck', { member: member.name, label, total }));
  };

  const handleRollSavingThrow = (label: string, mod: number) => {
    const d20 = rollDie(20);
    const total = d20 + mod;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    useCombatStore.getState().addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: member.name,
      actionName: t('sheet.savingThrowAction', { label }),
      attackRoll: {
        d20,
        modifier: mod,
        total,
        isNat20,
        isNat1,
      },
      note: `${t('sheet.savingThrowWord')} 1d20(${d20}) ${
        mod >= 0 ? `+ ${mod}` : `- ${Math.abs(mod)}`
      } = ${total}${
        isNat20 ? t('sheet.critSuccessTag') : isNat1 ? t('sheet.critFailureTag') : ''
      }`,
    });

    audioService.playDiceRoll();
    if (isNat20) audioService.playCriticalHit();
    showToast(t('sheet.toastSaveCheck', { member: member.name, label, total }));
  };

  const handleRollSkillCheck = (
    nameRu: string,
    abilityKey: string,
    bonus: number,
    nameEn?: string
  ) => {
    const d20 = rollDie(20);
    const total = d20 + bonus;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const displayName = isEn ? nameEn || nameRu : nameRu;

    useCombatStore.getState().addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: member.name,
      actionName: t('sheet.skillAction', {
        name: displayName,
        ability: abilityKey.toUpperCase(),
      }),
      attackRoll: {
        d20,
        modifier: bonus,
        total,
        isNat20,
        isNat1,
      },
      note: `${t('sheet.skillCheckWord')} 1d20(${d20}) ${
        bonus >= 0 ? `+ ${bonus}` : `- ${Math.abs(bonus)}`
      } = ${total}${
        isNat20 ? t('sheet.critSuccessTag') : isNat1 ? t('sheet.critFailureTag') : ''
      }`,
    });

    audioService.playDiceRoll();
    if (isNat20) audioService.playCriticalHit();
    showToast(t('sheet.toastSkillCheck', { member: member.name, name: displayName, total }));
  };

  const handleRollWeaponAttack = (w: CharacterWeapon) => {
    const d20 = rollDie(20);
    const rawBonus = parseInt((w.attackBonus || '+0').replace('+', ''), 10) || 0;
    const atkTotal = d20 + rawBonus;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;

    const dmgResult = rollDiceFormula(w.damage || '1d8');
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const dmgTypeStr = isEn
      ? DAMAGE_TYPES_EN[w.damageType || ''] || w.damageType || t('sheet.damageWord')
      : w.damageType || t('sheet.damageWord');

    useCombatStore.getState().addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: member.name,
      actionName: t('sheet.attackAction', { name: w.name }),
      attackRoll: {
        d20,
        modifier: rawBonus,
        total: atkTotal,
        isNat20,
        isNat1,
      },
      damageRoll: {
        formula: w.damage || '1d8',
        total: dmgResult.total,
        damageType: dmgTypeStr,
        details: `${w.damage} = ${dmgResult.total}`,
      },
      weaponMastery: w.mastery,
      note: `${t('sheet.attackWord')} ${atkTotal} (1d20+${rawBonus}), ${t(
        'sheet.damageWord'
      )} ${dmgResult.total} [${dmgTypeStr}]${
        w.mastery ? ` (${t('sheet.masteryWord')}: ${w.mastery})` : ''
      }`,
    });

    audioService.playDiceRoll();
    if (isNat20) audioService.playCriticalHit();
    showToast(
      t('sheet.toastWeaponAttack', {
        member: member.name,
        weapon: w.name,
        atk: atkTotal,
        dmg: dmgResult.total,
      })
    );
  };

  const handleRollSpellOrCantrip = (spell: PreparedSpell) => {
    const isCantrip = spell.level === 0;
    const d20 = rollDie(20);
    const atkTotal = d20 + defaultSpellAttack;
    const isNat20 = d20 === 20;
    const isNat1 = d20 === 1;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    useCombatStore.getState().addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: member.name,
      actionName: isCantrip
        ? t('sheet.cantripAction', { name: spell.name })
        : t('sheet.spellAction', { name: spell.name }),
      attackRoll: {
        d20,
        modifier: defaultSpellAttack,
        total: atkTotal,
        isNat20,
        isNat1,
      },
      note: t('sheet.castNote', {
        d20,
        atk: defaultSpellAttack,
        total: atkTotal,
        dc: defaultSpellDc,
      }),
    });

    audioService.playDiceRoll();
    if (isNat20) audioService.playCriticalHit();
    showToast(
      t('sheet.toastSpellCast', {
        member: member.name,
        spell: spell.name,
        atk: atkTotal,
        dc: defaultSpellDc,
      })
    );
  };

  const handleAdjustHp = (delta: number) => {
    const nextHp = Math.max(0, Math.min(member.maxHp, currentHp + delta));
    updateMember(member.id, { currentHp: nextHp });
  };

  const handleAdjustHitDice = (delta: number) => {
    const nextDice = Math.max(0, Math.min(hitDiceMax, hitDiceCurrent + delta));
    updateMember(member.id, { hitDiceCurrent: nextDice });
  };

  const handleSetExhaustion = (lvl: number) => {
    updateMember(member.id, { exhaustion: lvl });
  };

  const handleToggleInspiration = () => {
    updateMember(member.id, { inspiration: !member.inspiration });
  };

  const handleToggleSpellSlot = (level: number, slotIndex: number) => {
    const slots = member.spellSlots || {};
    const lvlSlot = slots[level] || { max: 0, used: 0 };
    const isUsed = slotIndex < lvlSlot.used;
    const newUsed = isUsed
      ? Math.max(0, lvlSlot.used - 1)
      : Math.min(lvlSlot.max, lvlSlot.used + 1);

    updateMember(member.id, {
      spellSlots: {
        ...slots,
        [level]: { ...lvlSlot, used: newUsed },
      },
    });
  };

  const handleAdjustMaxSlots = (level: number, delta: number) => {
    const slots = member.spellSlots || {};
    const lvlSlot = slots[level] || { max: 0, used: 0 };
    const nextMax = Math.max(0, lvlSlot.max + delta);
    const nextUsed = Math.min(nextMax, lvlSlot.used);

    updateMember(member.id, {
      spellSlots: {
        ...slots,
        [level]: { max: nextMax, used: nextUsed },
      },
    });
  };

  const handleToggleSkill = (skillKey: string) => {
    const profs = { ...(member.skillProficiencies || {}) };
    const current = profs[skillKey];
    if (!current) {
      profs[skillKey] = 'proficient';
    } else if (current === 'proficient') {
      profs[skillKey] = 'expertise';
    } else {
      delete profs[skillKey];
    }
    updateMember(member.id, { skillProficiencies: profs });
  };

  const handleToggleSave = (statKey: string) => {
    const saves = [...(member.savingThrowProficiencies || [])];
    const idx = saves.indexOf(statKey);
    if (idx >= 0) {
      saves.splice(idx, 1);
    } else {
      saves.push(statKey);
    }
    updateMember(member.id, { savingThrowProficiencies: saves });
  };

  const handleAdjustResource = (resId: string, delta: number) => {
    const resList = (member.resources || []).map((r) => {
      if (r.id !== resId) return r;
      return {
        ...r,
        current: Math.max(0, Math.min(r.max, r.current + delta)),
      };
    });
    updateMember(member.id, { resources: resList });
  };

  const handleAddResource = () => {
    if (!newResourceName.trim()) return;
    const newRes: ClassResource = {
      id: `res-${Date.now()}`,
      name: newResourceName.trim(),
      current: newResourceMax,
      max: newResourceMax,
      resetOn: newResourceReset,
    };
    updateMember(member.id, {
      resources: [...(member.resources || []), newRes],
    });
    setNewResourceName('');
  };

  const handleRemoveResource = (resId: string) => {
    updateMember(member.id, {
      resources: (member.resources || []).filter((r) => r.id !== resId),
    });
  };

  const handleAddSpell = () => {
    if (!newSpellName.trim()) return;
    const newSpell: PreparedSpell = {
      name: newSpellName.trim(),
      level: newSpellLevel,
      prepared: true,
    };
    updateMember(member.id, {
      preparedSpells: [...(member.preparedSpells || []), newSpell],
    });
    setNewSpellName('');
  };

  const handleRemoveSpell = (idx: number) => {
    const list = [...(member.preparedSpells || [])];
    list.splice(idx, 1);
    updateMember(member.id, { preparedSpells: list });
  };

  const handleToggleSpellPrepared = (idx: number) => {
    const list = [...(member.preparedSpells || [])];
    list[idx] = { ...list[idx], prepared: !list[idx].prepared };
    updateMember(member.id, { preparedSpells: list });
  };

  const handleOpenSpellDetails = async (spellName: string) => {
    try {
      const results = await dbService.searchSpells(spellName, undefined, undefined, 5);
      if (results && results.length > 0) {
        const found =
          results.find(
            (s) =>
              s.name_ru?.toLowerCase() === spellName.toLowerCase() ||
              s.name_en?.toLowerCase() === spellName.toLowerCase()
          ) || results[0];
        setSelectedSpell(found);
      } else {
        setSelectedSpell({
          id: `spell-${spellName}`,
          name_ru: spellName,
          name_en: spellName,
          level: 1,
          school: 'Evocation',
          school_ru: 'Воплощение',
          casting_time: t('sheet.fallbackAction'),
          range: t('sheet.fallbackRange'),
          duration: t('sheet.fallbackDuration'),
          description_ru: t('sheet.fallbackDesc'),
          description_en: t('sheet.fallbackDesc'),
        } as unknown as ParsedSpell);
      }
    } catch (e) {
      console.warn('Could not fetch spell info:', e);
    }
  };

  const handleAddWeapon = () => {
    if (!newWeaponName.trim()) return;
    const weapon: CharacterWeapon = {
      id: `w-${Date.now()}`,
      name: newWeaponName.trim(),
      damage: newWeaponDamage.trim(),
      damageType: newWeaponType,
    };
    updateMember(member.id, {
      weapons: [...(member.weapons || []), weapon],
    });
    setNewWeaponName('');
  };

  const handleRemoveWeapon = (id: string) => {
    updateMember(member.id, {
      weapons: (member.weapons || []).filter((w) => w.id !== id),
    });
  };

  const handleAddEquipment = () => {
    if (!newEqName.trim()) return;
    const item: EquipmentItem = {
      id: `eq-${Date.now()}`,
      name: newEqName.trim(),
      quantity: newEqQty,
    };
    updateMember(member.id, {
      equipment: [...(member.equipment || []), item],
    });
    setNewEqName('');
    setNewEqQty(1);
  };

  const handleRemoveEquipment = (id: string) => {
    updateMember(member.id, {
      equipment: (member.equipment || []).filter((e) => e.id !== id),
    });
  };

  const handleToggleAttunementSlot = (slotIdx: number) => {
    const defaultName = t('sheet.emptySlot');
    const slots = [
      ...(member.attunementSlots || [
        { id: '1', name: defaultName, attuned: false },
        { id: '2', name: defaultName, attuned: false },
        { id: '3', name: defaultName, attuned: false },
      ]),
    ];
    while (slots.length < 3) {
      slots.push({ id: `att-${slots.length + 1}`, name: defaultName, attuned: false });
    }
    slots[slotIdx] = { ...slots[slotIdx], attuned: !slots[slotIdx].attuned };
    updateMember(member.id, { attunementSlots: slots });
  };

  const sheetTabs = [
    { id: 'main' as const, label: t('sheet.tabMain'), icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'spells' as const, label: t('sheet.tabSpells'), icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'skills' as const, label: t('sheet.tabSkills'), icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'resources' as const, label: t('sheet.tabResources'), icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'inventory' as const, label: t('sheet.tabInventory'), icon: <Backpack className="w-3.5 h-3.5" /> },
  ];

  return (
    <>
      <Modal
        isOpen={Boolean(member && activeSheetMemberId)}
        onClose={closeCharacterSheet}
        size="xl"
        icon={
          <div
            className="w-8 h-8 rounded-full border border-border-accent flex items-center justify-center text-xs font-bold text-primary shrink-0 overflow-hidden bg-cover bg-center"
            style={{
              backgroundColor: member.color || '#10B981',
              backgroundImage: member.avatarUrl ? `url(${member.avatarUrl})` : undefined,
            }}
          >
            {!member.avatarUrl && member.name.slice(0, 2).toUpperCase()}
          </div>
        }
        title={
          <div className="flex items-center gap-2 flex-wrap">
            <span>{member.name}</span>
            <Badge variant="accent" size="sm" className="font-mono tabular-nums">
              {t('sheet.lvlPrefix')} {member.level || 1}
            </Badge>
          </div>
        }
        subtitle={`${member.species || t('party.defaultSpecies')} • ${
          member.characterClass || t('party.defaultAdventurerClass')
        }`}
        headerActions={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button
              variant="success"
              size="xs"
              onClick={() => {
                downloadTtrpghFile(member, member.avatarUrl);
                showToast(t('sheet.exportToast', { name: member.name }));
              }}
              title={t('party.exportMemberTooltip')}
              icon={<FileDown className="w-3.5 h-3.5" />}
            >
              <span className="hidden sm:inline">{t('party.exportTtrpgh')}</span>
            </Button>

            <Button
              variant="secondary"
              size="xs"
              onClick={() => openShortRestModal(member.id)}
              title={t('party.shortRestBtnTooltip')}
              icon={<Flame className="w-3.5 h-3.5 text-semantic-warning" />}
            >
              <span className="hidden sm:inline">{t('party.shortRestShortBtn')}</span>
            </Button>

            <Button
              variant="info"
              size="xs"
              onClick={longRest}
              title={t('party.longRestBtnTooltip')}
              icon={<Moon className="w-3.5 h-3.5" />}
            >
              <span className="hidden sm:inline">{t('party.longRestShortBtn')}</span>
            </Button>
          </div>
        }
        bodyClassName="p-0 flex flex-col overflow-hidden"
        className="select-none"
      >
        {/* Top Summary Strip */}
        <div className="px-4 sm:px-5 py-3 bg-surface border-b border-hairline space-y-2.5 shrink-0">
          <HealthBar current={currentHp} max={member.maxHp} temp={tempHp} size="sm" />

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2 text-center">
            <Card
              variant="subtle"
              className="p-2 border-hairline flex flex-col items-center justify-center"
            >
              <span className="text-[9px] uppercase font-semibold text-muted">
                {t('sheet.acLabel')}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <Shield className="w-4 h-4 text-accent" />
                <span className="font-mono tabular-nums text-base font-bold text-primary">
                  {member.ac}
                </span>
              </div>
            </Card>

            <Card
              variant="subtle"
              className="p-2 border-hairline flex flex-col items-center justify-center"
            >
              <span className="text-[9px] uppercase font-semibold text-muted">
                {t('sheet.proficiencyLabel')}
              </span>
              <span className="font-mono tabular-nums text-base font-bold text-accent mt-0.5">
                +{pb}
              </span>
            </Card>

            <Card
              variant="subtle"
              className="p-2 border-hairline flex flex-col items-center justify-center"
            >
              <span className="text-[9px] uppercase font-semibold text-muted">
                {t('sheet.speedLabel')}
              </span>
              <span className="font-mono tabular-nums text-xs font-bold text-semantic-save mt-1 truncate">
                {member.speed || t('party.defaultSpeed')}
              </span>
            </Card>

            <Card
              variant={member.inspiration ? 'elevated' : 'interactive'}
              role="button"
              tabIndex={0}
              onClick={handleToggleInspiration}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleToggleInspiration();
                }
              }}
              className={`p-2 flex flex-col items-center justify-center cursor-pointer transition-colors ${
                member.inspiration
                  ? 'border-border-accent bg-accent-subtle'
                  : 'border-hairline text-muted'
              }`}
              title={t('sheet.inspirationTooltip')}
            >
              <span className="text-[9px] uppercase font-semibold text-muted">
                {t('sheet.inspirationLabel')}
              </span>
              <div className="flex items-center gap-1 mt-0.5 font-bold text-xs">
                <Sparkles
                  className={`w-3.5 h-3.5 ${member.inspiration ? 'text-accent' : 'text-dim'}`}
                />
                <span className={member.inspiration ? 'text-accent' : 'text-dim'}>
                  {member.inspiration ? t('sheet.yes') : t('sheet.no')}
                </span>
              </div>
            </Card>

            <Card
              variant="subtle"
              className="p-2 border-hairline flex flex-col items-center justify-center col-span-2 sm:col-span-1"
            >
              <div className="flex items-center justify-between w-full text-[9px] uppercase font-semibold text-muted mb-0.5">
                <span>{t('sheet.hpLabel')}</span>
                {tempHp > 0 && (
                  <span className="text-semantic-save font-mono tabular-nums">+{tempHp}</span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => handleAdjustHp(-1)}
                  title={t('sheet.decreaseHp')}
                  aria-label={t('sheet.decreaseHp')}
                  className="w-5 h-5 min-w-0 min-h-0"
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <span className="font-mono tabular-nums text-xs font-bold text-semantic-heal">
                  {currentHp} / {member.maxHp}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => handleAdjustHp(1)}
                  title={t('sheet.increaseHp')}
                  aria-label={t('sheet.increaseHp')}
                  className="w-5 h-5 min-w-0 min-h-0"
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </div>
            </Card>

            <Card
              variant="subtle"
              className="p-2 border-hairline flex flex-col items-center justify-center"
            >
              <span className="text-[9px] uppercase font-semibold text-muted">
                {t('sheet.hitDiceLabel')}
              </span>
              <div className="flex items-center gap-1 mt-0.5">
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => handleAdjustHitDice(-1)}
                  disabled={hitDiceCurrent <= 0}
                  title={t('sheet.spendHitDie')}
                  aria-label={t('sheet.spendHitDie')}
                  className="w-5 h-5 min-w-0 min-h-0"
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <span className="font-mono tabular-nums text-xs font-bold text-accent">
                  [{hitDiceType}] {hitDiceCurrent}/{hitDiceMax}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => handleAdjustHitDice(1)}
                  disabled={hitDiceCurrent >= hitDiceMax}
                  title={t('sheet.recoverHitDie')}
                  aria-label={t('sheet.recoverHitDie')}
                  className="w-5 h-5 min-w-0 min-h-0"
                >
                  <Plus className="w-3 h-3" />
                </Button>
              </div>
            </Card>

            <Card
              variant="subtle"
              className="p-2 border-hairline flex flex-col items-center justify-center"
            >
              <span className="text-[9px] uppercase font-semibold text-muted">
                {t('sheet.exhaustionLabel')}
              </span>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5, 6].map((lvl) => (
                  <Button
                    key={lvl}
                    variant={exhaustion >= lvl ? 'danger' : 'ghost'}
                    size="xs"
                    onClick={() => handleSetExhaustion(exhaustion === lvl ? lvl - 1 : lvl)}
                    className={`w-4 h-4 min-w-0 min-h-0 p-0 rounded-full text-[9px] font-mono tabular-nums font-bold ${
                      exhaustion >= lvl ? 'bg-semantic-damage text-primary' : 'bg-elevated text-dim'
                    }`}
                    title={t('sheet.exhaustionLvl', { lvl })}
                  >
                    {lvl}
                  </Button>
                ))}
              </div>
            </Card>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-2 bg-surface border-b border-hairline shrink-0 overflow-x-auto no-scrollbar">
          <Tabs
            variant="underline"
            size="sm"
            items={sheetTabs}
            activeId={activeTab}
            onChange={setActiveTab}
          />
        </div>

        {/* Active Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'main' && (
            <SheetMainTab
              member={member}
              stats={stats}
              getMod={getMod}
              formatMod={formatMod}
              onRollAbilityCheck={handleRollAbilityCheck}
              onRollWeaponAttack={handleRollWeaponAttack}
              onUpdateNotes={(notes) => updateMember(member.id, { notes })}
            />
          )}

          {activeTab === 'spells' && (
            <SheetSpellsTab
              member={member}
              defaultSpellAttack={defaultSpellAttack}
              defaultSpellDc={defaultSpellDc}
              formatMod={formatMod}
              newSpellName={newSpellName}
              newSpellLevel={newSpellLevel}
              onChangeNewSpellName={setNewSpellName}
              onChangeNewSpellLevel={setNewSpellLevel}
              onChangeSpellcastingAbility={(ability) =>
                updateMember(member.id, { spellcastingAbility: ability })
              }
              onAdjustMaxSlots={handleAdjustMaxSlots}
              onToggleSpellSlot={handleToggleSpellSlot}
              onAddSpell={handleAddSpell}
              onToggleSpellPrepared={handleToggleSpellPrepared}
              onOpenSpellDetails={handleOpenSpellDetails}
              onRollSpellOrCantrip={handleRollSpellOrCantrip}
              onRemoveSpell={handleRemoveSpell}
            />
          )}

          {activeTab === 'skills' && (
            <SheetSkillsTab
              member={member}
              stats={stats}
              pb={pb}
              getMod={getMod}
              formatMod={formatMod}
              onToggleSave={handleToggleSave}
              onRollSavingThrow={handleRollSavingThrow}
              onToggleSkill={handleToggleSkill}
              onRollSkillCheck={handleRollSkillCheck}
            />
          )}

          {activeTab === 'resources' && (
            <SheetResourcesTab
              member={member}
              newResourceName={newResourceName}
              newResourceMax={newResourceMax}
              newResourceReset={newResourceReset}
              onChangeName={setNewResourceName}
              onChangeMax={setNewResourceMax}
              onChangeReset={setNewResourceReset}
              onAddResource={handleAddResource}
              onRemoveResource={handleRemoveResource}
              onAdjustResource={handleAdjustResource}
            />
          )}

          {activeTab === 'inventory' && (
            <SheetInventoryTab
              member={member}
              newWeaponName={newWeaponName}
              newWeaponDamage={newWeaponDamage}
              newWeaponType={newWeaponType}
              newEqName={newEqName}
              newEqQty={newEqQty}
              onChangeWeaponName={setNewWeaponName}
              onChangeWeaponDamage={setNewWeaponDamage}
              onChangeWeaponType={setNewWeaponType}
              onChangeEqName={setNewEqName}
              onChangeEqQty={setNewEqQty}
              onToggleAttunementSlot={handleToggleAttunementSlot}
              onAddWeapon={handleAddWeapon}
              onRemoveWeapon={handleRemoveWeapon}
              onRollWeaponAttack={handleRollWeaponAttack}
              onAddEquipment={handleAddEquipment}
              onRemoveEquipment={handleRemoveEquipment}
            />
          )}
        </div>
      </Modal>

      {selectedSpell && (
        <Modal
          isOpen={Boolean(selectedSpell)}
          onClose={() => setSelectedSpell(null)}
          size="md"
          zIndexClassName="z-[60]"
          title={
            <div className="flex items-center gap-2 flex-wrap">
              <span>
                {cleanRussianText(
                  isEn
                    ? selectedSpell.name_en || selectedSpell.name_ru
                    : selectedSpell.name_ru || selectedSpell.name_en
                )}
              </span>
              {(isEn ? selectedSpell.name_ru : selectedSpell.name_en) && (
                <span className="text-xs text-muted font-normal italic">
                  ({isEn ? selectedSpell.name_ru : selectedSpell.name_en})
                </span>
              )}
            </div>
          }
          subtitle={
            selectedSpell.level === 0
              ? `${t('sheet.cantripBadge')}, ${
                  isEn
                    ? selectedSpell.school || selectedSpell.school_ru || ''
                    : selectedSpell.school_ru || selectedSpell.school || ''
                }`
              : `${t('sheet.levelOption', { lvl: selectedSpell.level })}, ${
                  isEn
                    ? selectedSpell.school || selectedSpell.school_ru || ''
                    : selectedSpell.school_ru || selectedSpell.school || ''
                }`
          }
        >
          <div className="space-y-3.5 text-xs">
            <Card variant="subtle" className="grid grid-cols-2 gap-2.5 p-3 border-hairline">
              <div>
                <span className="text-muted text-[10px] block">{t('sheet.castingTime')}</span>
                <span className="font-semibold text-primary">
                  {cleanRussianText(selectedSpell.casting_time || t('sheet.fallbackAction'))}
                </span>
              </div>
              <div>
                <span className="text-muted text-[10px] block">{t('sheet.range')}</span>
                <span className="font-semibold text-primary">
                  {cleanRussianText(selectedSpell.range || t('sheet.fallbackRange'))}
                </span>
              </div>
              <div>
                <span className="text-muted text-[10px] block">{t('sheet.components')}</span>
                <span className="font-semibold text-primary">
                  {[
                    selectedSpell.components_v ? t('sheet.compV') : null,
                    selectedSpell.components_s ? t('sheet.compS') : null,
                    selectedSpell.components_m ? t('sheet.compM') : null,
                  ]
                    .filter(Boolean)
                    .join(', ') || `${t('sheet.compV')}, ${t('sheet.compS')}`}
                  {(isEn
                    ? selectedSpell.materials_en || selectedSpell.materials_ru
                    : selectedSpell.materials_ru || selectedSpell.materials_en)
                    ? ` (${
                        isEn
                          ? selectedSpell.materials_en || selectedSpell.materials_ru
                          : selectedSpell.materials_ru || selectedSpell.materials_en
                      })`
                    : ''}
                </span>
              </div>
              <div>
                <span className="text-muted text-[10px] block">{t('sheet.duration')}</span>
                <span className="font-semibold text-primary flex items-center gap-1">
                  {selectedSpell.concentration && (
                    <span className="text-semantic-save text-[10px]">{t('sheet.concPrefix')}</span>
                  )}
                  {cleanRussianText(selectedSpell.duration || t('sheet.fallbackDuration'))}
                </span>
              </div>
            </Card>

            <div className="text-xs text-secondary leading-relaxed space-y-2 whitespace-pre-wrap">
              <p>
                {cleanRussianText(
                  isEn
                    ? selectedSpell.description_en || selectedSpell.description_ru || ''
                    : selectedSpell.description_ru || selectedSpell.description_en || ''
                )}
              </p>
              {((isEn ? selectedSpell.higher_levels_en : selectedSpell.higher_levels_ru) ||
                selectedSpell.higher_levels_ru ||
                selectedSpell.higher_levels_en) && (
                <Card variant="subtle" className="p-2.5 border-border-accent text-[11px] text-accent">
                  <strong>{t('sheet.atHigherLevels')}</strong>
                  <span>
                    {cleanRussianText(
                      (isEn
                        ? selectedSpell.higher_levels_en || selectedSpell.higher_levels_ru
                        : selectedSpell.higher_levels_ru || selectedSpell.higher_levels_en) || ''
                    )}
                  </span>
                </Card>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
