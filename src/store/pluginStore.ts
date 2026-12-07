import { create } from 'zustand';
import {
  pluginService,
  TtrpgPluginManifest,
  validatePluginManifest,
} from '../services/pluginService';

interface PluginStoreState {
  plugins: TtrpgPluginManifest[];
  load: () => void;
  togglePlugin: (id: string) => void;
  installPluginFromJson: (jsonText: string) => TtrpgPluginManifest;
  removePlugin: (id: string) => void;
}

export const usePluginStore = create<PluginStoreState>((set, get) => ({
  plugins: pluginService.loadPlugins(),

  load: () => {
    const plugins = pluginService.loadPlugins();
    pluginService.applyActiveThemeOverrides(plugins);
    set({ plugins });
  },

  togglePlugin: (id) => {
    const updated = get().plugins.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p));
    pluginService.savePlugins(updated);
    pluginService.applyActiveThemeOverrides(updated);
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
    set({ plugins: updated });
  },
}));
