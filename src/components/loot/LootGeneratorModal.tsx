import React, { useState, useEffect } from 'react';
import {
  Coins,
  Gem,
  Sparkles,
  Swords,
  Check,
  RefreshCw,
  PlusCircle,
  Users,
  Backpack,
  Layers,
  Dices,
  BookOpen,
  UserCheck,
  Target,
  Minus,
  Plus,
} from 'lucide-react';
import { GeneratedLoot, LootMagicItem, LootMode, PartyCoinSplit } from '../../types/loot';
import { lootService } from '../../services/lootService';
import { usePartyStore } from '../../store/partyStore';
import { useCombatStore } from '../../store/combatStore';
import { DMG_MAGIC_TABLES_META, DmgMagicTableId } from '../../data/dmgMagicTables';
import { localizeRarity, localizeItemType } from '../../utils/textUtils';
import { useTranslation } from '../../i18n';
import { Modal } from '../ui/Modal';
import { Tabs, TabItem } from '../ui/Tabs';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

const DMG_MAGIC_TABLES_META_EN: Record<DmgMagicTableId, { name: string; desc: string; tierHint: string }> = {
  A: {
    name: 'Table A (Minor Potions & Cantrips)',
    desc: 'Basic healing potions, 1st-level spell scrolls, bag of holding',
    tierHint: 'CR 0–4 (Common / Minor Uncommon)',
  },
  B: {
    name: 'Table B (Potions, 2nd–3rd Spell Scrolls & Minor Curios)',
    desc: 'Potion of greater healing, giant strength, 2nd–3rd level scrolls, immovable rod',
    tierHint: 'CR 0–10 (Uncommon utility items)',
  },
  C: {
    name: 'Table C (Rare Potions, 4th–5th Spell Scrolls)',
    desc: 'Potion of superior healing, necklace of fireballs, 4th–5th level scrolls',
    tierHint: 'CR 5–16 (Rare consumables & minor relics)',
  },
  D: {
    name: 'Table D (Very Rare Potions & 6th–8th Scrolls)',
    desc: 'Potion of supreme healing, speed, portable hole, high-tier scrolls',
    tierHint: 'CR 11–16 (Very Rare powerful elixirs)',
  },
  E: {
    name: 'Table E (Legendary 9th Scrolls & Elixirs)',
    desc: '9th-level scrolls, sovereign glue, storm giant strength, stat tomes',
    tierHint: 'CR 17+ (Legendary consumables & tomes)',
  },
  F: {
    name: 'Table F (Permanent +1 Weapons, Shields & Cloaks)',
    desc: '+1 weapons, +1 shield, cloak of protection, boots of elvenkind, pearl of power',
    tierHint: 'CR 0–10 (Permanent Uncommon gear)',
  },
  G: {
    name: 'Table G (+2 Weapons, +1 Armor, Rare Blades)',
    desc: '+2 weapon, sun blade, flame tongue, giant belt, cloak of displacement',
    tierHint: 'CR 5–16 (Permanent Rare gear)',
  },
  H: {
    name: 'Table H (+3 Weapons, +2 Armor, Staves of Power)',
    desc: '+3 weapon, staff of power, frost brand, animated shield, dwarven plate',
    tierHint: 'CR 11–16 (Very Rare great relics)',
  },
  I: {
    name: 'Table I (Legendary Artifacts & Blades of the Gods)',
    desc: 'Holy avenger, vorpal sword, staff of the magi, deck of many things',
    tierHint: 'CR 17+ (Legendary weapons & supreme artifacts)',
  },
};

const CR_OPTIONS = [
  { value: '0.25', ru: 'КО 1/4 (Гоблины, скелеты, крысы)', en: 'CR 1/4 (Goblins, skeletons, rats)' },
  { value: '1', ru: 'КО 1 (Лютоволк, шпион, гарпия)', en: 'CR 1 (Dire wolf, spy, harpy)' },
  { value: '2', ru: 'КО 2 (Огр, разбойник-капитан, пегас)', en: 'CR 2 (Ogre, bandit captain, pegasus)' },
  { value: '3', ru: 'КО 3 (Рыцарь, мумия, василиск)', en: 'CR 3 (Knight, mummy, basilisk)' },
  { value: '4', ru: 'КО 4 (Эттин, ламия, призрак)', en: 'CR 4 (Ettin, lamia, ghost)' },
  { value: '5', ru: 'КО 5 (Тролль, гладиатор, элементаль)', en: 'CR 5 (Troll, gladiator, elemental)' },
  { value: '8', ru: 'КО 8 (Молодой зелёный дракон)', en: 'CR 8 (Young green dragon)' },
  { value: '10', ru: 'КО 10 (Аболет, дева, каменный голем)', en: 'CR 10 (Aboleth, stone golem)' },
  { value: '12', ru: 'КО 12 (Архимаг, военачальник)', en: 'CR 12 (Archmage, warlord)' },
  { value: '15', ru: 'КО 15 (Пурпурный червь, мумия-лорд)', en: 'CR 15 (Purple worm, mummy lord)' },
  { value: '17', ru: 'КО 17+ (Взрослый красный дракон, лич)', en: 'CR 17+ (Adult red dragon, lich)' },
];

const HOARD_TIER_OPTIONS = [
  {
    value: '1',
    ru: 'Тир 1 (КО 0–4) — Начальный уровень (Самоцветы 10/50 зм, искусство 25 зм, Таблицы A–G)',
    en: 'Tier 1 (CR 0–4) — Local Heroes (Gems 10/50 gp, art 25 gp, Tables A–G)',
  },
  {
    value: '2',
    ru: 'Тир 2 (КО 5–10) — Герои королевства (Самоцветы 50/100 зм, искусство 250 зм, Таблицы A–H)',
    en: 'Tier 2 (CR 5–10) — Heroes of the Realm (Gems 50/100 gp, art 250 gp, Tables A–H)',
  },
  {
    value: '3',
    ru: 'Тир 3 (КО 11–16) — Защитники мира (Самоцветы 500 зм, искусство 750 зм, Таблицы C–H)',
    en: 'Tier 3 (CR 11–16) — Masters of the Realm (Gems 500 gp, art 750 gp, Tables C–H)',
  },
  {
    value: '4',
    ru: 'Тир 4 (КО 17+) — Легенды мультивселенной (Самоцветы 1000 зм, искусство 750 зм, Таблица I)',
    en: 'Tier 4 (CR 17+) — Masters of the World (Gems 1000 gp, art 750 gp, Table I)',
  },
];

const MAGIC_CATEGORY_OPTIONS = [
  { value: 'Any', ru: 'Любая категория (по правилам DMG)', en: 'Any category (DMG standard)' },
  { value: 'Weapon', ru: 'Оружие', en: 'Weapon' },
  { value: 'Armor', ru: 'Доспехи и щиты', en: 'Armor & Shields' },
  { value: 'Potion', ru: 'Зелья', en: 'Potions' },
  { value: 'Scroll', ru: 'Свитки', en: 'Scrolls' },
  { value: 'Wondrous Item', ru: 'Чудесные предметы', en: 'Wondrous Items' },
  { value: 'Ring', ru: 'Кольца', en: 'Rings' },
  { value: 'Wand', ru: 'Волшебные палочки', en: 'Wands' },
  { value: 'Rod', ru: 'Жезлы', en: 'Rods' },
  { value: 'Staff', ru: 'Посохи', en: 'Staves' },
];

function localizeTierOrCr(tierOrCr: string, isRu: boolean): string {
  if (isRu) return tierOrCr;
  return tierOrCr
    .replace(/^КО\s+/i, 'CR ')
    .replace(/^Тир\s+(\d+)\s*\(КО\s+/i, 'Tier $1 (CR ')
    .replace(/(\d+)\s+противников/i, '$1 foes')
    .replace(/Все категории/g, 'All Categories')
    .replace(/Все редкости/g, 'All Rarities');
}

function localizeBracketInfo(bracket: string, isRu: boolean): string {
  if (isRu) return bracket;
  return bracket
    .replace(/Диапазон\s+\[/g, 'Range [')
    .replace(/Только монеты сокровищницы/g, 'Hoard coins only')
    .replace(/Монеты/g, 'Coins')
    .replace(/самоцветов/g, 'gems')
    .replace(/самоцветы/g, 'gems')
    .replace(/предметов искусства/g, 'art objects')
    .replace(/искусства/g, 'art objects')
    .replace(/искусство/g, 'art')
    .replace(/постоянных предметов/g, 'permanent items')
    .replace(/редких предметов/g, 'rare items')
    .replace(/очень редких предметов/g, 'very rare items')
    .replace(/легендарных артефактов/g, 'legendary artifacts')
    .replace(/из Таблицы/g, 'from Table')
    .replace(/по Таблице/g, 'from Table')
    .replace(/Таблицы/g, 'Table')
    .replace(/бросков/g, 'rolls')
    .replace(/предметов/g, 'items')
    .replace(/КУШ!/g, 'JACKPOT!')
    .replace(/ЛЕГЕНДАРНЫЙ КУШ!/g, 'LEGENDARY JACKPOT!')
    .replace(/Результат:/g, 'Result:')
    .replace(/Бросок обыска/g, 'Search roll')
    .replace(/Скудная добыча \(разбитые кошели, мелочь\)/g, 'Meager loot (broken pouches, copper)')
    .replace(/Стандартная полевая добыча/g, 'Standard field loot')
    .replace(/Богатая добыча офицеров \(\+самоцветы\)/g, 'Rich officer loot (+gems)')
    .replace(/ДЖЕКПОТ! Потайной тайник командира с сокровищами!/g, 'JACKPOT! Hidden commander cache with treasure!')
    .replace(/Выбран предмет #(\d+) из (\d+) подходящих/g, 'Selected item #$1 of $2 matching')
    .replace(/зм(?![а-яё])/gi, 'gp')
    .replace(/см(?![а-яё])/gi, 'sp')
    .replace(/мм(?![а-яё])/gi, 'cp')
    .replace(/пм(?![а-яё])/gi, 'pp')
    .replace(/эм(?![а-яё])/gi, 'ep');
}

function formatPartySplit(split: PartyCoinSplit, isRu: boolean): string {
  if (isRu) return split.summaryRu;
  const extended = split as PartyCoinSplit & { summaryEn?: string };
  if (extended.summaryEn) return extended.summaryEn;
  const count = split.playerCount;
  const eachParts: string[] = [];
  if (split.each.pp && split.each.pp > 0) eachParts.push(`${split.each.pp} pp`);
  if (split.each.gp > 0) eachParts.push(`${split.each.gp} gp`);
  if (split.each.ep && split.each.ep > 0) eachParts.push(`${split.each.ep} ep`);
  if (split.each.sp > 0) eachParts.push(`${split.each.sp} sp`);
  if (split.each.cp > 0) eachParts.push(`${split.each.cp} cp`);

  const remParts: string[] = [];
  if (split.remainder.pp && split.remainder.pp > 0) remParts.push(`${split.remainder.pp} pp`);
  if (split.remainder.gp > 0) remParts.push(`${split.remainder.gp} gp`);
  if (split.remainder.ep && split.remainder.ep > 0) remParts.push(`${split.remainder.ep} ep`);
  if (split.remainder.sp > 0) remParts.push(`${split.remainder.sp} sp`);
  if (split.remainder.cp > 0) remParts.push(`${split.remainder.cp} cp`);

  const eachText = eachParts.length > 0 ? eachParts.join(', ') : '0 gp';
  const remText = remParts.length > 0 ? ` (to party treasury: ${remParts.join(', ')})` : '';
  return `Each (${count} players): ${eachText}${remText}`;
}

interface LootGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LootGeneratorModal: React.FC<LootGeneratorModalProps> = ({ isOpen, onClose }) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';
  const partyMembers = usePartyStore((s) => s.members);
  const updateMember = usePartyStore((s) => s.updateMember);
  const addTreasury = usePartyStore((s) => s.addTreasury);
  const combatants = useCombatStore((s) => s.combatants);

  const [mode, setMode] = useState<LootMode>('individual');
  const [selectedCr, setSelectedCr] = useState<number>(3);
  const [selectedTier, setSelectedTier] = useState<number>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('Any');
  const [selectedMagicTable, setSelectedMagicTable] = useState<DmgMagicTableId>('F');
  const [playerCount, setPlayerCount] = useState<number>(Math.max(1, partyMembers.length || 4));

  const [d100Value, setD100Value] = useState<number>(50);
  const [d100InputText, setD100InputText] = useState<string>('50');
  const [isRollingDie, setIsRollingDie] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lootResult, setLootResult] = useState<GeneratedLoot | null>(null);
  const [addedToTreasury, setAddedToTreasury] = useState<boolean>(false);
  const [assignedItemNotice, setAssignedItemNotice] = useState<string | null>(null);

  useEffect(() => {
    setD100InputText(String(d100Value));
  }, [d100Value]);

  const enemyCombatants = combatants.filter((c) => !c.isPlayer);

  const handleRollD100 = () => {
    setIsRollingDie(true);
    let counter = 0;
    const interval = setInterval(() => {
      counter++;
      const roll = Math.floor(Math.random() * 100) + 1;
      setD100Value(roll);
      setD100InputText(String(roll));
      if (counter > 8) {
        clearInterval(interval);
        setIsRollingDie(false);
      }
    }, 40);
  };

  const handleD100InputChange = (val: string) => {
    setD100InputText(val);
    const parsed = parseInt(val, 10);
    if (!isNaN(parsed)) {
      setD100Value(Math.max(1, Math.min(100, parsed)));
    }
  };

  const setD100Preset = (num: number) => {
    setD100Value(num);
    setD100InputText(String(num));
  };

  const handleGenerate = async () => {
    setIsLoading(true);
    setAddedToTreasury(false);
    setAssignedItemNotice(null);
    try {
      let result: GeneratedLoot;
      if (mode === 'individual') {
        result = await lootService.generateIndividualLoot(selectedCr, playerCount, d100Value);
      } else if (mode === 'hoard') {
        result = await lootService.generateHoardLoot(selectedTier, selectedCategory, playerCount, d100Value);
      } else if (mode === 'magic_table') {
        result = await lootService.generateFromMagicTable(selectedMagicTable, d100Value, playerCount);
      } else {
        const enemies = enemyCombatants.map((e) => ({
          name: e.name,
          maxHp: e.maxHp,
          type: 'enemy',
        }));
        result = await lootService.generateLootFromCombat(enemies, playerCount, d100Value);
      }
      setLootResult(result);
    } catch (e) {
      console.error('Error generating loot:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDepositToTreasury = () => {
    if (!lootResult || addedToTreasury) return;
    const rem = lootResult.partySplit.remainder;
    addTreasury(rem.gp, rem.sp, rem.cp);
    setAddedToTreasury(true);
  };

  const handleGiveItemToPlayer = (item: LootMagicItem, memberId: string) => {
    const member = partyMembers.find((m) => m.id === memberId);
    if (!member) return;

    const itemName = !isRu && item.name_en ? item.name_en : item.name;
    const currentEquipment = member.equipment || [];
    const newEquipment = [...currentEquipment, { id: 'eq-' + Date.now(), name: itemName, quantity: 1 }];
    updateMember(member.id, { equipment: newEquipment });
    setAssignedItemNotice(t('loot.assignedNotice', { item: itemName, hero: member.name }));
    setTimeout(() => setAssignedItemNotice(null), 3000);
  };

  const getRarityBadgeVariant = (rarity?: string) => {
    switch (rarity?.toLowerCase()) {
      case 'uncommon':
        return 'heal' as const;
      case 'rare':
        return 'info' as const;
      case 'very rare':
      case 'very_rare':
        return 'magic' as const;
      case 'legendary':
        return 'accent' as const;
      case 'artifact':
        return 'damage' as const;
      default:
        return 'neutral' as const;
    }
  };

  const modeTabs: TabItem<LootMode>[] = [
    {
      id: 'individual',
      label: t('loot.modeIndividual'),
      icon: <Coins className="w-3.5 h-3.5" />,
    },
    {
      id: 'hoard',
      label: t('loot.modeHoard'),
      icon: <Gem className="w-3.5 h-3.5" />,
    },
    {
      id: 'magic_table',
      label: t('loot.modeMagicTable'),
      icon: <BookOpen className="w-3.5 h-3.5" />,
    },
    {
      id: 'combat',
      label: t('loot.modeCombat', { count: enemyCombatants.length }),
      icon: <Swords className="w-3.5 h-3.5" />,
    },
  ];

  const magicTableOptions = Object.values(DMG_MAGIC_TABLES_META).map((meta) => {
    const enMeta = DMG_MAGIC_TABLES_META_EN[meta.id];
    return {
      value: meta.id,
      label: isRu
        ? `${meta.nameRu} — ${meta.tierHint}`
        : `${enMeta?.name || meta.id} — ${enMeta?.tierHint || meta.tierHint}`,
    };
  });

  const coinDenominations = lootResult
    ? [
        { key: 'pp', amount: lootResult.coins.pp, label: t('loot.coinPpShort'), dotClass: 'bg-semantic-info' },
        { key: 'gp', amount: lootResult.coins.gp, label: t('loot.coinGpShort'), dotClass: 'bg-accent' },
        { key: 'ep', amount: lootResult.coins.ep, label: t('loot.coinEpShort'), dotClass: 'bg-semantic-heal' },
        { key: 'sp', amount: lootResult.coins.sp, label: t('loot.coinSpShort'), dotClass: 'bg-secondary' },
        { key: 'cp', amount: lootResult.coins.cp, label: t('loot.coinCpShort'), dotClass: 'bg-semantic-warning' },
      ].filter((c) => c.amount > 0)
    : [];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="xl"
      icon={<Coins className="w-4 h-4" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>{t('loot.modalTitle')}</span>
          <Badge variant="accent" size="sm">
            {t('encounters.system2024Tag')}
          </Badge>
        </div>
      }
      subtitle={t('loot.modalSubtitle')}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t('common.close')}
        </Button>
      }
    >
      <div className="space-y-5">
        {/* d100 Loot Die Control Hub */}
        <Card variant="elevated" className="border-border-accent/40 p-4 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div
              className={`relative w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-lg border-2 border-border-accent bg-canvas flex flex-col items-center justify-center transition-transform ${
                isRollingDie ? 'scale-105 rotate-6' : ''
              }`}
            >
              <span className="text-[10px] font-semibold text-muted tracking-widest uppercase">
                d100
              </span>
              <span className="text-xl font-bold text-accent font-mono tabular-nums tracking-tight">
                {d100Value}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-primary">{t('loot.tensDieTitle')}</h3>
                <Badge variant="accent" size="sm" className="font-mono">
                  {t('loot.tensFacesBadge')}
                </Badge>
              </div>
              <p className="text-xs text-muted mt-0.5">{t('loot.tensDieDesc')}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto min-w-0">
            <div className="w-24 shrink-0">
              <Input
                type="number"
                numeric
                min={1}
                max={100}
                step={10}
                value={d100InputText}
                onChange={(e) => handleD100InputChange(e.target.value)}
                placeholder="50"
                className="text-center font-semibold text-accent"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 bg-canvas p-1 rounded-md border border-hairline max-w-full">
              {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((preset) => (
                <Button
                  key={preset}
                  variant={d100Value === preset ? 'primary' : 'ghost'}
                  size="xs"
                  active={d100Value === preset}
                  onClick={() => setD100Preset(preset)}
                  className="font-mono tabular-nums min-w-[28px] px-1.5"
                >
                  {preset}
                </Button>
              ))}
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={handleRollD100}
              disabled={isRollingDie}
              title={t('loot.rollD100Tooltip')}
              icon={<Dices className="w-4 h-4" />}
              className="shrink-0"
            >
              {t('loot.rollDie')}
            </Button>
          </div>
        </Card>

        {/* Mode Tabs & Parameters */}
        <Card variant="subtle" className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              items={modeTabs}
              activeId={mode}
              onChange={(id) => setMode(id as LootMode)}
              variant="segmented"
              size="xs"
            />

            <div className="flex items-center gap-2 bg-canvas px-3 py-1.5 rounded-md border border-hairline text-xs">
              <Users className="w-3.5 h-3.5 text-muted" />
              <span className="text-muted">{t('loot.partyMembersColon')}</span>
              <Button
                variant="outline"
                size="xs"
                onClick={() => setPlayerCount((c) => Math.max(1, c - 1))}
                title={t('loot.decreaseMembers')}
                className="px-1.5"
              >
                <Minus className="w-3 h-3" />
              </Button>
              <span className="font-bold text-accent min-w-[16px] text-center font-mono tabular-nums">
                {playerCount}
              </span>
              <Button
                variant="outline"
                size="xs"
                onClick={() => setPlayerCount((c) => Math.min(12, c + 1))}
                title={t('loot.increaseMembers')}
                className="px-1.5"
              >
                <Plus className="w-3 h-3" />
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-hairline">
            {mode === 'individual' && (
              <div>
                <label className="text-xs text-muted mb-1 block">
                  {t('loot.crLabelColon')}
                </label>
                <Select
                  value={String(selectedCr)}
                  onChange={(e) => setSelectedCr(Number(e.target.value))}
                  options={CR_OPTIONS.map((o) => ({ value: o.value, label: isRu ? o.ru : o.en }))}
                />
              </div>
            )}

            {mode === 'hoard' && (
              <>
                <div>
                  <label className="text-xs text-muted mb-1 block">
                    {t('loot.hoardTierColon')}
                  </label>
                  <Select
                    value={String(selectedTier)}
                    onChange={(e) => setSelectedTier(Number(e.target.value))}
                    options={HOARD_TIER_OPTIONS.map((o) => ({
                      value: o.value,
                      label: isRu ? o.ru : o.en,
                    }))}
                  />
                </div>
                <div>
                  <label className="text-xs text-muted mb-1 block">
                    {t('loot.magicCategoryColon')}
                  </label>
                  <Select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    options={MAGIC_CATEGORY_OPTIONS.map((o) => ({
                      value: o.value,
                      label: isRu ? o.ru : o.en,
                    }))}
                  />
                </div>
              </>
            )}

            {mode === 'magic_table' && (
              <div className="md:col-span-2">
                <label className="text-xs text-muted mb-1 block">
                  {t('loot.magicTableColon')}
                </label>
                <Select
                  value={selectedMagicTable}
                  onChange={(e) => setSelectedMagicTable(e.target.value as DmgMagicTableId)}
                  options={magicTableOptions}
                />
                <p className="text-[11px] text-muted mt-1 italic">
                  {isRu
                    ? DMG_MAGIC_TABLES_META[selectedMagicTable]?.descriptionRu
                    : DMG_MAGIC_TABLES_META_EN[selectedMagicTable]?.desc ||
                      DMG_MAGIC_TABLES_META[selectedMagicTable]?.descriptionRu}
                </p>
              </div>
            )}

            {mode === 'combat' && (
              <div className="md:col-span-2 flex items-center gap-2.5 text-xs text-muted bg-canvas p-2.5 rounded-md border border-hairline">
                <Swords className="w-5 h-5 text-semantic-damage shrink-0" />
                <span>
                  {t('loot.combatLootDesc', {
                    count: enemyCombatants.length,
                    roll: d100Value,
                  })}
                </span>
              </div>
            )}

            <div className="flex items-end">
              <Button
                variant="primary"
                size="md"
                onClick={handleGenerate}
                disabled={isLoading}
                className="w-full"
                icon={<RefreshCw className="w-4 h-4" />}
              >
                {t('loot.generateBtnD100', { roll: d100Value })}
              </Button>
            </div>
          </div>
        </Card>

        {assignedItemNotice && (
          <Card variant="subtle" className="p-3 border-semantic-save/40 text-semantic-save text-xs flex items-center gap-2">
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>{assignedItemNotice}</span>
          </Card>
        )}

        {lootResult && (
          <div className="space-y-4">
            {lootResult.bracketInfo && (
              <Card variant="subtle" className="px-4 py-2 border-border-accent/40 text-xs text-accent flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold shrink-0 flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 inline" />
                    <span>
                      {t('loot.d100ResultColon', { roll: lootResult.d100Roll ?? d100Value })}
                    </span>
                  </span>
                  <span className="break-words text-primary">
                    {localizeBracketInfo(lootResult.bracketInfo, isRu)}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted shrink-0">
                  {localizeTierOrCr(lootResult.tierOrCr, isRu)}
                </span>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Card variant="subtle" className="p-4 flex flex-col justify-between min-w-0">
                <div className="text-xs text-muted flex items-center justify-between">
                  <span>{t('loot.totalValueLabel')}</span>
                  <Coins className="w-4 h-4 text-accent shrink-0" />
                </div>
                <div className="mt-2 text-2xl font-bold text-accent font-mono tabular-nums tracking-tight">
                  ~{lootResult.totalGpEquivalent}{' '}
                  <span className="text-sm font-semibold">{t('loot.coinGpShort')}</span>
                </div>
                <div className="text-[11px] text-dim mt-1">
                  {t('loot.modeColon')}
                  {localizeTierOrCr(lootResult.tierOrCr, isRu)}
                </div>
              </Card>

              <Card variant="subtle" className="p-4 md:col-span-2 flex flex-col justify-between min-w-0">
                <div className="text-xs text-muted flex items-center justify-between mb-2 flex-wrap gap-1">
                  <span>{t('loot.coinDropsTitle')}</span>
                  <span className="text-[11px] text-dim">{t('loot.allDenominationsNote')}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {coinDenominations.length > 0 ? (
                    coinDenominations.map((coin) => (
                      <div
                        key={coin.key}
                        className="px-2.5 py-1.5 rounded-md bg-canvas border border-hairline text-primary font-mono tabular-nums text-sm flex items-center gap-1.5 shrink-0"
                      >
                        <span className={`w-2.5 h-2.5 rounded-full inline-block shrink-0 ${coin.dotClass}`} />
                        <span className="font-bold">{coin.amount}</span>
                        <span className="text-xs text-muted">{coin.label}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-dim italic">{t('loot.noCoinsDropped')}</span>
                  )}
                </div>
              </Card>
            </div>

            {lootResult.totalGpEquivalent > 0 && (
              <Card variant="subtle" className="border-semantic-heal/30 p-3.5 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 min-w-0">
                <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                  <Users className="w-4 h-4 text-semantic-heal shrink-0 mt-0.5 sm:mt-0" />
                  <div className="text-xs font-medium text-primary min-w-0 break-words leading-relaxed">
                    <span className="text-semantic-heal font-semibold mr-1.5">
                      {t('loot.splitAcross', { count: lootResult.partySplit.playerCount })}
                    </span>
                    <span className="break-words leading-relaxed">
                      {formatPartySplit(lootResult.partySplit, isRu)}
                    </span>
                  </div>
                </div>

                <Button
                  variant={addedToTreasury ? 'outline' : 'success'}
                  size="sm"
                  onClick={handleDepositToTreasury}
                  disabled={addedToTreasury}
                  icon={
                    addedToTreasury ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <PlusCircle className="w-3.5 h-3.5" />
                    )
                  }
                  className="shrink-0 w-full sm:w-auto"
                >
                  {addedToTreasury ? t('loot.depositedBtn') : t('loot.depositTreasury')}
                </Button>
              </Card>
            )}

            {lootResult.magicItems.length === 0 &&
            lootResult.valuables.length === 0 &&
            lootResult.trinkets.length === 0 ? (
              <Card variant="subtle" className="p-4 text-center text-xs text-dim italic">
                {t('loot.noMagicDropped')}
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lootResult.magicItems.length > 0 && (
                  <Card variant="subtle" className="p-4 space-y-3 min-w-0">
                    <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-semantic-magic shrink-0" />
                      {t('loot.magicItemsCount', { count: lootResult.magicItems.length })}
                    </h3>

                    <div className="space-y-2.5">
                      {lootResult.magicItems.map((item, idx) => {
                        const primaryName = !isRu && item.name_en ? item.name_en : item.name;
                        const secondaryName = !isRu && item.name_en ? item.name : item.name_en;

                        return (
                          <Card key={idx} variant="surface" className="p-3.5 space-y-2">
                            <div className="flex items-start justify-between gap-2 flex-wrap sm:flex-nowrap">
                              <div className="min-w-0 flex-1">
                                <span className="text-sm font-semibold text-primary block break-words leading-snug">
                                  {primaryName}
                                </span>
                                {secondaryName && secondaryName !== primaryName && (
                                  <span className="text-[11px] text-dim italic font-mono block break-words leading-tight mt-0.5">
                                    {secondaryName}
                                  </span>
                                )}
                              </div>
                              <Badge
                                variant={getRarityBadgeVariant(item.rarity)}
                                size="sm"
                                className="shrink-0 whitespace-nowrap"
                              >
                                {localizeRarity(item.rarity, language)}
                              </Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted font-mono">
                              {item.type && (
                                <Badge variant="neutral" size="sm">
                                  {localizeItemType(item.type, language)}
                                </Badge>
                              )}
                              {item.attunement && (
                                <Badge variant="accent" size="sm">
                                  {t('loot.requiresAttunement')}
                                </Badge>
                              )}
                              {item.cost_gp && (
                                <span className="text-accent font-semibold ml-auto shrink-0 whitespace-nowrap tabular-nums">
                                  {item.cost_gp} {t('loot.coinGpShort')}
                                </span>
                              )}
                            </div>

                            {item.tableSource && (
                              <div className="text-[10px] text-dim italic bg-elevated p-1.5 rounded border border-hairline break-words leading-tight">
                                {t('loot.sourceColon')}
                                {localizeBracketInfo(item.tableSource, isRu)}
                              </div>
                            )}

                            {item.desc && (
                              <p
                                className="text-xs text-secondary leading-relaxed mt-1 break-words line-clamp-2 hover:line-clamp-none cursor-pointer transition-all"
                                title={t('loot.expandDescTooltip')}
                              >
                                {item.desc}
                              </p>
                            )}

                            {partyMembers.length > 0 && (
                              <div className="pt-2 border-t border-hairline flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 min-w-0">
                                <span className="text-[11px] text-muted flex items-center gap-1 shrink-0">
                                  <Users className="w-3 h-3" />
                                  {t('loot.giveToHeroColon')}
                                </span>
                                <div className="w-full sm:w-auto sm:min-w-[180px] sm:max-w-[220px]">
                                  <Select
                                    onChange={(e) => {
                                      if (e.target.value) {
                                        handleGiveItemToPlayer(item, e.target.value);
                                        e.target.value = '';
                                      }
                                    }}
                                    defaultValue=""
                                    options={[
                                      { value: '', label: t('loot.selectHeroOption'), disabled: true },
                                      ...partyMembers.map((m) => ({
                                        value: m.id,
                                        label: `${m.name} (${m.characterClass || t('loot.playerFallback')})`,
                                      })),
                                    ]}
                                  />
                                </div>
                              </div>
                            )}
                          </Card>
                        );
                      })}
                    </div>
                  </Card>
                )}

                {(lootResult.valuables.length > 0 || lootResult.trinkets.length > 0) && (
                  <Card variant="subtle" className="p-4 space-y-4 min-w-0">
                    {lootResult.valuables.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-secondary uppercase tracking-wider flex items-center gap-2">
                          <Gem className="w-4 h-4 text-semantic-info shrink-0" />
                          {t('loot.gemsArtCount', { count: lootResult.valuables.length })}
                        </h3>

                        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                          {lootResult.valuables.map((val, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2 rounded-md bg-canvas border border-hairline text-xs gap-2 min-w-0"
                            >
                              <span className="text-primary flex items-center gap-2 min-w-0 break-words flex-1">
                                {val.category === 'gem' ? (
                                  <Gem className="w-3.5 h-3.5 text-semantic-info shrink-0" />
                                ) : (
                                  <Layers className="w-3.5 h-3.5 text-accent shrink-0" />
                                )}
                                <span className="break-words leading-tight">{val.name}</span>
                              </span>
                              <span className="font-mono tabular-nums font-semibold text-accent shrink-0 ml-auto whitespace-nowrap">
                                {val.valueGp} {t('loot.coinGpShort')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {lootResult.trinkets.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-hairline">
                        <h3 className="text-xs font-semibold text-muted uppercase tracking-wider flex items-center gap-2">
                          <Backpack className="w-4 h-4 text-accent shrink-0" />
                          {t('loot.pocketTrinketsCount', { count: lootResult.trinkets.length })}
                        </h3>
                        <div className="space-y-1">
                          {lootResult.trinkets.map((trinket, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded-md bg-canvas border border-hairline text-xs text-muted italic break-words leading-relaxed"
                            >
                              • {trinket}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
