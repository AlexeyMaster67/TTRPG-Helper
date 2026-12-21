import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import {
  createPluginTemplate,
  pluginService,
  validatePluginManifest,
} from '../services/pluginService';
import { usePluginStore } from '../store/pluginStore';
import { useSettingsStore } from '../store/settingsStore';
import { PluginsPanel } from '../components/settings/PluginsPanel';
import { dbService } from '../services/dbService';
import {
  buildAtlasStampSvgMarkup,
  getAllAtlasStampDefs,
  type AtlasPaletteColors,
} from '../data/atlasStamps';

describe('Plugin System (Phase 3)', () => {
  beforeEach(() => {
    if (typeof localStorage === 'undefined') {
      const store = new Map<string, string>();
      vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => {
          store.clear();
        },
      });
    } else {
      localStorage.clear();
    }
    usePluginStore.getState().load();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('validates and installs custom JSON plugin manifests', () => {
    const template = createPluginTemplate();
    const manifest = validatePluginManifest({
      ...template,
      id: 'test-pack',
      name: 'Test Frontier Pack',
      trinkets: ['Glowing obsidian pebble'],
      monsters: [
        {
          id: 'test-wolf',
          name_en: 'Shadow Wolf',
          name_ru: 'Теневой волк',
          ac: 13,
          hp_average: 22,
          cr: '1/2',
        },
      ],
    });

    expect(manifest.id).toBe('test-pack');
    usePluginStore.getState().installPluginFromJson(JSON.stringify(manifest));

    expect(pluginService.getActiveTrinkets(usePluginStore.getState().plugins)).toContain(
      'Glowing obsidian pebble'
    );
    expect(
      pluginService.getActiveMonsters(usePluginStore.getState().plugins).some((m) => m.id === 'test-wolf')
    ).toBe(true);
  });

  it('toggles built-in plugins on/off and removes custom plugins', () => {
    const initial = usePluginStore.getState().plugins;
    const frontier = initial.find((p) => p.id === 'builtin-frontier-pack');
    expect(frontier?.enabled).toBe(false);
    expect(pluginService.getActiveMonsters(initial)).toHaveLength(0);

    usePluginStore.getState().togglePlugin('builtin-frontier-pack');
    const afterEnable = usePluginStore.getState().plugins;
    expect(pluginService.getActiveMonsters(afterEnable).length).toBeGreaterThanOrEqual(2);
    expect(pluginService.getActiveTrinkets(afterEnable).length).toBeGreaterThanOrEqual(5);

    usePluginStore.getState().togglePlugin('builtin-frontier-pack');
    expect(pluginService.getActiveMonsters(usePluginStore.getState().plugins)).toHaveLength(0);
  });

  it('rejects invalid plugin manifests without a name', () => {
    expect(() => validatePluginManifest({ version: '1.0.0' })).toThrow();
  });

  it('renders PluginsPanel cleanly in both RU and EN without Foundry VTT mentions', () => {
    useSettingsStore.setState({ language: 'ru' });
    const htmlRu = renderToString(<PluginsPanel />);
    expect(htmlRu).toContain('Плагины и пакеты контента');
    expect(htmlRu).toContain('Импорт плагина (.json)');
    expect(htmlRu).not.toContain('Foundry');

    useSettingsStore.setState({ language: 'en' });
    const htmlEn = renderToString(<PluginsPanel />);
    expect(htmlEn).toContain('Plugins &amp; Content Packs');
    expect(htmlEn).toContain('Import Plugin (.json)');
    expect(htmlEn).not.toContain('Foundry');
  });

  it('returns active plugin spells, encounters, effects, and stamps and integrates them', async () => {
    const manifest = validatePluginManifest({
      id: 'v2-pack',
      name: 'V2 Expansion Pack',
      version: '2.0.0',
      enabled: true,
      spells: [
        {
          id: 'plugin-spell-ember-dart',
          name_en: 'Ember Dart',
          name_ru: 'Угольная стрела',
          level: 1,
          school: 'Evocation',
          school_ru: 'Воплощение',
          casting_time_ru: '1 действие',
          range_ru: '60 фт.',
          duration_ru: 'Мгновенно',
          description_ru: 'Вы мечете раскалённый уголь.',
        },
        {
          id: 'plugin-spell-mist-step',
          name_en: 'Mist Step',
          name_ru: 'Шаг тумана',
          level: 2,
          school: 'Conjuration',
          school_ru: 'Вызов',
          casting_time_ru: '1 бонусное действие',
          range_ru: 'На себя',
          duration_ru: 'Мгновенно',
          description_ru: 'Вы растворяетесь в тумане.',
        },
      ],
      encounters: [
        {
          id: 'plugin-enc-ambush',
          name: 'Bridge Ambush',
          combatants: [],
        },
      ],
      effects: [
        {
          id: 'plugin-eff-frost-aura',
          name: 'Морозная аура',
          name_en: 'Frost Aura',
          durationRounds: 3,
          modifiers: { acBonus: 1 },
        },
      ],
      stamps: [
        {
          id: 'plugin-stamp-obelisk',
          category: 'civilization',
          labelKey: 'Obelisk',
          defaultScale: 1,
          viewBox: 32,
          paths: [{ d: 'M 12 28 L 16 4 L 20 28 Z', fill: 'accent', strokeWidth: 1.5, closed: true }],
        },
        {
          // Invalid stamp missing paths should be filtered out by validatePluginManifest
          id: 'invalid-stamp',
          category: 'nature',
          labelKey: 'Broken',
        },
      ],
    });

    usePluginStore.getState().installPluginFromJson(JSON.stringify(manifest));
    const plugins = usePluginStore.getState().plugins;

    // Spells
    const activeSpells = pluginService.getActiveSpells(plugins);
    expect(activeSpells).toHaveLength(2);
    expect(activeSpells[0].source).toBe('V2 Expansion Pack');
    expect(activeSpells[0].classes).toEqual([]);
    expect(activeSpells[0].components_v).toBe(true);

    // Search spells merges plugin spells and applies query/level/school filters + limit
    const byQuery = await dbService.searchSpells('Ember', 1, 'Evocation', 10);
    expect(byQuery.some((s) => s.id === 'plugin-spell-ember-dart')).toBe(true);
    expect(byQuery.some((s) => s.id === 'plugin-spell-mist-step')).toBe(false);

    const limited = await dbService.searchSpells('', undefined, undefined, 1);
    expect(limited).toHaveLength(1);
    expect(limited[0].id).toBe('plugin-spell-ember-dart');

    // Encounters
    const activeEncounters = pluginService.getActiveEncounters(plugins);
    expect(activeEncounters).toHaveLength(1);
    expect(activeEncounters[0].id).toBe('plugin-enc-ambush');
    expect(activeEncounters[0].folder).toBe('V2 Expansion Pack');
    expect(typeof activeEncounters[0].createdAt).toBe('number');

    // Effects
    const activeEffects = pluginService.getActiveEffects(plugins);
    expect(activeEffects).toHaveLength(1);
    expect(activeEffects[0].id).toBe('plugin-eff-frost-aura');
    expect(activeEffects[0].modifiers?.acBonus).toBe(1);

    // Stamps
    const activeStamps = pluginService.getActiveStamps(plugins);
    expect(activeStamps).toHaveLength(1);
    expect(activeStamps[0].id).toBe('plugin-stamp-obelisk');
    expect(getAllAtlasStampDefs().some((s) => s.id === 'plugin-stamp-obelisk')).toBe(true);

    const mockPalette = {
      stampAccent: '#ff0000',
      stampStroke: '#000000',
      stampFill: '#ffffff',
    } as AtlasPaletteColors;
    const svg = buildAtlasStampSvgMarkup('plugin-stamp-obelisk', 100, 100, 1, 0, mockPalette);
    expect(svg).toContain('M 12 28 L 16 4 L 20 28 Z');

    // Toggling off removes all active plugin contributions
    usePluginStore.getState().togglePlugin('v2-pack');
    const disabledPlugins = usePluginStore.getState().plugins;
    expect(pluginService.getActiveSpells(disabledPlugins)).toHaveLength(0);
    expect(pluginService.getActiveEncounters(disabledPlugins)).toHaveLength(0);
    expect(pluginService.getActiveEffects(disabledPlugins)).toHaveLength(0);
    expect(pluginService.getActiveStamps(disabledPlugins)).toHaveLength(0);
  });
});
