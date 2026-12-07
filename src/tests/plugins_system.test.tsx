import { beforeEach, describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import {
  createPluginTemplate,
  pluginService,
  validatePluginManifest,
} from '../services/pluginService';
import { usePluginStore } from '../store/pluginStore';
import { useSettingsStore } from '../store/settingsStore';
import { PluginsPanel } from '../components/settings/PluginsPanel';

describe('Plugin System (Phase 3)', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
    usePluginStore.getState().load();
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
});
