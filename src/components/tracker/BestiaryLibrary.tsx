import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Plus,
  Sparkles,
  BookOpen,
  FileText,
  Shield,
  Trash2,
  Copy,
  Folder,
  FolderPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
} from 'lucide-react';
import { DatabaseService } from '../../services/dbService';
import { ParsedMonster } from '../../types/database';
import { useCombatStore } from '../../store/combatStore';
import { lssImportService } from '../../services/lssImportService';
import {
  cleanRussianText,
  localizeCreatureType,
  localizeMonsterName,
  formatSpeed,
  localizeSenses,
} from '../../utils/textUtils';
import { useTranslation } from '../../i18n';
import { homebrewService } from '../../services/homebrewService';
import { pluginService } from '../../services/pluginService';
import { usePluginStore } from '../../store/pluginStore';
import { HomebrewMonsterModal } from './HomebrewMonsterModal';
import { CreatureSize, CREATURE_SIZE_SCALE } from '../../types/dnd5e';
import { Badge, Button, Chip, EmptyState, Input, Modal } from '../ui';

const FALLBACK_MONSTERS: Partial<ParsedMonster>[] = [
  {
    id: 'vampire',
    name_ru: 'Вампир',
    name_en: 'Vampire',
    cr: '13',
    creature_type_ru: 'нежить',
    ac: 16,
    hp_average: 195,
    init_bonus: 14,
    speed: '30 фт., лазание 30 фт.',
    size: 'Medium',
    size_ru: 'Средний',
  },
  {
    id: 'guard',
    name_ru: 'Стражник',
    name_en: 'Guard',
    cr: '1/8',
    creature_type_ru: 'гуманоид',
    ac: 16,
    hp_average: 11,
    init_bonus: 1,
    speed: '30 фт.',
    size: 'Medium',
    size_ru: 'Средний',
  },
  {
    id: 'goblin',
    name_ru: 'Гоблин',
    name_en: 'Goblin',
    cr: '1/4',
    creature_type_ru: 'гуманоид',
    ac: 15,
    hp_average: 7,
    init_bonus: 2,
    speed: '30 фт.',
    size: 'Small',
    size_ru: 'Маленький',
  },
  {
    id: 'skeleton',
    name_ru: 'Скелет',
    name_en: 'Skeleton',
    cr: '1/4',
    creature_type_ru: 'нежить',
    ac: 13,
    hp_average: 13,
    init_bonus: 2,
    speed: '30 фт.',
    size: 'Medium',
    size_ru: 'Средний',
  },
  {
    id: 'zombie',
    name_ru: 'Зомби',
    name_en: 'Zombie',
    cr: '1/4',
    creature_type_ru: 'нежить',
    ac: 8,
    hp_average: 22,
    init_bonus: -2,
    speed: '20 фт.',
    size: 'Medium',
    size_ru: 'Средний',
  },
  {
    id: 'ogre',
    name_ru: 'Огр',
    name_en: 'Ogre',
    cr: '2',
    creature_type_ru: 'великан',
    ac: 11,
    hp_average: 59,
    init_bonus: -1,
    speed: '40 фт.',
    size: 'Large',
    size_ru: 'Большой',
  },
  {
    id: 'red-dragon-adult',
    name_ru: 'Взрослый красный дракон',
    name_en: 'Adult Red Dragon',
    cr: '17',
    creature_type_ru: 'дракон',
    ac: 19,
    hp_average: 256,
    init_bonus: 10,
    speed: '40 фт., полёт 80 фт.',
    size: 'Huge',
    size_ru: 'Огромный',
  },
];

export function BestiaryLibrary() {
  const { t, language } = useTranslation();
  const [query, setQuery] = useState('');
  const [monsters, setMonsters] = useState<ParsedMonster[]>([]);
  const [customMonsters, setCustomMonsters] = useState<ParsedMonster[]>(() =>
    homebrewService.getCustomMonstersSync()
  );
  const [isHomebrewModalOpen, setIsHomebrewModalOpen] = useState(false);
  const [editingMonsterData, setEditingMonsterData] = useState<Partial<ParsedMonster> | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [isDbReady, setIsDbReady] = useState(false);
  const addCombatant = useCombatStore((s) => s.addCombatant);

  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [customFolders, setCustomFolders] = useState<{ id: string; label: string }[]>(() => {
    try {
      const saved = localStorage.getItem('bestiary_user_folders');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [creatureFolderMap, setCreatureFolderMap] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('bestiary_creature_folders');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [isNewFolderOpen, setIsNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderAssignMonster, setFolderAssignMonster] = useState<ParsedMonster | null>(null);
  const foldersRef = useRef<HTMLDivElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);
  const [isCategoriesExpanded, setIsCategoriesExpanded] = useState(false);
  const lssFileRef = useRef<HTMLInputElement>(null);

  const handleCreateFolder = () => {
    const clean = newFolderName.trim();
    if (!clean) return;
    const newId = `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const updated = [...customFolders, { id: newId, label: clean }];
    setCustomFolders(updated);
    localStorage.setItem('bestiary_user_folders', JSON.stringify(updated));
    setSelectedFolder(newId);
    setNewFolderName('');
    setIsNewFolderOpen(false);
  };

  const handleToggleMonsterFolder = (monsterId: string, folderId: string) => {
    setCreatureFolderMap((prev) => {
      const current = prev[monsterId] || [];
      const next = current.includes(folderId)
        ? current.filter((f) => f !== folderId)
        : [...current, folderId];
      const updated = { ...prev, [monsterId]: next };
      localStorage.setItem('bestiary_creature_folders', JSON.stringify(updated));
      return updated;
    });
  };

  const handleCloneMonster = (monster: ParsedMonster, e: React.MouseEvent) => {
    e.stopPropagation();
    const rawNameRu = cleanRussianText(localizeMonsterName(monster.name_ru || monster.name_en, 'ru'));
    const rawNameEn = monster.name_en || localizeMonsterName(monster.name_ru, 'en') || rawNameRu;
    const suffix = t('bestiary.copySuffix');
    setEditingMonsterData({
      ...monster,
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name_ru: `${rawNameRu} ${suffix}`,
      name_en: `${rawNameEn} ${suffix}`,
      is_custom: true,
    });
    setIsHomebrewModalOpen(true);
  };

  const FOLDERS: { id: string; label: string }[] = useMemo(
    () => [
      { id: 'all', label: t('bestiary.allFoldersExact') },
      { id: 'dungeon', label: t('bestiary.folderDungeon') },
      { id: 'forest', label: t('bestiary.folderForest') },
      { id: 'bosses', label: t('bestiary.folderBosses') },
      { id: 'custom', label: t('bestiary.folderCustom') },
      ...customFolders,
    ],
    [customFolders, t]
  );

  useEffect(() => {
    let isMounted = true;
    homebrewService.getCustomMonsters().then((list) => {
      if (isMounted) setCustomMonsters(list);
    });

    const handleUpdate = (e: any) => {
      if (e.detail && Array.isArray(e.detail)) {
        setCustomMonsters(e.detail);
      } else {
        setCustomMonsters(homebrewService.getCustomMonstersSync());
      }
    };

    window.addEventListener('custom-monsters-updated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('custom-monsters-updated', handleUpdate);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function initMonsters() {
      setLoading(true);
      try {
        const dbService = DatabaseService.getInstance();
        const results = await dbService.searchMonsters('', 100);
        if (isMounted) {
          if (results && results.length > 0) {
            setMonsters(results);
            setIsDbReady(true);
          } else {
            setMonsters(FALLBACK_MONSTERS as ParsedMonster[]);
          }
        }
      } catch (err) {
        console.warn('Could not query monsters from SQLite:', err);
        if (isMounted) {
          setMonsters(FALLBACK_MONSTERS as ParsedMonster[]);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    initMonsters();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const timer = setTimeout(async () => {
      if (!isDbReady) return;
      try {
        const results = await DatabaseService.getInstance().searchMonsters(query, 100);
        if (isMounted && results) {
          setMonsters(results);
        }
      } catch (e) {
        console.warn('Search query failed:', e);
      }
    }, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [query, isDbReady]);

  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedCrRange, setSelectedCrRange] = useState<string>('all');

  const CATEGORIES: { id: string; label: string; keywords: string[] }[] = useMemo(
    () => [
      { id: 'all', label: t('bestiary.typeAll'), keywords: [] },
      { id: 'humanoid', label: t('bestiary.typeHumanoid'), keywords: ['гуманоид', 'humanoid'] },
      { id: 'undead', label: t('bestiary.typeUndead'), keywords: ['нежить', 'undead'] },
      { id: 'beast', label: t('bestiary.typeBeast'), keywords: ['зверь', 'beast'] },
      { id: 'monstrosity', label: t('bestiary.typeMonstrosity'), keywords: ['чудовище', 'монстр', 'monstrosity', 'monster'] },
      { id: 'fiend', label: t('bestiary.typeFiend'), keywords: ['исчадие', 'fiend'] },
      { id: 'dragon', label: t('bestiary.typeDragon'), keywords: ['дракон', 'dragon'] },
      { id: 'elemental', label: t('bestiary.typeElemental'), keywords: ['элементаль', 'elemental'] },
      { id: 'construct', label: t('bestiary.typeConstruct'), keywords: ['конструкт', 'construct'] },
      { id: 'aberration', label: t('bestiary.typeAberration'), keywords: ['аберрация', 'aberration'] },
      { id: 'fey', label: t('bestiary.typeFey'), keywords: ['фея', 'fey'] },
      { id: 'giant', label: t('bestiary.typeGiant'), keywords: ['великан', 'giant'] },
      { id: 'celestial', label: t('bestiary.typeCelestial'), keywords: ['небожитель', 'celestial'] },
      { id: 'ooze', label: t('bestiary.typeOoze'), keywords: ['слизь', 'ooze'] },
      { id: 'plant', label: t('bestiary.typePlant'), keywords: ['растение', 'plant'] },
    ],
    [t]
  );

  const CR_RANGES = useMemo(
    () => [
      { id: 'all', label: t('bestiary.crAll') },
      { id: '0-1', label: t('bestiary.cr01') },
      { id: '2-4', label: t('bestiary.cr24') },
      { id: '5-10', label: t('bestiary.cr510') },
      { id: '11+', label: t('bestiary.cr11') },
    ],
    [t]
  );

  const parseCr = (crStr?: string | number): number => {
    if (crStr === undefined || crStr === null) return 0;
    const clean = String(crStr).trim().replace(/\s+/g, '');
    if (clean === '1/8') return 0.125;
    if (clean === '1/4') return 0.25;
    if (clean === '1/2') return 0.5;
    const match = clean.match(/^(\d+)\/(\d+)$/);
    if (match) {
      return parseInt(match[1], 10) / parseInt(match[2], 10);
    }
    const n = parseFloat(clean);
    return isNaN(n) ? 0 : n;
  };

  const plugins = usePluginStore((s) => s.plugins);
  const pluginMonsters = useMemo(() => pluginService.getActiveMonsters(plugins), [plugins]);

  const combinedMonsters = useMemo(() => {
    const customIds = new Set(customMonsters.map((c) => c.id));
    const pluginIds = new Set(pluginMonsters.map((m) => m.id));
    const filteredDb = monsters.filter((m) => !customIds.has(m.id) && !pluginIds.has(m.id));
    const filteredCustom = customMonsters.filter((c) => !pluginIds.has(c.id));
    return [...pluginMonsters, ...filteredCustom, ...filteredDb];
  }, [pluginMonsters, customMonsters, monsters]);

  const filteredList = useMemo(() => {
    let list = combinedMonsters;
    const lower = query.trim().toLowerCase();
    if (lower) {
      list = list.filter(
        (m) =>
          m.name_ru?.toLowerCase().includes(lower) ||
          m.name_en?.toLowerCase().includes(lower) ||
          m.cr?.toLowerCase().includes(lower) ||
          m.creature_type_ru?.toLowerCase().includes(lower) ||
          m.creature_type?.toLowerCase().includes(lower)
      );
    }

    if (selectedFolder !== 'all') {
      list = list.filter((m) => {
        const assigned = creatureFolderMap[m.id];
        if (assigned && assigned.includes(selectedFolder)) return true;

        if (selectedFolder === 'custom') {
          return !!m.is_custom;
        }
        if (selectedFolder === 'bosses') {
          return parseCr(m.cr) >= 10 || (m.legendary_actions && m.legendary_actions.length > 0);
        }
        if (selectedFolder === 'dungeon') {
          const type = (m.creature_type_ru || m.creature_type || '').toLowerCase();
          const name = (m.name_ru || m.name_en || '').toLowerCase();
          return (
            type.includes('аберрация') ||
            type.includes('aberration') ||
            type.includes('слизь') ||
            type.includes('ooze') ||
            type.includes('конструкт') ||
            type.includes('construct') ||
            type.includes('нежить') ||
            type.includes('undead') ||
            type.includes('чудовище') ||
            type.includes('monstrosity') ||
            name.includes('гоблин') ||
            name.includes('goblin') ||
            name.includes('скелет') ||
            name.includes('skeleton') ||
            name.includes('паук') ||
            name.includes('spider') ||
            name.includes('зомби') ||
            name.includes('zombie') ||
            name.includes('кобольд') ||
            name.includes('kobold') ||
            name.includes('мимик') ||
            name.includes('mimic')
          );
        }
        if (selectedFolder === 'forest') {
          const type = (m.creature_type_ru || m.creature_type || '').toLowerCase();
          const name = (m.name_ru || m.name_en || '').toLowerCase();
          return (
            type.includes('зверь') ||
            type.includes('beast') ||
            type.includes('фея') ||
            type.includes('fey') ||
            type.includes('растение') ||
            type.includes('plant') ||
            name.includes('волк') ||
            name.includes('wolf') ||
            name.includes('медведь') ||
            name.includes('bear') ||
            name.includes('друид') ||
            name.includes('druid') ||
            name.includes('эльф') ||
            name.includes('elf')
          );
        }
        return false;
      });
    }

    if (selectedType !== 'all') {
      const cat = CATEGORIES.find((c) => c.id === selectedType);
      const keywords = cat ? cat.keywords : [selectedType];
      list = list.filter((m) => {
        const typeRu = (m.creature_type_ru || '').toLowerCase();
        const typeEn = (m.creature_type || '').toLowerCase();
        return keywords.some((k) => typeRu.includes(k) || typeEn.includes(k));
      });
    }

    if (selectedCrRange !== 'all') {
      list = list.filter((m) => {
        const crVal = parseCr(m.cr);
        if (selectedCrRange === '0-1') return crVal <= 1;
        if (selectedCrRange === '2-4') return crVal >= 2 && crVal <= 4;
        if (selectedCrRange === '5-10') return crVal >= 5 && crVal <= 10;
        if (selectedCrRange === '11+') return crVal >= 11;
        return true;
      });
    }

    return list;
  }, [combinedMonsters, query, selectedFolder, selectedType, selectedCrRange, creatureFolderMap, CATEGORIES]);

  const handleAddMonster = (monster: ParsedMonster) => {
    const d20 = Math.floor(Math.random() * 20) + 1;
    const initBonus = monster.init_bonus || 0;
    const rolledInitiative = d20 + initBonus;
    const mSize = (monster.size as CreatureSize) || 'Medium';

    const monsterNameEn = monster.name_en || localizeMonsterName(monster.name_ru, 'en') || monster.name_ru || '';
    const monsterNameRu = cleanRussianText(monster.name_ru || localizeMonsterName(monster.name_en, 'ru') || monster.name_en || '');
    const activeName = language === 'en' ? monsterNameEn : monsterNameRu;
    const activeType = localizeCreatureType(
      language === 'en' ? (monster.creature_type || monster.creature_type_ru) : (monster.creature_type_ru || monster.creature_type),
      language
    );
    const speed = formatSpeed(monster.speed, language);

    addCombatant({
      name: monsterNameEn || activeName,
      nameRu: monsterNameRu,
      cr: monster.cr,
      creatureType: activeType,
      size: mSize,
      tokenScale: CREATURE_SIZE_SCALE[mSize] || 1.0,
      tokenUrl: (monster as any).token_url,
      avatarUrl: (monster as any).token_url,
      hp: monster.hp_average || 10,
      maxHp: monster.hp_average || 10,
      ac: monster.ac || 10,
      initiative: rolledInitiative,
      initBonus,
      speed,
      color: '#C5A059',
      statblock: monster,
    });
  };

  const handleImportLss = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    for (let i = 0; i < e.target.files.length; i++) {
      const file = e.target.files[i];
      try {
        const text = await file.text();
        const fallbackName = file.name.replace(/\.json$/i, '');
        const parsed = lssImportService.parseLssJson(text, fallbackName);
        addCombatant(lssImportService.toCombatant(parsed));
      } catch (err) {
        console.error('Error importing LSS into combat:', err);
      }
    }
    e.target.value = '';
  };

  return (
    <div className="flex h-full flex-col overflow-hidden select-none">
      {/* Header & Filters */}
      <div className="flex flex-col gap-2 border-b border-hairline bg-surface/60 p-3">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <BookOpen className="h-4 w-4 shrink-0 text-accent" />
            <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wider text-primary">
              {t('bestiary.headerTitle')}
            </span>
            <Badge variant="neutral" size="sm" className="font-mono tabular-nums">
              {filteredList.length}
            </Badge>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="outline"
              size="xs"
              icon={<Sparkles className="h-3 w-3 text-accent" />}
              onClick={() => setIsHomebrewModalOpen(true)}
              title={t('bestiary.createCustomTooltip')}
              className="whitespace-nowrap"
            >
              {t('bestiary.customShort')}
            </Button>
            <Button
              variant="outline"
              size="xs"
              icon={<FileText className="h-3 w-3 text-semantic-heal" />}
              onClick={() => lssFileRef.current?.click()}
              title={t('bestiary.lssImportTooltip')}
              className="whitespace-nowrap"
            >
              {t('bestiary.lssShort')}
            </Button>
            <input
              ref={lssFileRef}
              type="file"
              accept=".json"
              multiple
              onChange={handleImportLss}
              className="hidden"
            />
          </div>
        </div>

        <Input
          type="text"
          icon={<Search className="h-3.5 w-3.5" />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={query ? () => setQuery('') : undefined}
          placeholder={t('bestiary.searchPlaceholderExact')}
        />

        {/* Folders row */}
        <div className="flex w-full min-w-0 items-center gap-0.5">
          <Button
            variant="icon"
            size="xs"
            onClick={() => foldersRef.current?.scrollBy({ left: -140, behavior: 'smooth' })}
            title={t('bestiary.scrollLeftTooltip')}
            className="h-6 w-5 shrink-0"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>

          <div
            ref={foldersRef}
            onWheel={(e) => {
              if (e.deltaY !== 0) e.currentTarget.scrollLeft += e.deltaY;
            }}
            className="flex flex-1 items-center gap-1.5 overflow-x-auto px-0.5 py-0.5 scroll-smooth scrollbar-thin"
          >
            <div className="mr-0.5 flex shrink-0 items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-accent">
              <Folder className="h-3.5 w-3.5 text-accent" />
              <span>{t('bestiary.foldersBanner')}</span>
            </div>
            {FOLDERS.map((folder) => {
              const isSelected = selectedFolder === folder.id;
              return (
                <Chip
                  key={folder.id}
                  role="button"
                  tabIndex={0}
                  active={isSelected}
                  onClick={() => setSelectedFolder(folder.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedFolder(folder.id);
                    }
                  }}
                  className="shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {folder.label}
                </Chip>
              );
            })}
            <Chip
              role="button"
              tabIndex={0}
              variant="accent"
              icon={<FolderPlus className="h-3 w-3" />}
              onClick={() => setIsNewFolderOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsNewFolderOpen(true);
                }
              }}
              title={t('bestiary.createFolderTooltip')}
              className="shrink-0 cursor-pointer whitespace-nowrap border-dashed"
            >
              {t('bestiary.addFolder')}
            </Chip>
          </div>

          <Button
            variant="icon"
            size="xs"
            onClick={() => foldersRef.current?.scrollBy({ left: 140, behavior: 'smooth' })}
            title={t('bestiary.scrollRightTooltip')}
            className="h-6 w-5 shrink-0"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Category pills */}
        <div className="flex w-full min-w-0 items-center gap-0.5">
          {!isCategoriesExpanded && (
            <Button
              variant="icon"
              size="xs"
              onClick={() => categoriesRef.current?.scrollBy({ left: -140, behavior: 'smooth' })}
              title={t('bestiary.scrollLeftTooltip')}
              className="h-6 w-5 shrink-0"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
          )}

          <div
            ref={categoriesRef}
            onWheel={(e) => {
              if (!isCategoriesExpanded && e.deltaY !== 0) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className={`flex-1 px-0.5 py-0.5 ${
              isCategoriesExpanded
                ? 'flex max-h-[140px] flex-wrap gap-1.5 overflow-y-auto scrollbar-thin'
                : 'flex items-center gap-1.5 overflow-x-auto scroll-smooth scrollbar-thin'
            }`}
          >
            {CATEGORIES.map((cat) => (
              <Chip
                key={cat.id}
                role="button"
                tabIndex={0}
                active={selectedType === cat.id}
                onClick={() => setSelectedType(cat.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedType(cat.id);
                  }
                }}
                className="shrink-0 cursor-pointer whitespace-nowrap"
              >
                {cat.label}
              </Chip>
            ))}
          </div>

          {!isCategoriesExpanded && (
            <Button
              variant="icon"
              size="xs"
              onClick={() => categoriesRef.current?.scrollBy({ left: 140, behavior: 'smooth' })}
              title={t('bestiary.scrollRightTooltip')}
              className="h-6 w-5 shrink-0"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          )}

          <Button
            variant="icon"
            size="xs"
            active={isCategoriesExpanded}
            onClick={() => setIsCategoriesExpanded((prev) => !prev)}
            title={
              isCategoriesExpanded
                ? t('bestiary.collapseCategoriesTooltip')
                : t('bestiary.expandCategoriesTooltip')
            }
            className="ml-0.5 h-6 w-6 shrink-0"
          >
            <LayoutGrid className="h-3 w-3" />
          </Button>
        </div>

        {/* CR range chips */}
        <div className="flex flex-wrap items-center gap-1 px-0.5 py-0.5">
          {CR_RANGES.map((cr) => (
            <Chip
              key={cr.id}
              role="button"
              tabIndex={0}
              size="sm"
              active={selectedCrRange === cr.id}
              onClick={() => setSelectedCrRange(cr.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCrRange(cr.id);
                }
              }}
              className="shrink-0 cursor-pointer whitespace-nowrap font-mono font-bold"
            >
              {cr.label}
            </Chip>
          ))}
        </div>
      </div>

      {/* Monster list (2-line crisp rows with divide-y divide-hairline) */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        {loading && monsters.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted">{t('bestiary.loadingCatalog')}</div>
        ) : filteredList.length === 0 ? (
          <EmptyState
            compact
            icon={<BookOpen className="h-6 w-6 text-muted" />}
            title={t('bestiary.noCreaturesFound')}
            description={t('bestiary.noMonstersFound')}
          />
        ) : (
          <div className="divide-y divide-hairline">
            {filteredList.map((monster) => {
              const monsterNameEn =
                monster.name_en || localizeMonsterName(monster.name_ru, 'en') || monster.name_ru || '';
              const monsterNameRu = cleanRussianText(
                monster.name_ru || localizeMonsterName(monster.name_en, 'ru') || monster.name_en || ''
              );
              const activeDisplayName = language === 'en' ? monsterNameEn : monsterNameRu;
              const creatureType = localizeCreatureType(
                language === 'en'
                  ? monster.creature_type || monster.creature_type_ru
                  : monster.creature_type_ru || monster.creature_type,
                language
              );
              const senses = localizeSenses(monster.senses, language);
              const speed = formatSpeed(monster.speed, language);
              const crLabel = t('bestiary.crBadge', { cr: monster.cr || '0' });
              const acLabel = t('bestiary.acBadge', { ac: monster.ac ?? 10 });
              const hpLabel = t('bestiary.hpBadge', { hp: monster.hp_average ?? 10 });
              const assignedFolders = creatureFolderMap[monster.id] || [];
              const folderNames = assignedFolders
                .map((fId) => FOLDERS.find((f) => f.id === fId)?.label || fId)
                .join(', ');

              return (
                <div
                  key={monster.id}
                  className="group flex items-center justify-between gap-2 px-3 py-2 transition-colors hover:bg-hover"
                >
                  <div className="flex min-w-0 flex-1 flex-col justify-center overflow-hidden">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className="min-w-0 flex-1 truncate text-xs font-semibold text-primary transition-colors group-hover:text-accent"
                        title={activeDisplayName}
                      >
                        {activeDisplayName}
                      </span>
                      {monster.is_custom && (
                        <Badge
                          variant="accent"
                          size="sm"
                          icon={<Sparkles className="h-2.5 w-2.5" />}
                          className="shrink-0 whitespace-nowrap"
                        >
                          {t('bestiary.customTag')}
                        </Badge>
                      )}
                      {assignedFolders.length > 0 && (
                        <Badge
                          variant="neutral"
                          size="sm"
                          icon={<Folder className="h-2.5 w-2.5" />}
                          title={t('bestiary.foldersListTooltip', { folders: folderNames })}
                          className="shrink-0 whitespace-nowrap"
                        >
                          {assignedFolders.length}
                        </Badge>
                      )}
                      {monster.cr && (
                        <Badge variant="accent" size="sm" className="shrink-0 font-mono font-bold">
                          {crLabel}
                        </Badge>
                      )}
                    </div>

                    <div className="mt-1 flex min-w-0 items-center gap-1.5 overflow-hidden text-[11px] text-muted">
                      <span
                        className="min-w-0 flex-1 truncate text-secondary"
                        title={t('bestiary.typeTitle', { type: creatureType })}
                      >
                        {creatureType}
                      </span>
                      <span className="text-dim">•</span>
                      <span
                        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-mono text-[11px] font-semibold text-primary tabular-nums"
                        title={t('bestiary.acTitle', { ac: acLabel })}
                      >
                        <Shield className="h-2.5 w-2.5 text-accent" />
                        <span>{acLabel}</span>
                      </span>
                      <span className="text-dim">•</span>
                      <span
                        className="inline-flex shrink-0 items-center whitespace-nowrap font-mono text-[11px] font-semibold text-semantic-heal tabular-nums"
                        title={t('bestiary.hpTitle', {
                          hp: hpLabel,
                          speed,
                          senses: monster.senses ? ` • ${senses}` : '',
                        })}
                      >
                        {hpLabel}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="icon"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFolderAssignMonster(monster);
                      }}
                      title={t('bestiary.assignFolderBtnTitle', { name: activeDisplayName })}
                      className="opacity-70 group-hover:opacity-100"
                    >
                      <Folder className="h-3 w-3" />
                    </Button>

                    <Button
                      variant="icon"
                      size="xs"
                      onClick={(e) => handleCloneMonster(monster, e)}
                      title={t('bestiary.cloneBtnTitle', { name: activeDisplayName })}
                      className="opacity-70 group-hover:opacity-100"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>

                    {monster.is_custom && (
                      <Button
                        variant="icon"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          homebrewService.deleteCustomMonster(monster.id);
                        }}
                        title={t('bestiary.deleteBtnTitle', { name: activeDisplayName })}
                        className="text-semantic-damage opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}

                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => handleAddMonster(monster)}
                      title={t('bestiary.addToCombatBtnTitle', { name: activeDisplayName })}
                      className="h-7 w-7 px-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="flex items-center justify-between border-t border-hairline bg-surface/60 px-3 py-2 text-xs text-muted">
        <span className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          <span>{t('bestiary.rollInitiativeHint')}</span>
        </span>
      </div>

      {/* New Folder Modal */}
      <Modal
        isOpen={isNewFolderOpen}
        onClose={() => setIsNewFolderOpen(false)}
        size="sm"
        title={t('bestiary.newFolderTitle')}
        icon={<FolderPlus className="h-4 w-4 text-accent" />}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setIsNewFolderOpen(false)}>
              {t('bestiary.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleCreateFolder}>
              {t('bestiary.create')}
            </Button>
          </>
        }
      >
        <Input
          type="text"
          value={newFolderName}
          onChange={(e) => setNewFolderName(e.target.value)}
          placeholder={t('bestiary.newFolderPlaceholderExample')}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleCreateFolder();
          }}
        />
      </Modal>

      {/* Assign Monster to Folders Modal */}
      <Modal
        isOpen={Boolean(folderAssignMonster)}
        onClose={() => setFolderAssignMonster(null)}
        size="sm"
        title={
          folderAssignMonster
            ? t('bestiary.foldersForMonsterTitle', {
                name:
                  language === 'en'
                    ? folderAssignMonster.name_en || folderAssignMonster.name_ru || ''
                    : cleanRussianText(
                        folderAssignMonster.name_ru || folderAssignMonster.name_en || ''
                      ),
              })
            : ''
        }
        icon={<Folder className="h-4 w-4 text-accent" />}
        footer={
          <Button variant="primary" size="sm" onClick={() => setFolderAssignMonster(null)}>
            {t('bestiary.done')}
          </Button>
        }
      >
        {folderAssignMonster && (
          <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-1">
            {FOLDERS.filter((f) => f.id !== 'all').map((folder) => {
              const assigned = (creatureFolderMap[folderAssignMonster.id] || []).includes(folder.id);
              return (
                <Button
                  key={folder.id}
                  variant={assigned ? 'outline' : 'secondary'}
                  size="sm"
                  active={assigned}
                  onClick={() => handleToggleMonsterFolder(folderAssignMonster.id, folder.id)}
                  className="w-full justify-between"
                >
                  <span>{folder.label}</span>
                  {assigned && <Check className="h-3.5 w-3.5 text-accent" />}
                </Button>
              );
            })}
          </div>
        )}
      </Modal>

      <HomebrewMonsterModal
        isOpen={isHomebrewModalOpen}
        onClose={() => {
          setIsHomebrewModalOpen(false);
          setEditingMonsterData(undefined);
        }}
        initialData={editingMonsterData}
        onCreated={(newM) => {
          setCustomMonsters((prev) => [newM, ...prev.filter((c) => c.id !== newM.id)]);
        }}
      />
    </div>
  );
}
