import { describe, it, expect } from 'vitest';
import {
  getRuleEngine,
  srd521Engine,
  calculateInitiative,
  calculateHitAgainstAc,
} from '../systems';
import { UniversalCreature } from '../types/system';

describe('Modular D&D Rule Engine (SRD 5.2.1 Core)', () => {
  const createMockCreature = (overrides: Partial<UniversalCreature> = {}): UniversalCreature => ({
    id: 'test-creature-1',
    name: 'Тестовый воин',
    systemId: 'srd_5_2_1',
    systemVersion: '1.0.0',
    isPlayer: true,
    stats: {
      ac: 16,
      hp: 40,
      maxHp: 40,
      tempHp: 10,
      dex: 14,
      dexBonus: 2,
      initBonus: 2,
      passiveInit: 12,
      str: 16,
      con: 14,
      wis: 12,
    },
    resources: {
      hp: { current: 40, max: 40, temp: 10, resetOn: 'long_rest' },
      actionSurge: { current: 0, max: 1, resetOn: 'short_rest' },
    },
    tracks: {
      deathSaves: { name: 'Death Saves', current: 0, max: 3 },
    },
    conditions: [],
    defenses: {
      damageImmunities: ['poison'],
      damageResistances: ['fire'],
      damageVulnerabilities: ['cold'],
      conditionImmunities: [],
      damageReductions: {},
    },
    actions: [],
    senses: {},
    speeds: { walk: 30 },
    notes: '',
    customFields: {},
    ...overrides,
  });

  describe('Registry & Adapter Resolution', () => {
    it('retrieves built-in SRD 5.2.1 rule engine and excludes extracted systems', () => {
      const eSrd = getRuleEngine('srd_5_2_1');
      expect(eSrd).toBeDefined();
      expect(eSrd?.metadata.id).toBe('srd_5_2_1');
      expect(eSrd?.metadata.edition).toBe('5.2.1 (CC-BY)');

      expect(getRuleEngine('dnd5e_2014')).toBeUndefined();
      expect(getRuleEngine('dnd5e_2024')).toBeUndefined();
    });
  });

  describe('Common D&D Initiative (roll + dexBonus + passiveInit/100)', () => {
    it('calculates initiative strictly using decimal tie-breaking formula', () => {
      const init = calculateInitiative(14, 2, 12);
      expect(init).toBe(16.12);

      const creature = createMockCreature();
      const res = srd521Engine.calculateInitiative(creature, 15);
      expect(res.rolledValue).toBe(15);
      expect(res.bonus).toBe(2);
      expect(res.tieBreaker).toBe(0.12);
      expect(res.total).toBe(17.12);
    });
  });

  describe('Common Attack vs AC Resolution', () => {
    it('resolves hit, miss, crit, and fumble correctly against AC', () => {
      const hit = calculateHitAgainstAc(16, 16);
      expect(hit.isHit).toBe(true);
      expect(hit.isCritical).toBe(false);

      const miss = calculateHitAgainstAc(15, 16);
      expect(miss.isHit).toBe(false);

      const crit = calculateHitAgainstAc(20, 35, true);
      expect(crit.isHit).toBe(true);
      expect(crit.isCritical).toBe(true);
      expect(crit.degree).toBe('critical_success');

      const fumble = calculateHitAgainstAc(1, 5, false, true);
      expect(fumble.isHit).toBe(false);
      expect(fumble.isFumble).toBe(true);
      expect(fumble.degree).toBe('critical_failure');
    });
  });

  describe('Damage Resolution with Resistances, Immunities, Vulnerabilities, Temp HP', () => {
    it('applies defenses correctly via engine.applyDamage', () => {
      const creature = createMockCreature({
        stats: { ac: 16, hp: 50, maxHp: 50, tempHp: 10 },
        resources: { hp: { current: 50, max: 50, temp: 10 } },
      });

      const { updatedCreature: immCreature, result: immRes } = srd521Engine.applyDamage(
        creature,
        20,
        'poison'
      );
      expect(immRes.effectiveDamage).toBe(0);
      expect(immCreature.resources.hp.current).toBe(50);
      expect(immCreature.resources.hp.temp).toBe(10);

      const { updatedCreature: resCreature, result: resRes } = srd521Engine.applyDamage(
        creature,
        15,
        'fire'
      );
      expect(resRes.effectiveDamage).toBe(7);
      expect(resRes.tempHpAbsorbed).toBe(7);
      expect(resRes.hpDamage).toBe(0);
      expect(resCreature.resources.hp.temp).toBe(3);
      expect(resCreature.resources.hp.current).toBe(50);

      const { updatedCreature: vulnCreature, result: vulnRes } = srd521Engine.applyDamage(
        creature,
        10,
        'cold'
      );
      expect(vulnRes.effectiveDamage).toBe(20);
      expect(vulnRes.tempHpAbsorbed).toBe(10);
      expect(vulnRes.hpDamage).toBe(10);
      expect(vulnCreature.resources.hp.temp).toBe(0);
      expect(vulnCreature.resources.hp.current).toBe(40);
    });
  });

  describe('Resting Mechanics', () => {
    it('applies long rest restoring HP, clearing temp HP and reducing exhaustion', () => {
      const tiredCreature = createMockCreature({
        stats: { ac: 16, hp: 15, maxHp: 40, tempHp: 5 },
        resources: {
          hp: { current: 15, max: 40, temp: 5 },
          actionSurge: { current: 0, max: 1, resetOn: 'short_rest' },
        },
        conditions: [{ id: 'exhaustion', name: 'Exhaustion', level: 2 }],
      });

      const [rested] = srd521Engine.applyRest!([tiredCreature], 'long');
      expect(rested.resources.hp.current).toBe(40);
      expect(rested.stats.hp).toBe(40);
      expect(rested.resources.hp.temp).toBe(0);
      expect(rested.stats.tempHp).toBe(0);
      expect(rested.resources.actionSurge.current).toBe(1);

      const exhCond = rested.conditions.find((c) => c.id === 'exhaustion');
      expect(exhCond?.level).toBe(1);
    });

    it('applies short rest recovering short-rest resources', () => {
      const depletedCreature = createMockCreature({
        resources: {
          hp: { current: 20, max: 40, temp: 0 },
          actionSurge: { current: 0, max: 1, resetOn: 'short_rest' },
        },
      });

      const [rested] = srd521Engine.applyRest!([depletedCreature], 'short');
      expect(rested.resources.actionSurge.current).toBe(1);
      expect(rested.resources.hp.current).toBe(20);
    });
  });
});
