import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Folder,
  Swords,
  Plus,
  Trash2,
  X,
  Search,
  Download,
  Upload,
  Layers,
  Sparkles,
  CheckCircle2,
  Skull,
  Shield,
  Users,
  Minus,
} from 'lucide-react';
import { useEncounterStore } from '../../store/encounterStore';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { useSettingsStore } from '../../store/settingsStore';
import { EncounterDifficulty, EncounterCombatantPreset } from '../../types/encounter';
import {
  getPartyThresholds,
  getXpForCr,
  getMonsterMultiplier,
  getDifficultyLabel,
  isDnd2024System,
} from '../../services/encounterService';
import { DatabaseService } from '../../services/dbService';
import { useTranslation } from '../../i18n';
import { Modal } from '../ui/Modal';
import { Tabs, TabItem } from '../ui/Tabs';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';

interface QuickMonster {
  name: string;
  nameRu: string;
  cr: string;
  ac: number;
  hp: number;
  initBonus: number;
  speed: string;
}

const FALLBACK_MONSTERS: QuickMonster[] = [
  { name: 'Goblin', nameRu: 'Гоблин', cr: '1/4', ac: 15, hp: 7, initBonus: 2, speed: '30 ft.' },
  { name: 'Skeleton', nameRu: 'Скелет', cr: '1/4', ac: 13, hp: 13, initBonus: 2, speed: '30 ft.' },
  { name: 'Zombie', nameRu: 'Зомби', cr: '1/4', ac: 8, hp: 22, initBonus: -2, speed: '20 ft.' },
  { name: 'Kobold', nameRu: 'Кобольд', cr: '1/8', ac: 12, hp: 5, initBonus: 2, speed: '30 ft.' },
  { name: 'Cultist', nameRu: 'Культист', cr: '1/8', ac: 12, hp: 9, initBonus: 1, speed: '30 ft.' },
  { name: 'Bandit', nameRu: 'Бандит', cr: '1/8', ac: 12, hp: 11, initBonus: 1, speed: '30 ft.' },
  { name: 'Orc', nameRu: 'Орк', cr: '1/2', ac: 13, hp: 15, initBonus: 1, speed: '30 ft.' },
  { name: 'Dire Wolf', nameRu: 'Лютоволк', cr: '1', ac: 14, hp: 37, initBonus: 2, speed: '50 ft.' },
  { name: 'Ghoul', nameRu: 'Вурдалак', cr: '1', ac: 12, hp: 22, initBonus: 2, speed: '30 ft.' },
  { name: 'Bugbear', nameRu: 'Медвежатник', cr: '1', ac: 16, hp: 27, initBonus: 2, speed: '30 ft.' },
  { name: 'Ogre', nameRu: 'Огр', cr: '2', ac: 11, hp: 59, initBonus: -1, speed: '40 ft.' },
  { name: 'Gargoyle', nameRu: 'Гаргулья', cr: '2', ac: 15, hp: 52, initBonus: 0, speed: '30 ft., fly 60 ft.' },
  { name: 'Cult Fanatic', nameRu: 'Фанатик культа', cr: '2', ac: 13, hp: 33, initBonus: 2, speed: '30 ft.' },
  { name: 'Basilisk', nameRu: 'Василиск', cr: '3', ac: 15, hp: 52, initBonus: -1, speed: '20 ft.' },
  { name: 'Minotaur', nameRu: 'Минотавр', cr: '3', ac: 14, hp: 76, initBonus: 0, speed: '40 ft.' },
  { name: 'Ghost', nameRu: 'Призрак', cr: '4', ac: 11, hp: 45, initBonus: 1, speed: '0 ft., fly 40 ft.' },
  { name: 'Troll', nameRu: 'Тролль', cr: '5', ac: 15, hp: 84, initBonus: 1, speed: '30 ft.' },
  { name: 'Mage', nameRu: 'Маг', cr: '6', ac: 12, hp: 40, initBonus: 2, speed: '30 ft.' },
  { name: 'Young Green Dragon', nameRu: 'Молодой зелёный дракон', cr: '8', ac: 18, hp: 136, initBonus: 1, speed: '40 ft., fly 80 ft.' },
  { name: 'Vampire', nameRu: 'Вампир', cr: '13', ac: 16, hp: 144, initBonus: 4, speed: '30 ft.' },
];

interface BuilderItem {
  id: string;
  name: string;
  nameRu?: string;
  cr: string;
  hp: number;
  ac: number;
  initBonus: number;
  speed: string;
  count: number;
}

export function EncounterManagerModal() {
  const { t, language } = useTranslation();
  const isEn = language === 'en';
  const currentSystemId = useSettingsStore((s) => s.currentSystemId);
  const is2024 = isDnd2024System(currentSystemId);

  const {
    encounters,
    selectedFolder,
    isModalOpen,
    closeModal,
    setSelectedFolder,
    saveCurrentCombatAsEncounter,
    loadEncounterIntoCombat,
    deleteEncounter,
    addEncounter,
    exportEncountersJson,
    importEncountersJson,
  } = useEncounterStore();

  const combatants = useCombatStore((s) => s.combatants);
  const enemyCombatants = combatants.filter((c) => !c.isPlayer);
  const partyMembers = usePartyStore((s) => s.members);

  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [isSavingCurrent, setIsSavingCurrent] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saveFolder, setSaveFolder] = useState('');
  const [saveDesc, setSaveDesc] = useState('');

  const [isBuildingNew, setIsBuildingNew] = useState(false);
  const [builderName, setBuilderName] = useState('');
  const [builderFolder, setBuilderFolder] = useState('');
  const [builderDesc, setBuilderDesc] = useState('');
  const [builderMonsters, setBuilderMonsters] = useState<BuilderItem[]>([]);
  const [monsterQuery, setMonsterQuery] = useState('');
  const [searchResults, setSearchResults] = useState<QuickMonster[]>([]);

  const [partyCount, setPartyCount] = useState<number>(4);
  const [partyLevel, setPartyLevel] = useState<number>(3);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (partyMembers.length > 0) {
      setPartyCount(partyMembers.length);
      let totalLvl = 0;
      let countWithLvl = 0;
      partyMembers.forEach((m) => {
        if (m.level && m.level > 0) {
          totalLvl += m.level;
          countWithLvl++;
        } else {
          const match = m.characterClass?.match(/\d+/);
          if (match) {
            totalLvl += parseInt(match[0], 10);
            countWithLvl++;
          }
        }
      });
      if (countWithLvl > 0) {
        setPartyLevel(Math.min(20, Math.max(1, Math.round(totalLvl / countWithLvl))));
      }
    }
  }, [partyMembers]);

  const partyThresholds = useMemo(() => {
    const pCount = Math.max(1, partyCount);
    const [eTh, mTh, hTh, dTh] = getPartyThresholds(partyLevel, currentSystemId);
    return {
      easy: eTh * pCount,
      medium: mTh * pCount,
      hard: hTh * pCount,
      deadly: dTh * pCount,
    };
  }, [partyCount, partyLevel, currentSystemId]);

  useEffect(() => {
    let isCancelled = false;
    const searchMonstersAsync = async () => {
      const trimmed = monsterQuery.trim().toLowerCase();
      if (!trimmed) {
        setSearchResults(FALLBACK_MONSTERS.slice(0, 10));
        return;
      }
      try {
        const dbMonsters = await DatabaseService.getInstance().searchMonsters(trimmed, 15);
        if (isCancelled) return;
        if (dbMonsters.length > 0) {
          const mapped: QuickMonster[] = dbMonsters.map((m) => ({
            name: m.name_en || m.name_ru,
            nameRu: m.name_ru || m.name_en,
            cr: m.cr || '1/4',
            ac: m.ac || 10,
            hp: m.hp_average || 10,
            initBonus: m.init_bonus || 0,
            speed: m.speed || t('encounters.defaultSpeed'),
          }));
          setSearchResults(mapped);
          return;
        }
      } catch (e) {
        console.warn('DB monster search failed, using fallback:', e);
      }

      const filtered = FALLBACK_MONSTERS.filter(
        (m) =>
          m.nameRu.toLowerCase().includes(trimmed) ||
          m.name.toLowerCase().includes(trimmed) ||
          m.cr.includes(trimmed)
      );
      setSearchResults(filtered);
    };

    searchMonstersAsync();
    return () => {
      isCancelled = true;
    };
  }, [monsterQuery, t]);

  const builderMetrics = useMemo(() => {
    const totalMonsters = builderMonsters.reduce((acc, m) => acc + m.count, 0);
    const rawXp = builderMonsters.reduce((acc, m) => acc + getXpForCr(m.cr) * m.count, 0);
    const mult = getMonsterMultiplier(totalMonsters, currentSystemId);
    const adjustedXp = Math.round(rawXp * mult);

    let difficulty: EncounterDifficulty = 'Тривиально';
    if (adjustedXp >= partyThresholds.deadly) difficulty = 'Смертельно';
    else if (adjustedXp >= partyThresholds.hard) difficulty = 'Сложно';
    else if (adjustedXp >= partyThresholds.medium) difficulty = 'Средне';
    else if (adjustedXp >= partyThresholds.easy) difficulty = 'Легко';

    return { totalMonsters, rawXp, mult, adjustedXp, difficulty };
  }, [builderMonsters, partyThresholds, currentSystemId]);

  const folderTabItems = useMemo<TabItem<string>[]>(() => {
    const items: TabItem<string>[] = [
      {
        id: 'all',
        label: t('encounters.allFolder'),
        icon: <Folder className="h-3 w-3" />,
        badge: encounters.length,
      },
    ];
    const seen = new Set<string>();
    encounters.forEach((e) => {
      if (e.folder && !seen.has(e.folder)) {
        seen.add(e.folder);
        items.push({
          id: e.folder,
          label: e.folder,
          icon: <Folder className="h-3 w-3" />,
          badge: encounters.filter((enc) => enc.folder === e.folder).length,
        });
      }
    });
    return items;
  }, [encounters, t]);

  const normalizedSelectedFolder =
    !selectedFolder || selectedFolder === 'Все' || selectedFolder === 'All'
      ? 'all'
      : selectedFolder;

  const filteredEncounters = useMemo(() => {
    return encounters.filter((e) => {
      const matchesFolder =
        normalizedSelectedFolder === 'all' || e.folder === normalizedSelectedFolder;
      const lower = search.toLowerCase().trim();
      const matchesSearch =
        !lower ||
        e.name.toLowerCase().includes(lower) ||
        (e.description && e.description.toLowerCase().includes(lower)) ||
        e.combatants.some(
          (c) =>
            c.name.toLowerCase().includes(lower) ||
            (c.nameRu && c.nameRu.toLowerCase().includes(lower))
        );
      return matchesFolder && matchesSearch;
    });
  }, [encounters, normalizedSelectedFolder, search]);

  const handleStartSaveCurrent = () => {
    if (enemyCombatants.length === 0) {
      setNotice(t('encounters.noEnemiesNotice'));
      setTimeout(() => setNotice(null), 3000);
      return;
    }
    setSaveName(t('encounters.autoSavedName', { count: enemyCombatants.length }));
    setSaveFolder(
      normalizedSelectedFolder !== 'all'
        ? normalizedSelectedFolder
        : t('encounters.generalFolder')
    );
    setSaveDesc('');
    setIsSavingCurrent(true);
    setIsBuildingNew(false);
  };

  const handleConfirmSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveName.trim()) return;
    saveCurrentCombatAsEncounter(saveName, saveFolder, saveDesc);
    setIsSavingCurrent(false);
    setNotice(t('encounters.savedSuccessNotice', { name: saveName }));
    setTimeout(() => setNotice(null), 3000);
  };

  const handleStartBuilder = () => {
    setIsBuildingNew(true);
    setIsSavingCurrent(false);
    setBuilderName(t('encounters.autoBuiltName', { num: encounters.length + 1 }));
    setBuilderFolder(
      normalizedSelectedFolder !== 'all'
        ? normalizedSelectedFolder
        : t('encounters.generalFolder')
    );
    setBuilderDesc('');
    setBuilderMonsters([]);
    setMonsterQuery('');
  };

  const handleAddMonsterToBuilder = (monster: QuickMonster) => {
    setBuilderMonsters((prev) => {
      const existing = prev.find((m) => m.name === monster.name && m.cr === monster.cr);
      if (existing) {
        return prev.map((m) => (m.id === existing.id ? { ...m, count: m.count + 1 } : m));
      }
      return [
        ...prev,
        {
          id: `bm_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          name: monster.name,
          nameRu: monster.nameRu,
          cr: monster.cr,
          hp: monster.hp,
          ac: monster.ac,
          initBonus: monster.initBonus,
          speed: monster.speed,
          count: 1,
        },
      ];
    });
  };

  const handleUpdateMonsterCount = (id: string, delta: number) => {
    setBuilderMonsters((prev) =>
      prev
        .map((m) => {
          if (m.id === id) {
            const next = m.count + delta;
            return next > 0 ? { ...m, count: next } : null;
          }
          return m;
        })
        .filter((m): m is BuilderItem => m !== null)
    );
  };

  const handleSaveBuiltEncounter = (e: React.FormEvent) => {
    e.preventDefault();
    if (builderMonsters.length === 0) {
      setNotice(t('encounters.addMonsterNotice'));
      setTimeout(() => setNotice(null), 3000);
      return;
    }

    const presets: EncounterCombatantPreset[] = [];
    builderMonsters.forEach((bm) => {
      for (let i = 0; i < bm.count; i++) {
        const numSuffix = bm.count > 1 ? ` ${i + 1}` : '';
        presets.push({
          name: `${bm.name}${numSuffix}`,
          nameRu: `${bm.nameRu || bm.name}${numSuffix}`,
          cr: bm.cr,
          isPlayer: false,
          hp: bm.hp,
          maxHp: bm.hp,
          ac: bm.ac,
          initBonus: bm.initBonus,
          speed: bm.speed,
          color: '#E01A22',
        });
      }
    });

    const finalName = builderName.trim() || t('encounters.defaultNewName');
    addEncounter({
      name: finalName,
      folder: builderFolder.trim() || t('encounters.generalFolder'),
      description: builderDesc.trim() || undefined,
      combatants: presets,
      totalXp: builderMetrics.rawXp,
      adjustedXp: builderMetrics.adjustedXp,
      difficulty: builderMetrics.difficulty,
    });

    setIsBuildingNew(false);
    setBuilderMonsters([]);
    setNotice(t('encounters.builtSavedSuccessNotice', { name: finalName }));
    setTimeout(() => setNotice(null), 3000);
  };

  const handleExport = () => {
    const json = exportEncountersJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dnd_encounters_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    try {
      const text = await file.text();
      const count = importEncountersJson(text);
      setNotice(t('encounters.importedNotice', { count }));
      setTimeout(() => setNotice(null), 3000);
    } catch {
      setNotice(t('encounters.importErrorNotice'));
      setTimeout(() => setNotice(null), 3000);
    }
    e.target.value = '';
  };

  const getDifficultyVariant = (diff?: EncounterDifficulty) => {
    const label = getDifficultyLabel(diff, 'ru');
    switch (label) {
      case 'Легко':
        return 'heal' as const;
      case 'Средне':
        return 'accent' as const;
      case 'Сложно':
        return 'warning' as const;
      case 'Смертельно':
        return 'damage' as const;
      default:
        return 'neutral' as const;
    }
  };

  const getGroupedMonsters = (list: EncounterCombatantPreset[]) => {
    const map = new Map<string, { name: string; cr?: string; count: number }>();
    for (const c of list) {
      const baseName = (isEn ? c.name : c.nameRu || c.name).replace(/\s+\d+$/, '');
      const key = `${baseName}_${c.cr || ''}`;
      const existing = map.get(key);
      if (existing) {
        existing.count++;
      } else {
        map.set(key, { name: baseName, cr: c.cr, count: 1 });
      }
    }
    return Array.from(map.values());
  };

  return (
    <Modal
      isOpen={isModalOpen}
      onClose={closeModal}
      size="xl"
      icon={<Layers className="h-4 w-4" />}
      title={
        <div className="flex items-center gap-2 flex-wrap">
          <span>{t('encounters.title')}</span>
          <Badge variant="neutral" size="sm" className="font-mono tabular-nums">
            {t('encounters.templatesBadge', { count: encounters.length })}
          </Badge>
          <Badge variant="accent" size="sm">
            {is2024 ? t('encounters.system2024Tag') : t('encounters.system2014Tag')}
          </Badge>
        </div>
      }
      subtitle={t('encounters.modalSubtitle')}
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span className="flex-1 min-w-[200px]">{t('encounters.initiativeTip')}</span>
          <Button variant="secondary" size="sm" onClick={closeModal}>
            {t('common.close')}
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5 text-primary">
        {/* PARTY XP BUDGET BANNER */}
        <Card variant="subtle" className="p-2.5 px-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-secondary font-medium shrink-0">
              <Users className="h-3.5 w-3.5 text-accent shrink-0" />
              <span>{t('encounters.partyColon')}</span>
              <div className="flex items-center bg-canvas border border-hairline rounded px-1 py-0.5 gap-1">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setPartyCount((c) => Math.max(1, c - 1))}
                  title={t('encounters.decreaseHeroes')}
                  className="px-1 h-5 min-h-0"
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <span className="font-mono tabular-nums text-accent font-semibold min-w-[20px] text-center">
                  {partyCount}
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setPartyCount((c) => Math.min(12, c + 1))}
                  title={t('encounters.increaseHeroes')}
                  className="px-1 h-5 min-h-0"
                >
                  <Plus className="w-3 h-3" />
                </Button>
                <span className="text-[10px] text-dim pr-1">{t('encounters.heroesShort')}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-secondary font-medium shrink-0">
              <Shield className="h-3.5 w-3.5 text-semantic-save shrink-0" />
              <span>{t('encounters.avgLevelColon')}</span>
              <div className="flex items-center bg-canvas border border-hairline rounded px-1 py-0.5 gap-1">
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setPartyLevel((l) => Math.max(1, l - 1))}
                  title={t('encounters.decreaseLevel')}
                  className="px-1 h-5 min-h-0"
                >
                  <Minus className="w-3 h-3" />
                </Button>
                <span className="font-mono tabular-nums text-semantic-save font-semibold min-w-[20px] text-center">
                  {partyLevel}
                </span>
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => setPartyLevel((l) => Math.min(20, l + 1))}
                  title={t('encounters.increaseLevel')}
                  className="px-1 h-5 min-h-0"
                >
                  <Plus className="w-3 h-3" />
                </Button>
                <span className="text-[10px] text-dim pr-1">{t('encounters.lvlShort')}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap max-w-full">
            <span className="text-[11px] text-muted hidden xl:inline mr-1">
              {t('encounters.xpThresholdsColon')}
            </span>
            <Badge variant="heal" size="sm" title={t('encounters.easyTooltip')} className="font-mono tabular-nums">
              {t('encounters.easyColon')} {partyThresholds.easy} XP
            </Badge>
            <Badge variant="accent" size="sm" title={t('encounters.mediumTooltip')} className="font-mono tabular-nums">
              {t('encounters.mediumColon')} {partyThresholds.medium} XP
            </Badge>
            <Badge variant="warning" size="sm" title={t('encounters.hardTooltip')} className="font-mono tabular-nums">
              {t('encounters.hardColon')} {partyThresholds.hard} XP
            </Badge>
            <Badge variant="damage" size="sm" title={t('encounters.deadlyTooltip')} className="font-mono tabular-nums">
              {t('encounters.deadlyColon')} {partyThresholds.deadly} XP
            </Badge>
          </div>
        </Card>

        {notice && (
          <Card variant="subtle" className="border-semantic-heal/40 p-2 px-3 flex items-center gap-2 text-xs text-semantic-heal">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </Card>
        )}

        {/* Toolbar */}
        <Card variant="subtle" className="flex flex-wrap items-center justify-between gap-2.5 p-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="primary"
              size="sm"
              onClick={handleStartBuilder}
              title={t('encounters.buildEncounterTooltip')}
              icon={<Plus className="h-3.5 w-3.5" />}
            >
              {t('encounters.buildEncounter')}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleStartSaveCurrent}
              title={t('encounters.saveCurrentCombatTooltip')}
              icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
            >
              {t('encounters.saveCurrentCombatCount', { count: enemyCombatants.length })}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              title={t('encounters.importTooltip')}
              icon={<Upload className="h-3.5 w-3.5 text-semantic-save" />}
            >
              {t('encounters.importBtn')}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />

            <Button
              variant="outline"
              size="sm"
              onClick={handleExport}
              title={t('encounters.exportTooltip')}
              icon={<Download className="h-3.5 w-3.5 text-semantic-heal" />}
            >
              {t('encounters.exportBtn')}
            </Button>
          </div>

          <div className="w-64">
            <Input
              icon={<Search className="h-3.5 w-3.5" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder={t('encounters.searchByTitlePlaceholder')}
            />
          </div>
        </Card>

        {/* INTERACTIVE ENCOUNTER BUILDER */}
        {isBuildingNew && (
          <Card variant="elevated" className="p-3.5 border-border-accent space-y-3 max-h-[46vh] overflow-y-auto">
            <form onSubmit={handleSaveBuiltEncounter} className="space-y-3">
              <div className="flex items-center justify-between border-b border-hairline pb-2">
                <span className="text-xs font-semibold text-accent flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  {t('encounters.builderHeader')}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => setIsBuildingNew(false)}
                  aria-label={t('common.close')}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('encounters.nameInputLabel')}
                  </label>
                  <Input
                    required
                    value={builderName}
                    onChange={(e) => setBuilderName(e.target.value)}
                    placeholder={t('encounters.namePlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('encounters.folderInputLabel')}
                  </label>
                  <Input
                    value={builderFolder}
                    onChange={(e) => setBuilderFolder(e.target.value)}
                    placeholder={t('encounters.folderPlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('encounters.descInputLabel')}
                  </label>
                  <Input
                    value={builderDesc}
                    onChange={(e) => setBuilderDesc(e.target.value)}
                    placeholder={t('encounters.descPlaceholder')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <Card variant="subtle" className="p-2.5 flex flex-col space-y-2">
                  <div className="text-[11px] font-semibold text-primary flex items-center justify-between">
                    <span>{t('encounters.bestiaryPickTitle')}</span>
                    <span className="text-[10px] text-muted font-normal">
                      {t('encounters.foundCount', { count: searchResults.length })}
                    </span>
                  </div>
                  <Input
                    icon={<Search className="h-3.5 w-3.5" />}
                    value={monsterQuery}
                    onChange={(e) => setMonsterQuery(e.target.value)}
                    onClear={() => setMonsterQuery('')}
                    placeholder={t('encounters.monsterSearchPlaceholder')}
                  />

                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                    {searchResults.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-1.5 rounded bg-canvas border border-hairline hover:border-border-accent text-xs transition-colors gap-2"
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <Skull className="h-3 w-3 text-semantic-damage shrink-0" />
                          <span className="font-semibold text-primary truncate">
                            {isEn ? (m.name || m.nameRu) : (m.nameRu || m.name)}
                          </span>
                          <Badge variant="accent" size="sm" className="font-mono shrink-0">
                            {t('encounters.crShort', { cr: m.cr })}
                          </Badge>
                          <span className="text-[10px] font-mono tabular-nums text-muted shrink-0">
                            ~{getXpForCr(m.cr)} XP
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() => handleAddMonsterToBuilder(m)}
                          className="shrink-0"
                        >
                          {t('encounters.addShortBtn')}
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card variant="subtle" className="p-2.5 flex flex-col space-y-2 min-w-0">
                  <div className="text-[11px] font-semibold text-primary flex items-center justify-between">
                    <span>{t('encounters.enemiesListTitle', { count: builderMonsters.length })}</span>
                    <span className="text-[10px] font-mono tabular-nums text-accent">
                      {t('encounters.totalMonstersCount', { count: builderMetrics.totalMonsters })}
                    </span>
                  </div>

                  {builderMonsters.length === 0 ? (
                    <EmptyState
                      compact
                      title={t('encounters.emptyBuilderMonsters')}
                      className="py-6"
                    />
                  ) : (
                    <div className="max-h-40 overflow-y-auto overflow-x-auto pr-1">
                      <table className="w-full min-w-[340px] text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-hairline text-[10px] text-muted uppercase">
                            <th className="py-1 px-1.5 font-medium">{t('encounters.colName')}</th>
                            <th className="py-1 px-1 font-medium text-center w-12">{t('encounters.colCr')}</th>
                            <th className="py-1 px-1 font-medium text-right w-16">{t('encounters.colXp')}</th>
                            <th className="py-1 px-1 font-medium text-center w-24">{t('encounters.colQty')}</th>
                            <th className="py-1 px-1 font-medium text-right w-10">{t('encounters.colActions')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                          {builderMonsters.map((bm) => (
                            <tr key={bm.id} className="hover:bg-hover/40 transition-colors">
                              <td className="py-1.5 px-1.5 min-w-0 max-w-[130px] sm:max-w-none">
                                <span
                                  className="font-semibold text-primary block truncate"
                                  title={isEn ? (bm.name || bm.nameRu) : (bm.nameRu || bm.name)}
                                >
                                  {isEn ? (bm.name || bm.nameRu) : (bm.nameRu || bm.name)}
                                </span>
                              </td>
                              <td className="py-1.5 px-1 text-center font-mono tabular-nums text-[10px] text-accent">
                                {bm.cr}
                              </td>
                              <td className="py-1.5 px-1 text-right font-mono tabular-nums text-[10px] text-secondary">
                                {getXpForCr(bm.cr) * bm.count} XP
                              </td>
                              <td className="py-1.5 px-1">
                                <div className="flex items-center justify-center bg-canvas border border-hairline rounded px-1 py-0.5 gap-1 w-max mx-auto">
                                  <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => handleUpdateMonsterCount(bm.id, -1)}
                                    className="px-0.5 h-4 min-h-0"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </Button>
                                  <span className="font-mono tabular-nums font-bold text-xs text-primary min-w-[14px] text-center">
                                    {bm.count}
                                  </span>
                                  <Button
                                    variant="ghost"
                                    size="xs"
                                    onClick={() => handleUpdateMonsterCount(bm.id, 1)}
                                    className="px-0.5 h-4 min-h-0"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </Button>
                                </div>
                              </td>
                              <td className="py-1.5 px-1 text-right">
                                <Button
                                  variant="ghost"
                                  size="xs"
                                  onClick={() => handleUpdateMonsterCount(bm.id, -bm.count)}
                                  className="p-1 min-h-0 h-auto text-dim hover:text-semantic-damage"
                                  title={t('encounters.removeMonster')}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </div>

              <Card variant="subtle" className="p-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4 flex-wrap">
                  <div>
                    <span className="text-[10px] text-muted block">{t('encounters.baseXpColon')}</span>
                    <span className="font-mono tabular-nums font-semibold text-primary">
                      {builderMetrics.rawXp} XP
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">{t('encounters.groupMultColon')}</span>
                    <span className="font-mono tabular-nums font-semibold text-accent">
                      {is2024
                        ? t('encounters.flat2024Note')
                        : `×${builderMetrics.mult} (${builderMetrics.totalMonsters} ${t('encounters.monstersWord')})`}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">{t('encounters.adjustedXpColon')}</span>
                    <span className="font-mono tabular-nums font-semibold text-accent">
                      {builderMetrics.adjustedXp} XP
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block">{t('encounters.calcDiffColon')}</span>
                    <Badge variant={getDifficultyVariant(builderMetrics.difficulty)} size="sm" className="uppercase">
                      {getDifficultyLabel(builderMetrics.difficulty, isEn ? 'en' : 'ru')}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="xs" onClick={() => setIsBuildingNew(false)}>
                    {t('common.cancel')}
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="xs"
                    disabled={builderMonsters.length === 0}
                    icon={<Sparkles className="h-3.5 w-3.5" />}
                  >
                    {t('encounters.saveEncounterBtn')}
                  </Button>
                </div>
              </Card>
            </form>
          </Card>
        )}

        {/* SAVE CURRENT COMBAT */}
        {isSavingCurrent && (
          <Card variant="elevated" className="p-3.5 border-border-accent space-y-3">
            <form onSubmit={handleConfirmSaveCurrent} className="space-y-3">
              <div className="flex items-center justify-between border-b border-hairline pb-1.5">
                <span className="text-xs font-semibold text-accent flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('encounters.saveCurrentHeader', { count: enemyCombatants.length })}
                </span>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => setIsSavingCurrent(false)}
                  aria-label={t('common.close')}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('encounters.nameInputLabel')}
                  </label>
                  <Input
                    required
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder={t('encounters.bridgePlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('encounters.folderInputLabel')}
                  </label>
                  <Input
                    value={saveFolder}
                    onChange={(e) => setSaveFolder(e.target.value)}
                    placeholder={t('encounters.folderPlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted block mb-1">
                    {t('encounters.descInputLabel')}
                  </label>
                  <Input
                    value={saveDesc}
                    onChange={(e) => setSaveDesc(e.target.value)}
                    placeholder={t('encounters.gmNotesPlaceholder')}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button variant="secondary" size="xs" onClick={() => setIsSavingCurrent(false)}>
                  {t('common.cancel')}
                </Button>
                <Button type="submit" variant="primary" size="xs">
                  {t('common.save')}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Folder Filter Tabs */}
        <Tabs
          items={folderTabItems}
          activeId={normalizedSelectedFolder}
          onChange={setSelectedFolder}
          variant="underline"
          size="xs"
        />

        {/* Encounters List */}
        <div className="space-y-2.5 pr-1 max-h-[42vh] overflow-y-auto">
          {filteredEncounters.length === 0 ? (
            <EmptyState
              compact
              icon={<Layers className="w-5 h-5" />}
              title={t('encounters.noEncountersInCat')}
            />
          ) : (
            filteredEncounters.map((enc) => {
              const grouped = getGroupedMonsters(enc.combatants);
              return (
                <Card
                  key={enc.id}
                  variant="interactive"
                  className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 min-w-0"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-primary break-words">
                        {enc.name}
                      </span>
                      <Badge variant="neutral" size="sm">
                        {enc.folder}
                      </Badge>
                      <Badge variant={getDifficultyVariant(enc.difficulty)} size="sm">
                        {getDifficultyLabel(enc.difficulty, isEn ? 'en' : 'ru')}
                      </Badge>
                      <span className="text-[11px] font-mono tabular-nums text-accent shrink-0">
                        {t('encounters.baseXpBadge', { xp: enc.totalXp })}
                      </span>
                      {!is2024 && enc.adjustedXp && enc.adjustedXp !== enc.totalXp && (
                        <span className="text-[10px] font-mono tabular-nums text-muted shrink-0">
                          {t('encounters.adjustedBadge', { xp: enc.adjustedXp })}
                        </span>
                      )}
                    </div>

                    {enc.description && (
                      <p className="text-xs text-muted italic break-words line-clamp-2">
                        {enc.description}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-1.5 pt-1 max-w-full">
                      {grouped.map((c, i) => (
                        <Badge
                          key={i}
                          variant="neutral"
                          size="sm"
                          icon={<Skull className="h-3 w-3 text-semantic-damage shrink-0" />}
                        >
                          <span>{c.name}</span>
                          {c.count > 1 && (
                            <span className="text-accent font-bold font-mono ml-1">×{c.count}</span>
                          )}
                          <span className="text-dim font-mono ml-1">
                            ({t('encounters.crShort', { cr: c.cr || '1/4' })})
                          </span>
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => loadEncounterIntoCombat(enc.id, 'replace')}
                      title={t('encounters.deployReplaceTooltip')}
                      icon={<Swords className="h-3.5 w-3.5" />}
                    >
                      {t('encounters.deployReplaceBtn')}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadEncounterIntoCombat(enc.id, 'merge')}
                      title={t('encounters.deployAddTooltip')}
                    >
                      {t('encounters.deployAddBtn')}
                    </Button>

                    <Button
                      variant="icon"
                      size="sm"
                      onClick={() => deleteEncounter(enc.id)}
                      title={t('encounters.deleteEncounterTooltip')}
                      className="text-dim hover:text-semantic-damage"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}
