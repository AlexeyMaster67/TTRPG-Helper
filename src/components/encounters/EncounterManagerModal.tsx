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
  Dices,
  Play,
  ListPlus,
  RefreshCw,
} from 'lucide-react';
import { useEncounterStore } from '../../store/encounterStore';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { useSettingsStore } from '../../store/settingsStore';
import { pluginService } from '../../services/pluginService';
import { usePluginStore } from '../../store/pluginStore';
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

type QuickBiome = 'dungeon' | 'forest' | 'cave' | 'urban' | 'swamp' | 'desert';
type QuickDifficulty = 'easy' | 'medium' | 'hard' | 'deadly';

interface SrdCreatureEntry extends QuickMonster {
  biomes: QuickBiome[];
}

const QUICK_BIOMES: { id: QuickBiome; en: string; ru: string }[] = [
  { id: 'dungeon', en: 'Dungeon', ru: 'Подземелье' },
  { id: 'forest', en: 'Forest', ru: 'Лес' },
  { id: 'cave', en: 'Cave', ru: 'Пещера' },
  { id: 'urban', en: 'Urban', ru: 'Город' },
  { id: 'swamp', en: 'Swamp', ru: 'Болото' },
  { id: 'desert', en: 'Desert', ru: 'Пустыня' },
];

const QUICK_DIFFICULTIES: {
  id: QuickDifficulty;
  en: string;
  ru: string;
  ruEncounterDiff: EncounterDifficulty;
  variant: 'heal' | 'accent' | 'warning' | 'damage';
}[] = [
  { id: 'easy', en: 'Easy', ru: 'Легко', ruEncounterDiff: 'Легко', variant: 'heal' },
  { id: 'medium', en: 'Medium', ru: 'Средне', ruEncounterDiff: 'Средне', variant: 'accent' },
  { id: 'hard', en: 'Hard', ru: 'Сложно', ruEncounterDiff: 'Сложно', variant: 'warning' },
  { id: 'deadly', en: 'Deadly', ru: 'Смертельно', ruEncounterDiff: 'Смертельно', variant: 'damage' },
];

// Local SRD-safe creature table for instant offline encounter generation
const SRD_BIOME_CREATURES: SrdCreatureEntry[] = [
  // CR 1/8
  { name: 'Kobold', nameRu: 'Кобольд', cr: '1/8', ac: 12, hp: 5, initBonus: 2, speed: '30 ft.', biomes: ['dungeon', 'cave', 'desert'] },
  { name: 'Cultist', nameRu: 'Культист', cr: '1/8', ac: 12, hp: 9, initBonus: 1, speed: '30 ft.', biomes: ['dungeon', 'urban', 'cave'] },
  { name: 'Bandit', nameRu: 'Бандит', cr: '1/8', ac: 12, hp: 11, initBonus: 1, speed: '30 ft.', biomes: ['forest', 'urban', 'desert'] },
  { name: 'Stirge', nameRu: 'Кровосос', cr: '1/8', ac: 14, hp: 2, initBonus: 3, speed: '10 ft., fly 40 ft.', biomes: ['cave', 'swamp', 'dungeon'] },
  { name: 'Guard', nameRu: 'Стражник', cr: '1/8', ac: 16, hp: 11, initBonus: 1, speed: '30 ft.', biomes: ['urban', 'dungeon'] },
  // CR 1/4
  { name: 'Goblin', nameRu: 'Гоблин', cr: '1/4', ac: 15, hp: 7, initBonus: 2, speed: '30 ft.', biomes: ['forest', 'cave', 'dungeon'] },
  { name: 'Skeleton', nameRu: 'Скелет', cr: '1/4', ac: 13, hp: 13, initBonus: 2, speed: '30 ft.', biomes: ['dungeon', 'cave', 'desert'] },
  { name: 'Zombie', nameRu: 'Зомби', cr: '1/4', ac: 8, hp: 22, initBonus: -2, speed: '20 ft.', biomes: ['dungeon', 'swamp', 'urban'] },
  { name: 'Wolf', nameRu: 'Волк', cr: '1/4', ac: 13, hp: 11, initBonus: 2, speed: '40 ft.', biomes: ['forest', 'cave'] },
  { name: 'Giant Frog', nameRu: 'Гигантская лягушка', cr: '1/4', ac: 11, hp: 18, initBonus: 1, speed: '30 ft., swim 30 ft.', biomes: ['swamp'] },
  { name: 'Giant Scorpion', nameRu: 'Гигантский скорпион', cr: '3', ac: 15, hp: 52, initBonus: 1, speed: '40 ft.', biomes: ['desert', 'cave'] },
  // CR 1/2
  { name: 'Orc', nameRu: 'Орк', cr: '1/2', ac: 13, hp: 15, initBonus: 1, speed: '30 ft.', biomes: ['cave', 'forest', 'desert'] },
  { name: 'Hobgoblin', nameRu: 'Хобгоблин', cr: '1/2', ac: 18, hp: 11, initBonus: 1, speed: '30 ft.', biomes: ['dungeon', 'forest', 'urban'] },
  { name: 'Shadow', nameRu: 'Тень', cr: '1/2', ac: 12, hp: 16, initBonus: 2, speed: '40 ft.', biomes: ['dungeon', 'urban', 'swamp'] },
  { name: 'Crocodile', nameRu: 'Крокодил', cr: '1/2', ac: 12, hp: 19, initBonus: 0, speed: '20 ft., swim 30 ft.', biomes: ['swamp'] },
  { name: 'Thug', nameRu: 'Головорез', cr: '1/2', ac: 11, hp: 32, initBonus: 0, speed: '30 ft.', biomes: ['urban', 'desert'] },
  { name: 'Gnoll', nameRu: 'Гнолл', cr: '1/2', ac: 15, hp: 22, initBonus: 1, speed: '30 ft.', biomes: ['desert', 'forest'] },
  // CR 1
  { name: 'Dire Wolf', nameRu: 'Лютоволк', cr: '1', ac: 14, hp: 37, initBonus: 2, speed: '50 ft.', biomes: ['forest', 'cave'] },
  { name: 'Ghoul', nameRu: 'Вурдалак', cr: '1', ac: 12, hp: 22, initBonus: 2, speed: '30 ft.', biomes: ['dungeon', 'swamp', 'urban'] },
  { name: 'Bugbear', nameRu: 'Медвежатник', cr: '1', ac: 16, hp: 27, initBonus: 2, speed: '30 ft.', biomes: ['cave', 'dungeon', 'forest'] },
  { name: 'Giant Spider', nameRu: 'Гигантский паук', cr: '1', ac: 14, hp: 26, initBonus: 3, speed: '30 ft., climb 30 ft.', biomes: ['cave', 'forest', 'dungeon'] },
  { name: 'Spy', nameRu: 'Шпион', cr: '1', ac: 12, hp: 27, initBonus: 2, speed: '30 ft.', biomes: ['urban'] },
  { name: 'Giant Hyena', nameRu: 'Гигантская гиена', cr: '1', ac: 12, hp: 45, initBonus: 2, speed: '50 ft.', biomes: ['desert'] },
  // CR 2
  { name: 'Ogre', nameRu: 'Огр', cr: '2', ac: 11, hp: 59, initBonus: -1, speed: '40 ft.', biomes: ['cave', 'forest', 'swamp'] },
  { name: 'Gargoyle', nameRu: 'Гаргулья', cr: '2', ac: 15, hp: 52, initBonus: 0, speed: '30 ft., fly 60 ft.', biomes: ['dungeon', 'urban'] },
  { name: 'Cult Fanatic', nameRu: 'Фанатик культа', cr: '2', ac: 13, hp: 33, initBonus: 2, speed: '30 ft.', biomes: ['dungeon', 'urban'] },
  { name: 'Ochre Jelly', nameRu: 'Охристое желе', cr: '2', ac: 8, hp: 45, initBonus: -2, speed: '10 ft., climb 10 ft.', biomes: ['dungeon', 'cave'] },
  { name: 'Will-o\'-Wisp', nameRu: 'Блуждающий огонёк', cr: '2', ac: 19, hp: 22, initBonus: 9, speed: '0 ft., fly 50 ft.', biomes: ['swamp'] },
  { name: 'Swarm of Poisonous Snakes', nameRu: 'Рой ядовитых змей', cr: '2', ac: 14, hp: 36, initBonus: 4, speed: '30 ft., swim 30 ft.', biomes: ['swamp', 'desert', 'forest'] },
  // CR 3
  { name: 'Minotaur', nameRu: 'Минотавр', cr: '3', ac: 14, hp: 76, initBonus: 0, speed: '40 ft.', biomes: ['dungeon', 'cave'] },
  { name: 'Basilisk', nameRu: 'Василиск', cr: '3', ac: 15, hp: 52, initBonus: -1, speed: '20 ft.', biomes: ['cave', 'desert'] },
  { name: 'Owlbear', nameRu: 'Совомедведь', cr: '3', ac: 13, hp: 59, initBonus: 1, speed: '40 ft.', biomes: ['forest', 'cave'] },
  { name: 'Wight', nameRu: 'Умертвие', cr: '3', ac: 14, hp: 45, initBonus: 2, speed: '30 ft.', biomes: ['dungeon', 'swamp', 'urban'] },
  { name: 'Mummy', nameRu: 'Мумия', cr: '3', ac: 11, hp: 58, initBonus: -1, speed: '20 ft.', biomes: ['desert', 'dungeon'] },
  { name: 'Veteran', nameRu: 'Ветеран', cr: '3', ac: 17, hp: 58, initBonus: 1, speed: '30 ft.', biomes: ['urban', 'forest'] },
  // CR 4-5
  { name: 'Ghost', nameRu: 'Призрак', cr: '4', ac: 11, hp: 45, initBonus: 1, speed: '0 ft., fly 40 ft.', biomes: ['dungeon', 'urban', 'swamp'] },
  { name: 'Ettin', nameRu: 'Эттин', cr: '4', ac: 12, hp: 85, initBonus: -1, speed: '40 ft.', biomes: ['cave', 'forest'] },
  { name: 'Lamia', nameRu: 'Ламия', cr: '4', ac: 13, hp: 97, initBonus: 1, speed: '30 ft.', biomes: ['desert', 'urban'] },
  { name: 'Troll', nameRu: 'Тролль', cr: '5', ac: 15, hp: 84, initBonus: 1, speed: '30 ft.', biomes: ['swamp', 'cave', 'forest'] },
  { name: 'Wraith', nameRu: 'Умертвие-призрак', cr: '5', ac: 13, hp: 67, initBonus: 3, speed: '0 ft., fly 60 ft.', biomes: ['dungeon', 'swamp', 'urban'] },
  { name: 'Earth Elemental', nameRu: 'Элементаль земли', cr: '5', ac: 17, hp: 126, initBonus: -1, speed: '30 ft.', biomes: ['cave', 'dungeon', 'desert'] },
  { name: 'Shambling Mound', nameRu: 'Бродячий курган', cr: '5', ac: 15, hp: 136, initBonus: -1, speed: '20 ft., swim 20 ft.', biomes: ['swamp', 'forest'] },
  // CR 6-8
  { name: 'Mage', nameRu: 'Маг', cr: '6', ac: 12, hp: 40, initBonus: 2, speed: '30 ft.', biomes: ['urban', 'dungeon', 'desert'] },
  { name: 'Chimera', nameRu: 'Химера', cr: '6', ac: 14, hp: 114, initBonus: 0, speed: '30 ft., fly 60 ft.', biomes: ['cave', 'desert'] },
  { name: 'Young Black Dragon', nameRu: 'Молодой чёрный дракон', cr: '7', ac: 18, hp: 127, initBonus: 2, speed: '40 ft., fly 80 ft., swim 40 ft.', biomes: ['swamp', 'cave'] },
  { name: 'Giant Ape', nameRu: 'Гигантская обезьяна', cr: '7', ac: 12, hp: 157, initBonus: 2, speed: '40 ft., climb 40 ft.', biomes: ['forest'] },
  { name: 'Assassin', nameRu: 'Убийца', cr: '8', ac: 15, hp: 78, initBonus: 3, speed: '30 ft.', biomes: ['urban', 'dungeon'] },
  { name: 'Young Green Dragon', nameRu: 'Молодой зелёный дракон', cr: '8', ac: 18, hp: 136, initBonus: 1, speed: '40 ft., fly 80 ft.', biomes: ['forest'] },
  { name: 'Hydra', nameRu: 'Гидра', cr: '8', ac: 15, hp: 172, initBonus: 1, speed: '30 ft., swim 30 ft.', biomes: ['swamp', 'cave'] },
  // CR 9-13+
  { name: 'Treant', nameRu: 'Энт', cr: '9', ac: 16, hp: 138, initBonus: -1, speed: '30 ft.', biomes: ['forest'] },
  { name: 'Stone Golem', nameRu: 'Каменный голем', cr: '10', ac: 17, hp: 178, initBonus: -1, speed: '30 ft.', biomes: ['dungeon', 'urban', 'desert'] },
  { name: 'Roc', nameRu: 'Рух', cr: '11', ac: 15, hp: 248, initBonus: 0, speed: '20 ft., fly 120 ft.', biomes: ['desert', 'forest'] },
  { name: 'Archmage', nameRu: 'Архимаг', cr: '12', ac: 12, hp: 99, initBonus: 2, speed: '30 ft.', biomes: ['urban', 'dungeon'] },
  { name: 'Vampire', nameRu: 'Вампир', cr: '13', ac: 16, hp: 144, initBonus: 4, speed: '30 ft.', biomes: ['dungeon', 'urban', 'swamp'] },
  { name: 'Adult Brass Dragon', nameRu: 'Взрослый латунный дракон', cr: '13', ac: 18, hp: 172, initBonus: 0, speed: '40 ft., burrow 30 ft., fly 80 ft.', biomes: ['desert', 'cave'] },
  { name: 'Purple Worm', nameRu: 'Пурпурный червь', cr: '15', ac: 18, hp: 247, initBonus: -2, speed: '50 ft., burrow 30 ft.', biomes: ['cave', 'desert'] },
  { name: 'Iron Golem', nameRu: 'Железный голем', cr: '16', ac: 20, hp: 210, initBonus: -1, speed: '30 ft.', biomes: ['dungeon', 'urban'] },
];

interface GeneratedEncounterPreview {
  biome: QuickBiome;
  difficulty: QuickDifficulty;
  encounterDifficulty: EncounterDifficulty;
  combatants: EncounterCombatantPreset[];
  totalXp: number;
  adjustedXp: number;
}

function generateBalancedEncounter(
  biome: QuickBiome,
  difficulty: QuickDifficulty,
  partyCount: number,
  partyLevel: number,
  systemId?: string
): GeneratedEncounterPreview {
  const safeCount = Math.max(1, partyCount);
  const [eTh, mTh, hTh, dTh] = getPartyThresholds(partyLevel, systemId);
  const targetMap: Record<QuickDifficulty, number> = {
    easy: eTh * safeCount,
    medium: mTh * safeCount,
    hard: hTh * safeCount,
    deadly: dTh * safeCount,
  };
  const targetXp = targetMap[difficulty];

  const pool = SRD_BIOME_CREATURES.filter((c) => c.biomes.includes(biome));
  const fallbackPool = pool.length > 0 ? pool : SRD_BIOME_CREATURES;
  const maxSingleXp = Math.max(targetXp * 1.15, getXpForCr('1/8'));
  const minSingleXp = Math.max(0, targetXp * 0.04);

  const usable = fallbackPool.filter((c) => {
    const xp = getXpForCr(c.cr);
    return xp <= maxSingleXp && xp >= minSingleXp;
  });
  const candidates = usable.length > 0 ? usable : fallbackPool.filter((c) => getXpForCr(c.cr) <= maxSingleXp);
  const finalCandidates = candidates.length > 0 ? candidates : [fallbackPool[0]];

  let bestCombo: SrdCreatureEntry[] = [finalCandidates[0]];
  let bestScore = Infinity;

  for (let attempt = 0; attempt < 24; attempt++) {
    const picked: SrdCreatureEntry[] = [];
    let rawXp = 0;
    const maxMonsters = attempt % 3 === 0 ? 1 : 2 + Math.floor(Math.random() * 5);

    // Pick a primary creature biased toward the middle/upper end of candidates
    const lead = finalCandidates[Math.floor(Math.random() * finalCandidates.length)];
    picked.push(lead);
    rawXp += getXpForCr(lead.cr);

    while (picked.length < maxMonsters) {
      const nextCount = picked.length + 1;
      const nextMult = getMonsterMultiplier(nextCount, systemId);
      const currentAdj = rawXp * getMonsterMultiplier(picked.length, systemId);
      if (currentAdj >= targetXp * 0.85) break;

      // 60% chance to reinforce with the same creature for clean packs
      const addSame = Math.random() < 0.6;
      const choice = addSame
        ? lead
        : finalCandidates[Math.floor(Math.random() * finalCandidates.length)];
      const nextAdj = (rawXp + getXpForCr(choice.cr)) * nextMult;
      if (nextAdj <= targetXp * 1.25) {
        picked.push(choice);
        rawXp += getXpForCr(choice.cr);
      } else {
        break;
      }
    }

    const mult = getMonsterMultiplier(picked.length, systemId);
    const adjustedXp = Math.round(rawXp * mult);
    const ratioDiff = Math.abs(adjustedXp - targetXp) / Math.max(1, targetXp);
    // Slight preference for balanced packs (2-5 monsters) over lone tiny monsters
    const score = ratioDiff + (adjustedXp > targetXp * 1.15 ? 0.25 : 0);

    if (score < bestScore) {
      bestScore = score;
      bestCombo = picked;
    }
  }

  // Count occurrences to auto-number duplicates cleanly (#1, #2, ...)
  const totals = new Map<string, number>();
  for (const c of bestCombo) {
    totals.set(c.name, (totals.get(c.name) || 0) + 1);
  }
  const seen = new Map<string, number>();
  const combatants: EncounterCombatantPreset[] = bestCombo.map((c) => {
    const total = totals.get(c.name) || 1;
    const idx = (seen.get(c.name) || 0) + 1;
    seen.set(c.name, idx);
    const suffix = total > 1 ? ` #${idx}` : '';
    return {
      name: `${c.name}${suffix}`,
      nameRu: `${c.nameRu}${suffix}`,
      cr: c.cr,
      isPlayer: false,
      hp: c.hp,
      maxHp: c.hp,
      ac: c.ac,
      initBonus: c.initBonus,
      speed: c.speed,
      color: '#E01A22',
    };
  });

  const totalXp = combatants.reduce((sum, c) => sum + getXpForCr(c.cr), 0);
  const adjustedXp = Math.round(totalXp * getMonsterMultiplier(combatants.length, systemId));
  const diffEntry = QUICK_DIFFICULTIES.find((d) => d.id === difficulty);

  return {
    biome,
    difficulty,
    encounterDifficulty: diffEntry ? diffEntry.ruEncounterDiff : 'Средне',
    combatants,
    totalXp,
    adjustedXp,
  };
}

export function EncounterManagerModal() {
  const { t, language } = useTranslation();
  const isEn = language === 'en';
  const currentSystemId = useSettingsStore((s) => s.currentSystemId);
  const is2024 = isDnd2024System(currentSystemId);

  const {
    encounters: storedEncounters,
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
  const plugins = usePluginStore((s) => s.plugins);
  const encounters = useMemo(
    () => [...pluginService.getActiveEncounters(plugins), ...storedEncounters],
    [plugins, storedEncounters]
  );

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

  const [quickBiome, setQuickBiome] = useState<QuickBiome>('dungeon');
  const [quickDifficulty, setQuickDifficulty] = useState<QuickDifficulty>('medium');
  const [quickPreview, setQuickPreview] = useState<GeneratedEncounterPreview | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
    };
  }, []);

  const showNotice = (message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, 3000);
  };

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
      showNotice(t('encounters.noEnemiesNotice'));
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
    showNotice(t('encounters.savedSuccessNotice', { name: saveName }));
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
      showNotice(t('encounters.addMonsterNotice'));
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
    showNotice(t('encounters.builtSavedSuccessNotice', { name: finalName }));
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
      showNotice(t('encounters.importedNotice', { count }));
    } catch {
      showNotice(t('encounters.importErrorNotice'));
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

  const handleGenerateQuickEncounter = () => {
    const generated = generateBalancedEncounter(
      quickBiome,
      quickDifficulty,
      partyCount,
      partyLevel,
      currentSystemId
    );
    setQuickPreview(generated);
  };

  const buildEncounterPayloadFromPreview = (preview: GeneratedEncounterPreview) => {
    const biomeMeta = QUICK_BIOMES.find((b) => b.id === preview.biome);
    const biomeLabel = biomeMeta ? (isEn ? biomeMeta.en : biomeMeta.ru) : preview.biome;
    const diffMeta = QUICK_DIFFICULTIES.find((d) => d.id === preview.difficulty);
    const diffLabel = diffMeta ? (isEn ? diffMeta.en : diffMeta.ru) : preview.difficulty;

    return {
      name: isEn
        ? `${biomeLabel} Skirmish (${diffLabel})`
        : `Столкновение: ${biomeLabel} (${diffLabel})`,
      folder: biomeLabel,
      description: isEn
        ? `Quick-generated for level ${partyLevel} party (${partyCount} heroes).`
        : `Быстрая генерация для отряда ${partyLevel} ур. (${partyCount} героев).`,
      combatants: preview.combatants,
      totalXp: preview.totalXp,
      adjustedXp: preview.adjustedXp,
      difficulty: preview.encounterDifficulty,
    };
  };

  const handleAddQuickToList = () => {
    if (!quickPreview) return;
    const payload = buildEncounterPayloadFromPreview(quickPreview);
    addEncounter(payload);
    showNotice(
      isEn
        ? `Added "${payload.name}" to encounters`
        : `Добавлено в список: «${payload.name}»`
    );
    setQuickPreview(null);
  };

  const handleLaunchQuickEncounter = () => {
    if (!quickPreview) return;
    const payload = buildEncounterPayloadFromPreview(quickPreview);
    addEncounter(payload);
    const created = useEncounterStore.getState().encounters[0];
    if (created && created.name === payload.name) {
      loadEncounterIntoCombat(created.id, 'replace');
    }
    setQuickPreview(null);
  };

  const getGroupedMonsters = (list: EncounterCombatantPreset[]) => {
    const map = new Map<string, { name: string; cr?: string; count: number }>();
    for (const c of list) {
      const baseName = (isEn ? c.name : c.nameRu || c.name).replace(/\s+#?\d+$/, '');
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

        {/* 5-SECOND QUICK ENCOUNTER GENERATOR */}
        <Card variant="subtle" className="p-2.5 px-3 space-y-2.5 border-border-accent/40">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-accent shrink-0">
              <Dices className="h-3.5 w-3.5" />
              <span>{isEn ? 'Quick Generator' : 'Быстрый генератор'}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
              <label className="flex items-center gap-1.5 text-[11px] text-secondary">
                <span className="text-muted">{isEn ? 'Biome:' : 'Биом:'}</span>
                <select
                  value={quickBiome}
                  onChange={(e) => setQuickBiome(e.target.value as QuickBiome)}
                  className="bg-canvas border border-hairline rounded px-2 py-1 text-xs text-primary focus:outline-none focus:border-border-accent"
                >
                  {QUICK_BIOMES.map((b) => (
                    <option key={b.id} value={b.id}>
                      {isEn ? b.en : b.ru}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-1.5 text-[11px] text-secondary">
                <span className="text-muted">{isEn ? 'Level:' : 'Уровень:'}</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={partyLevel}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!isNaN(val)) {
                      setPartyLevel(Math.min(20, Math.max(1, val)));
                    }
                  }}
                  className="w-14 bg-canvas border border-hairline rounded px-1.5 py-1 text-xs font-mono tabular-nums text-primary text-center focus:outline-none focus:border-border-accent"
                />
              </label>

              <label className="flex items-center gap-1.5 text-[11px] text-secondary">
                <span className="text-muted">{isEn ? 'Difficulty:' : 'Сложность:'}</span>
                <select
                  value={quickDifficulty}
                  onChange={(e) => setQuickDifficulty(e.target.value as QuickDifficulty)}
                  className="bg-canvas border border-hairline rounded px-2 py-1 text-xs text-primary focus:outline-none focus:border-border-accent"
                >
                  {QUICK_DIFFICULTIES.map((d) => (
                    <option key={d.id} value={d.id}>
                      {isEn ? d.en : d.ru}
                    </option>
                  ))}
                </select>
              </label>

              <Button
                variant="primary"
                size="xs"
                onClick={handleGenerateQuickEncounter}
                icon={
                  quickPreview ? (
                    <RefreshCw className="h-3 w-3" />
                  ) : (
                    <Dices className="h-3 w-3" />
                  )
                }
              >
                {quickPreview
                  ? isEn
                    ? 'Reroll'
                    : 'Перебросить'
                  : isEn
                    ? 'Generate'
                    : 'Сгенерировать'}
              </Button>
            </div>
          </div>

          {quickPreview && (
            <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-[200px]">
                <Badge
                  variant={getDifficultyVariant(quickPreview.encounterDifficulty)}
                  size="sm"
                >
                  {getDifficultyLabel(quickPreview.encounterDifficulty, isEn ? 'en' : 'ru')}
                </Badge>
                <span className="font-mono tabular-nums text-[11px] text-accent">
                  {quickPreview.totalXp} XP
                </span>
                {!is2024 && quickPreview.adjustedXp !== quickPreview.totalXp && (
                  <span className="font-mono tabular-nums text-[10px] text-muted">
                    ({isEn ? 'adj.' : 'скорр.'} {quickPreview.adjustedXp} XP)
                  </span>
                )}
                <div className="flex flex-wrap gap-1 ml-1">
                  {quickPreview.combatants.map((c, idx) => (
                    <Badge key={idx} variant="neutral" size="sm">
                      {isEn ? c.name : c.nameRu || c.name}
                      <span className="text-dim font-mono ml-1">CR {c.cr}</span>
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={handleAddQuickToList}
                  icon={<ListPlus className="h-3.5 w-3.5" />}
                >
                  {isEn ? 'Add to List' : 'В список'}
                </Button>
                <Button
                  variant="primary"
                  size="xs"
                  onClick={handleLaunchQuickEncounter}
                  icon={<Play className="h-3 w-3" />}
                >
                  {isEn ? 'Launch' : 'В бой'}
                </Button>
                <Button
                  variant="icon"
                  size="xs"
                  onClick={() => setQuickPreview(null)}
                  aria-label={isEn ? 'Dismiss preview' : 'Скрыть'}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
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
