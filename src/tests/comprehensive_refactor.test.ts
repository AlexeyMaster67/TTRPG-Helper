import { describe, it, expect } from 'vitest';
import { en } from '../i18n/locales/en';
import { ru } from '../i18n/locales/ru';
import { TOKEN_FRAMES } from '../engine/tokenFrames';
import { lootService } from '../services/lootService';
import { usePartyStore } from '../store/partyStore';
import { useSettingsStore } from '../store/settingsStore';

describe('Comprehensive System-Wide Refactoring Test Suite', () => {
  describe('1. i18n Dictionary Parity & New Namespaces', () => {
    it('has identical keys for new namespaces: dice, handouts, playerDisplay, search', () => {
      expect(Object.keys(en.dice).sort()).toEqual(Object.keys(ru.dice).sort());
      expect(Object.keys(en.handouts).sort()).toEqual(Object.keys(ru.handouts).sort());
      expect(Object.keys(en.playerDisplay).sort()).toEqual(Object.keys(ru.playerDisplay).sort());
      expect(Object.keys(en.search).sort()).toEqual(Object.keys(ru.search).sort());
    });

    it('has complete parity between en and ru across the entire TranslationDictionary', () => {
      const enTopKeys = Object.keys(en).sort();
      const ruTopKeys = Object.keys(ru).sort();
      expect(enTopKeys).toEqual(ruTopKeys);

      for (const section of enTopKeys) {
        const enSecKeys = Object.keys((en as any)[section]).sort();
        const ruSecKeys = Object.keys((ru as any)[section]).sort();
        expect(enSecKeys).toEqual(ruSecKeys);
      }
    });
  });

  describe('2. Token Frames Internationalization', () => {
    it('ensures all 8 token frames have non-empty description and descriptionEn', () => {
      expect(TOKEN_FRAMES.length).toBe(8);
      for (const frame of TOKEN_FRAMES) {
        expect(frame.description).toBeTruthy();
        expect(frame.descriptionEn).toBeTruthy();
        expect(typeof frame.descriptionEn).toBe('string');
        expect(frame.descriptionEn!.length).toBeGreaterThan(5);
      }
    });
  });

  describe('3. Loot Generator d100 and Equipment Assignment', () => {
    it('formats markdown loot in English when lang=en is supplied', () => {
      const mockLoot = {
        id: 'mock-loot-1',
        timestamp: Date.now(),
        mode: 'hoard' as const,
        tierOrCr: 'Tier 1 (CR 0–4)',
        d100Roll: 42,
        bracketInfo: 'Range [41–44]',
        totalGpEquivalent: 350,
        coins: { cp: 0, sp: 50, ep: 0, gp: 345, pp: 0 },
        partySplit: {
          playerCount: 4,
          each: { cp: 0, sp: 12, ep: 0, gp: 86, pp: 0 },
          remainder: { cp: 0, sp: 2, ep: 0, gp: 1, pp: 0 },
          summaryRu: 'Каждый герой получает: 86 зм, 12 см',
          summaryEn: 'Each hero receives: 86 gp, 12 sp',
        },
        valuables: [{ name: 'Garnet', valueGp: 100, category: 'gem' as const }],
        magicItems: [{ name: 'Potion of Healing', rarity: 'common' as const, type: 'potion' as const }],
        trinkets: [],
      };

      const mdEn = lootService.formatLootAsMarkdown(mockLoot, 'en');
      expect(mdEn).toContain('[TREASURE HOARD]');
      expect(mdEn).toContain('**d100 Roll**:');
      expect(mdEn).toContain('Total Value:');
      expect(mdEn).toContain('**Coins**:');
      expect(mdEn).toContain('**Magic Items**:');

      const mdRu = lootService.formatLootAsMarkdown(mockLoot, 'ru');
      expect(mdRu).toContain('[СОКРОВИЩНИЦА]');
      expect(mdRu).toContain('**Бросок кубика d100**:');
      expect(mdRu).toContain('Общая ценность:');
    });

    it('adds item to party member equipment array as structured object', () => {
      const store = usePartyStore.getState();
      // const memberId = 'test-member-' + Date.now();
      store.addMember({
        name: 'Gimli',
        currentHp: 25,
        maxHp: 25,
        ac: 16,
        characterClass: 'Fighter 3',
        level: 3,
        initBonus: 2,
        equipment: [],
      });

      // Emulate giving item to member
      const member = usePartyStore.getState().members.find((m) => m.name === 'Gimli');
      expect(member).toBeDefined();

      const currentEq = member!.equipment || [];
      const newEq = [...currentEq, { id: 'eq-1', name: 'Battleaxe +1', quantity: 1 }];
      store.updateMember(member!.id, { equipment: newEq });

      const updated = usePartyStore.getState().members.find((m) => m.name === 'Gimli');
      expect(updated!.equipment).toHaveLength(1);
      expect(updated!.equipment![0].name).toBe('Battleaxe +1');

      // Cleanup
      store.removeMember(member!.id);
    });
  });

  describe('4. Settings and System Localization Guardrails', () => {
    it('supports switching language between en and ru safely', () => {
      const store = useSettingsStore.getState();
      store.setLanguage('en');
      expect(useSettingsStore.getState().language).toBe('en');

      store.setLanguage('ru');
      expect(useSettingsStore.getState().language).toBe('ru');

      // Reset
      store.setLanguage('en');
    });
  });
});
