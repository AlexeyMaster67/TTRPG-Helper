import { ParsedMonster } from '../types/database';

export interface PluginMagicItem {
  rarity?: 'common' | 'uncommon' | 'rare' | 'very_rare' | 'legendary';
  name: string;
  type: string;
  desc: string;
}

export interface PluginRuleEntry {
  title: string;
  summary: string;
}

export interface TtrpgPluginManifest {
  id: string;
  name: string;
  version: string;
  author?: string;
  description?: string;
  enabled: boolean;
  isBuiltIn?: boolean;
  monsters?: ParsedMonster[];
  trinkets?: string[];
  magicItems?: PluginMagicItem[];
  rulesNotes?: PluginRuleEntry[];
  themeOverrides?: Record<string, string>;
}

const STORAGE_KEY = 'ttrpg_plugins_v1';
const APPLIED_THEME_VARS_KEY = '__ttrpg_plugin_theme_vars';

function buildPluginMonster(
  partial: Partial<ParsedMonster> & { id: string; name_en: string; name_ru: string }
): ParsedMonster {
  return {
    size: 'Medium',
    size_ru: 'Средний',
    creature_type: 'monstrosity',
    creature_type_ru: 'Монстр',
    alignment: 'unaligned',
    ac: 12,
    hp_average: 20,
    hp_formula: '3d8 + 6',
    speed: '30 ft.',
    init_bonus: 1,
    passive_init: 11,
    cr: '1/2',
    pb: 2,
    str: 12,
    dex: 12,
    con: 12,
    intellect: 10,
    wis: 10,
    cha: 10,
    saves: {},
    skills: {},
    damage_vulnerabilities: '',
    damage_resistances: '',
    damage_immunities: '',
    condition_immunities: '',
    senses: '',
    languages: '',
    traits: [],
    actions: [],
    bonus_actions: [],
    reactions: [],
    legendary_actions: [],
    spells: [],
    source: 'Plugin',
    is_srd: false,
    is_custom: true,
    ...partial,
  };
}

export const BUILTIN_SAMPLE_PLUGINS: TtrpgPluginManifest[] = [
  {
    id: 'builtin-emerald-theme',
    name: 'Emerald Sanctuary Theme',
    version: '1.0.0',
    author: 'TTRPG Helper',
    description: 'Calm emerald & jade accent theme override for dark minimal UI.',
    enabled: false,
    isBuiltIn: true,
    themeOverrides: {
      '--accent': '#3dd68c',
      '--accent-hover': '#5ae0a0',
      '--accent-active': '#28b873',
      '--accent-subtle': 'rgba(61, 214, 140, 0.12)',
      '--border-accent': 'rgba(61, 214, 140, 0.38)',
      '--focus-ring': 'rgba(61, 214, 140, 0.45)',
    },
  },
  {
    id: 'builtin-frontier-pack',
    name: 'Frontier Encounters & Trinkets',
    version: '1.0.0',
    author: 'TTRPG Helper',
    description: 'Adds 2 custom frontier creatures and 5 atmospheric travel trinkets.',
    enabled: false,
    isBuiltIn: true,
    trinkets: [
      'A brass compass whose needle always points toward the nearest tavern',
      'A petrified owl feather warm to the touch',
      'A silver coin stamped with a ruler who has not yet been born',
      'A tiny glass vial of fog that swirls when storms approach',
      'A leather-bound notebook filled with half-erased star charts',
    ],
    monsters: [
      buildPluginMonster({
        id: 'plugin-mire-stalker',
        name_en: 'Mire Stalker',
        name_ru: 'Болотный ловчий',
        creature_type: 'monstrosity',
        creature_type_ru: 'Монстр',
        alignment: 'neutral evil',
        ac: 14,
        hp_average: 45,
        hp_formula: '6d8 + 18',
        speed: '30 ft., swim 40 ft.',
        cr: '2',
        xp: 450,
        str: 15,
        dex: 16,
        con: 16,
        intellect: 6,
        wis: 12,
        cha: 5,
        traits: [
          {
            name: 'Swamp Camouflage',
            desc: 'Advantage on Dexterity (Stealth) checks made to hide in marshy terrain.',
          },
        ],
        actions: [
          {
            name: 'Barbed Lash',
            desc: 'Melee Weapon Attack: +5 to hit, reach 10 ft., one target. Hit: 10 (2d6 + 3) slashing damage.',
          },
        ],
      }),
      buildPluginMonster({
        id: 'plugin-clockwork-hound',
        name_en: 'Clockwork Hound',
        name_ru: 'Заводная гончая',
        creature_type: 'construct',
        creature_type_ru: 'Конструкт',
        alignment: 'unaligned',
        ac: 16,
        hp_average: 33,
        hp_formula: '6d8 + 6',
        speed: '40 ft.',
        cr: '1',
        xp: 200,
        str: 14,
        dex: 14,
        con: 12,
        intellect: 4,
        wis: 10,
        cha: 3,
        traits: [
          {
            name: 'Immutable Form',
            desc: 'Immune to any spell or effect that would alter its form.',
          },
        ],
        actions: [
          {
            name: 'Iron Jaws',
            desc: 'Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 9 (2d6 + 2) piercing damage.',
          },
        ],
      }),
    ],
  },
];

export function createPluginTemplate(): TtrpgPluginManifest {
  return {
    id: `custom-pack-${Date.now()}`,
    name: 'My Custom TTRPG Pack',
    version: '1.0.0',
    author: 'DM',
    description: 'Custom creatures, trinkets, magic items, rules notes, or theme overrides.',
    enabled: true,
    monsters: [],
    trinkets: ['A carved bone die that always rolls odd numbers'],
    magicItems: [
      {
        rarity: 'uncommon',
        name: 'Lantern of Whispering Paths',
        type: 'Wondrous Item',
        desc: 'Reveals faint footsteps made within the last hour in dim light.',
      },
    ],
    rulesNotes: [
      {
        title: 'Flanking Bonus',
        summary: 'Optional rule: flanking grants +2 to melee attack rolls instead of advantage.',
      },
    ],
  };
}

export function validatePluginManifest(raw: unknown): TtrpgPluginManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid plugin JSON: expected an object.');
  }
  const obj = raw as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!name) {
    throw new Error('Plugin manifest must include a non-empty "name".');
  }

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : `plugin-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;

  const version = typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : '1.0.0';

  const safeThemeOverrides: Record<string, string> | undefined =
    obj.themeOverrides && typeof obj.themeOverrides === 'object'
      ? Object.fromEntries(
          Object.entries(obj.themeOverrides as Record<string, unknown>).filter(
            ([k, v]) => k.startsWith('--') && typeof v === 'string' && v.length < 120
          ) as Array<[string, string]>
        )
      : undefined;

  return {
    id,
    name,
    version,
    author: typeof obj.author === 'string' ? obj.author.trim() : undefined,
    description: typeof obj.description === 'string' ? obj.description.trim() : undefined,
    enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
    isBuiltIn: Boolean(obj.isBuiltIn),
    monsters: Array.isArray(obj.monsters) ? (obj.monsters as ParsedMonster[]) : undefined,
    trinkets: Array.isArray(obj.trinkets)
      ? obj.trinkets.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      : undefined,
    magicItems: Array.isArray(obj.magicItems)
      ? (obj.magicItems as PluginMagicItem[]).filter((m) => m && typeof m.name === 'string')
      : undefined,
    rulesNotes: Array.isArray(obj.rulesNotes)
      ? (obj.rulesNotes as PluginRuleEntry[]).filter((r) => r && typeof r.title === 'string')
      : undefined,
    themeOverrides:
      safeThemeOverrides && Object.keys(safeThemeOverrides).length > 0
        ? safeThemeOverrides
        : undefined,
  };
}

export const pluginService = {
  loadPlugins(): TtrpgPluginManifest[] {
    try {
      if (typeof localStorage === 'undefined') return [...BUILTIN_SAMPLE_PLUGINS];
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(BUILTIN_SAMPLE_PLUGINS));
        return [...BUILTIN_SAMPLE_PLUGINS];
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch (e) {
      console.warn('[PluginService] Failed to load plugins:', e);
    }
    return [...BUILTIN_SAMPLE_PLUGINS];
  },

  savePlugins(plugins: TtrpgPluginManifest[]): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(plugins));
      }
    } catch (e) {
      console.warn('[PluginService] Failed to save plugins:', e);
    }
  },

  getActiveMonsters(plugins?: TtrpgPluginManifest[]): ParsedMonster[] {
    const list = plugins ?? this.loadPlugins();
    const out: ParsedMonster[] = [];
    for (const p of list) {
      if (p.enabled && Array.isArray(p.monsters)) {
        for (const m of p.monsters) {
          out.push({
            ...m,
            id: m.id || `${p.id}-${m.name_en || m.name_ru || 'monster'}`,
          });
        }
      }
    }
    return out;
  },

  getActiveTrinkets(plugins?: TtrpgPluginManifest[]): string[] {
    const list = plugins ?? this.loadPlugins();
    const out: string[] = [];
    for (const p of list) {
      if (p.enabled && Array.isArray(p.trinkets)) {
        out.push(...p.trinkets);
      }
    }
    return out;
  },

  getActiveMagicItems(plugins?: TtrpgPluginManifest[]): PluginMagicItem[] {
    const list = plugins ?? this.loadPlugins();
    const out: PluginMagicItem[] = [];
    for (const p of list) {
      if (p.enabled && Array.isArray(p.magicItems)) {
        out.push(...p.magicItems);
      }
    }
    return out;
  },

  applyActiveThemeOverrides(plugins?: TtrpgPluginManifest[]): void {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const prevVars = (root as unknown as Record<string, string[] | undefined>)[
      APPLIED_THEME_VARS_KEY
    ];
    if (Array.isArray(prevVars)) {
      for (const key of prevVars) {
        root.style.removeProperty(key);
      }
    }

    const list = plugins ?? this.loadPlugins();
    const nextVars: string[] = [];
    for (const p of list) {
      if (p.enabled && p.themeOverrides) {
        for (const [k, v] of Object.entries(p.themeOverrides)) {
          if (k.startsWith('--')) {
            root.style.setProperty(k, v);
            nextVars.push(k);
          }
        }
      }
    }
    (root as unknown as Record<string, string[] | undefined>)[APPLIED_THEME_VARS_KEY] = nextVars;
  },
};
