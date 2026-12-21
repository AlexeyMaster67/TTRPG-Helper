import { create } from 'zustand';
import {
  pluginService,
  PluginPanelRegistration,
  TtrpgPluginManifest,
  unregisterPluginRuleEngine,
  validatePluginManifest,
} from '../services/pluginService';

interface PluginStoreState {
  plugins: TtrpgPluginManifest[];
  pluginPanels: PluginPanelRegistration[];
  load: () => void;
  togglePlugin: (id: string) => void;
  installPluginFromJson: (jsonText: string) => TtrpgPluginManifest;
  removePlugin: (id: string) => void;
  registerPluginPanel: (panel: PluginPanelRegistration) => void;
  unregisterPluginPanel: (panelId: string) => void;
  unregisterPluginPanels: (pluginId: string) => void;
}

export const usePluginStore = create<PluginStoreState>((set, get) => ({
  plugins: pluginService.loadPlugins(),
  pluginPanels: [],

  load: () => {
    const plugins = pluginService.loadPlugins();
    pluginService.applyActiveThemeOverrides(plugins);
    set({ plugins });
  },

  togglePlugin: (id) => {
    let disabled = false;
    const updated = get().plugins.map((p) => {
      if (p.id === id) {
        const nextEnabled = !p.enabled;
        disabled = !nextEnabled;
        return { ...p, enabled: nextEnabled };
      }
      return p;
    });
    pluginService.savePlugins(updated);
    pluginService.applyActiveThemeOverrides(updated);
    if (disabled) {
      unregisterPluginRuleEngine(id);
      set({
        plugins: updated,
        pluginPanels: get().pluginPanels.filter((panel) => panel.pluginId !== id),
      });
      return;
    }
    set({ plugins: updated });
  },

  installPluginFromJson: (jsonText) => {
    const parsed = JSON.parse(jsonText);
    const manifest = validatePluginManifest(parsed);
    const existing = get().plugins;
    const idx = existing.findIndex((p) => p.id === manifest.id);
    const updated =
      idx >= 0
        ? existing.map((p, i) => (i === idx ? manifest : p))
        : [manifest, ...existing];
    pluginService.savePlugins(updated);
    pluginService.applyActiveThemeOverrides(updated);
    set({ plugins: updated });
    return manifest;
  },

  removePlugin: (id) => {
    const updated = get().plugins.filter((p) => p.id !== id);
    pluginService.savePlugins(updated);
    pluginService.applyActiveThemeOverrides(updated);
    unregisterPluginRuleEngine(id);
    set({
      plugins: updated,
      pluginPanels: get().pluginPanels.filter((panel) => panel.pluginId !== id),
    });
  },

  registerPluginPanel: (panel) => {
    const current = get().pluginPanels;
    const idx = current.findIndex((p) => p.id === panel.id);
    const next =
      idx >= 0
        ? current.map((p, i) => (i === idx ? panel : p))
        : [...current, panel];
    next.sort((a, b) => (a.order ?? 100) - (b.order ?? 100));
    set({ pluginPanels: next });
  },

  unregisterPluginPanel: (panelId) => {
    set({
      pluginPanels: get().pluginPanels.filter((panel) => panel.id !== panelId),
    });
  },

  unregisterPluginPanels: (pluginId) => {
    set({
      pluginPanels: get().pluginPanels.filter((panel) => panel.pluginId !== pluginId),
    });
  },
}));
