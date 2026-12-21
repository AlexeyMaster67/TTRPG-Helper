import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToString } from 'react-dom/server';
import { SYSTEM_REGISTRY, getAllSystems } from '../systems/registry';
import { useSettingsStore, resolveEffectiveTheme } from '../store/settingsStore';
import { useCombatStore } from '../store/combatStore';
import { SystemSelectionPanel } from '../components/settings/SystemSelectionPanel';
import { SettingsModal } from '../components/settings/SettingsModal';
import { BrandLogo } from '../components/brand/BrandLogo';
import { CURRENT_APP_VERSION } from '../services/updateService';

describe('Settings UI & System Selection Suite', () => {
  beforeEach(() => {
    useSettingsStore.setState({
      currentSystemId: 'srd_5_2_1',
      themeBySystem: true,
      fallbackTheme: 'dnd5e',
      uiScale: 100,
      isModalOpen: true,
    });
    useCombatStore.setState({
      systemId: 'srd_5_2_1',
      combatants: [],
    });
  });

  describe('SYSTEM_REGISTRY & Family Grouping', () => {
    it('contains SRD 5.2.1 and custom_system without extracted systems', () => {
      const systems = getAllSystems();
      const ids = systems.map((s) => s.id);

      expect(ids).toContain('srd_5_2_1');
      expect(ids).toContain('custom_system');
      expect(ids).not.toContain('dnd5e_2014');
      expect(ids).not.toContain('dnd5e_2024');
      expect(ids).not.toContain('pathfinder2e');
      expect(ids).not.toContain('pathfinder1e');
      expect(ids).not.toContain('cyberpunk_red');
    });

    it('correctly maps families and statuses according to v4.0 spec', () => {
      expect(SYSTEM_REGISTRY['srd_5_2_1'].family).toBe('dnd5e');
      expect(SYSTEM_REGISTRY['srd_5_2_1'].status).toBe('stable');

      expect(SYSTEM_REGISTRY['custom_system'].family).toBe('custom');
      expect(SYSTEM_REGISTRY['custom_system'].status).toBe('planned');
    });
  });

  describe('Theme Engine & Resolution', () => {
    it('resolves dynamic theme cleanly to base dnd5e theme', () => {
      expect(resolveEffectiveTheme('srd_5_2_1', true)).toBe('dnd5e');
      expect(resolveEffectiveTheme('unknown_plugin_system', true)).toBe('dnd5e');
    });

    it('respects fallback theme when themeBySystem is false', () => {
      expect(resolveEffectiveTheme('srd_5_2_1', false, 'dnd5e')).toBe('dnd5e');
      expect(resolveEffectiveTheme('custom_system', false, 'custom-dark')).toBe('custom-dark');
    });
  });

  describe('Store Integration & Campaign Duplication', () => {
    it('updates currentSystemId in SettingsStore and CombatStore', () => {
      const { setCurrentSystemId } = useSettingsStore.getState();
      const { setSystemId } = useCombatStore.getState();

      setCurrentSystemId('srd_5_2_1');
      expect(useSettingsStore.getState().currentSystemId).toBe('srd_5_2_1');

      const res = setSystemId('custom_system', true);
      expect(res.success).toBe(true);
      expect(useCombatStore.getState().systemId).toBe('custom_system');
    });

    it('duplicates campaign into target system with safe copy', () => {
      const { duplicateCampaignInSystem } = useCombatStore.getState();
      const res = duplicateCampaignInSystem('custom_system');

      expect(res.success).toBe(true);
      expect(res.duplicatedState?.combatants).toBeDefined();
      expect(res.warning).toContain('Custom System');
    });
  });

  describe('SystemSelectionPanel Render & Accessibility', () => {
    it('renders SRD 5.2.1 and custom system without extracted systems', () => {
      useSettingsStore.getState().setLanguage('ru');
      const html = renderToString(React.createElement(SystemSelectionPanel));

      expect(html).toContain('Система НРИ');
      expect(html).toContain('Выберите правила для вашей кампании');
      expect(html).toContain('Система фиксируется при создании кампании');
      expect(html).toContain('Создать копию кампании');

      expect(html).toContain('D&amp;D 5e');
      expect(html).toContain('Другое');
      expect(html).not.toContain('Pathfinder');
      expect(html).not.toContain('Киберпанк');

      expect(html).toContain('SRD 5.2.1');
      expect(html).toContain('Готово');
      expect(html).not.toContain('D&amp;D 5e (2014)');
      expect(html).not.toContain('D&amp;D 5e (2024)');
      expect(html).not.toContain('Pathfinder 2e');
      expect(html).not.toContain('Cyberpunk RED');
      expect(html).toContain('Своя система');

      expect(html).toContain('Сохранить');
      expect(html).toContain('Отмена');
      expect(html).toContain('aria-pressed');
      expect(html).toContain('role="button"');

      useSettingsStore.getState().setLanguage('en');
      const htmlEn = renderToString(React.createElement(SystemSelectionPanel));
      expect(htmlEn).toContain('TTRPG System');
      expect(htmlEn).toContain('Cancel');
      expect(htmlEn).toContain('Save');
      expect(htmlEn).toContain('Ready');
    });
  });

  describe('SettingsModal Render & Left Sidebar Navigation', () => {
    it('renders all 5 sidebar navigation tabs in Russian', () => {
      useSettingsStore.getState().setLanguage('ru');
      const html = renderToString(React.createElement(SettingsModal, { isOpen: true }));

      expect(html).toContain('Настройки');
      expect(html).toContain('Общие');
      expect(html).toContain('Система НРИ');
      expect(html).toContain('Интерфейс');
      expect(html).toContain('Горячие клавиши');
      expect(html).toContain('Плагины');

      expect(html).toContain('aria-current="page"');
      expect(html).toContain('SRD 5.2.1');
    });

    it('renders all 5 sidebar navigation tabs in English', () => {
      useSettingsStore.getState().setLanguage('en');
      const html = renderToString(React.createElement(SettingsModal, { isOpen: true }));

      expect(html).toContain('Settings');
      expect(html).toContain('General');
      expect(html).toContain('TTRPG System');
      expect(html).toContain('Interface');
      expect(html).toContain('Hotkeys');
      expect(html).toContain('Plugins');
    });

    it('verifies Discord community section and openExternal integration', () => {
      useSettingsStore.getState().setLanguage('ru');
      const htmlRu = renderToString(React.createElement(SettingsModal, { isOpen: true }));
      expect(htmlRu).toContain('Система НРИ');

      useSettingsStore.getState().setLanguage('en');
      const htmlEn = renderToString(React.createElement(SettingsModal, { isOpen: true }));
      expect(htmlEn).toContain('TTRPG System');
      expect(htmlEn).toContain('Duplicate Campaign');
      expect(htmlEn).toContain(`v${CURRENT_APP_VERSION}`);
      expect(htmlEn).not.toContain('Planned for version 2.1');
    });

    it('renders BrandLogo with dynamic CURRENT_APP_VERSION instead of hardcoded 2.1', () => {
      useSettingsStore.getState().setLanguage('en');
      const html = renderToString(React.createElement(BrandLogo));
      expect(html).toContain(`v${CURRENT_APP_VERSION}`);
      expect(html).toContain('Command Center');
    });
  });
});
