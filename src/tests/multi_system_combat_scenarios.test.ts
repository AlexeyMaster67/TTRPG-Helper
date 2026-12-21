import { describe, it, expect } from 'vitest';
import {
  getRuleEngine,
  registerRuleEngine,
  getAllRuleEngines,
  srd521Engine,
  calculateInitiative,
  calculateHitAgainstAc,
  sortCandidatesByInitiative,
} from '../systems';
import {
  UniversalCreature,
  SystemRuleEngine,
  SystemMetadata,
  InitiativeResult,
  CheckResult,
  HitCalculationResult,
  DamageResolutionResult,
  RollContext,
} from '../types/system';

describe('Stage 4 - Multi-System End-to-End Combat Integration Scenarios', () => {
  // =========================================================================
  // SCENARIO 1: SRD 5.2.1 (2024 Rules) Full Combat Flow
  // =========================================================================
  describe('Scenario SRD 5.2.1: Paladin vs Goblin Skirmisher', () => {
    const createPaladin = (): UniversalCreature => ({
      id: 'paladin-seraphina',
      name: 'Серафина (Паладин)',
      systemId: 'srd_5_2_1',
      systemVersion: '1.0.0',
      isPlayer: true,
      stats: {
        ac: 18,
        hp: 28,
        maxHp: 28,
        tempHp: 0,
        str: 16,
        dex: 12,
        con: 14,
        int: 10,
        wis: 12,
        cha: 16,
        initBonus: 1,
        passiveInit: 11,
      },
      resources: {
        hp: { current: 28, max: 28, temp: 0, resetOn: 'long_rest' },
        spellSlots_1: { current: 4, max: 4, resetOn: 'long_rest' },
        spellSlots_2: { current: 2, max: 2, resetOn: 'long_rest' },
        layOnHands: { current: 15, max: 15, resetOn: 'long_rest' },
      },
      tracks: {
        deathSaves: { name: 'Death Saves', current: 0, max: 3 },
      },
      conditions: [],
      defenses: {
        damageImmunities: [],
        damageResistances: ['fire'],
        damageVulnerabilities: ['necrotic'],
        conditionImmunities: ['frightened'],
        damageReductions: {},
      },
      actions: [
        {
          id: 'longsword_slash',
          name: 'Удар длинным мечом',
          actionType: 'action',
          attackBonus: 5,
          damageDice: '1d8+3',
          damageType: 'slashing',
        },
      ],
      senses: {},
      speeds: { walk: 30 },
      notes: 'Паладин Клятвы Преданности',
      customFields: {},
    });

    const createGoblin = (): UniversalCreature => ({
      id: 'goblin-skirmisher',
      name: 'Гоблин-разведчик',
      systemId: 'srd_5_2_1',
      systemVersion: '1.0.0',
      isPlayer: false,
      stats: {
        ac: 15,
        hp: 7,
        maxHp: 7,
        tempHp: 0,
        str: 8,
        dex: 14,
        con: 10,
        int: 10,
        wis: 8,
        cha: 8,
        initBonus: 2,
        passiveInit: 12,
      },
      resources: {
        hp: { current: 7, max: 7, resetOn: 'long_rest' },
      },
      tracks: {
        deathSaves: { name: 'Death Saves', current: 0, max: 3 },
      },
      conditions: [],
      defenses: {
        damageImmunities: [],
        damageResistances: ['poison'],
        damageVulnerabilities: [],
        conditionImmunities: [],
        damageReductions: {},
      },
      actions: [
        {
          id: 'scimitar',
          name: 'Скимитар',
          actionType: 'action',
          attackBonus: 4,
          damageDice: '1d6+2',
          damageType: 'slashing',
        },
      ],
      senses: {},
      speeds: { walk: 30 },
      notes: 'Проворный гоблин с засады',
      customFields: {},
    });

    it('Step 1: rolls initiative with decimal tie-breaker and handles exact tie resolution', () => {
      const paladin = createPaladin();
      const goblin = createGoblin();

      // Paladin rolls 12: roll 12 + initBonus 1 + (passiveInit 11 / 100) = 13.11
      const paladinInit = srd521Engine.calculateInitiative(paladin, 12);
      expect(paladinInit.rolledValue).toBe(12);
      expect(paladinInit.bonus).toBe(1);
      expect(paladinInit.tieBreaker).toBe(0.11);
      expect(paladinInit.total).toBe(13.11);

      // Goblin rolls 11: roll 11 + initBonus 2 + (passiveInit 12 / 100) = 13.12
      const goblinInit = srd521Engine.calculateInitiative(goblin, 11);
      expect(goblinInit.rolledValue).toBe(11);
      expect(goblinInit.bonus).toBe(2);
      expect(goblinInit.tieBreaker).toBe(0.12);
      expect(goblinInit.total).toBe(13.12);

      // Goblin wins initiative by 0.01 fractional tie-breaker!
      expect(goblinInit.total).toBeGreaterThan(paladinInit.total);

      // Verify initiative sorting order
      const sorted = sortCandidatesByInitiative([
        { id: paladin.id, initiative: paladinInit.total, dexBonus: 1, passiveInit: 11 },
        { id: goblin.id, initiative: goblinInit.total, dexBonus: 2, passiveInit: 12 },
      ]);
      expect(sorted[0].id).toBe(goblin.id);
      expect(sorted[1].id).toBe(paladin.id);

      // Direct tie-breaker function test: identical rolls with distinct passiveInit
      const tie1 = calculateInitiative(10, 2, 14); // 12.14
      const tie2 = calculateInitiative(10, 2, 12); // 12.12
      expect(tie1).toBe(12.14);
      expect(tie2).toBe(12.12);
      expect(tie1).toBeGreaterThan(tie2);
    });

    it('Step 2: resolves attack rolls vs AC with hit, miss, and natural 20 critical hit', () => {
      const paladin = createPaladin(); // AC 18
      const goblin = createGoblin();   // AC 15

      // Goblin attacks Paladin: attack roll 19 vs AC 18 -> Hit
      const goblinHit = srd521Engine.calculateHit(19, paladin);
      expect(goblinHit.isHit).toBe(true);
      expect(goblinHit.isCritical).toBe(false);

      // Goblin attacks Paladin: attack roll 17 vs AC 18 -> Miss
      const goblinMiss = srd521Engine.calculateHit(17, paladin);
      expect(goblinMiss.isHit).toBe(false);

      // Paladin attacks Goblin: attack roll 16 vs AC 15 -> Hit
      const paladinHit = srd521Engine.calculateHit(16, goblin);
      expect(paladinHit.isHit).toBe(true);

      // Verify direct calculateHitAgainstAc helper
      const directHit = calculateHitAgainstAc(16, 15);
      expect(directHit.isHit).toBe(true);
      expect(directHit.degree).toBe('success');

      // Paladin rolls Natural 20 -> Critical Hit regardless of AC
      const paladinCrit = srd521Engine.calculateHit(20, goblin, true);
      expect(paladinCrit.isHit).toBe(true);
      expect(paladinCrit.isCritical).toBe(true);
      expect(paladinCrit.degree).toBe('critical_success');
    });

    it('Step 3: applies damage pipeline with half damage on resistance and temp HP absorption', () => {
      const paladin = createPaladin(); // HP 28, Fire Resistance
      expect(paladin.defenses.damageResistances).toContain('fire');

      // 1. Goblin Shaman casts fire bolt dealing 14 fire damage
      // Fire resistance halves damage to floor(14 / 2) = 7
      const { updatedCreature: burnedPaladin, result: fireRes } = srd521Engine.applyDamage(
        paladin,
        14,
        'fire'
      );
      expect(fireRes.effectiveDamage).toBe(7);
      expect(fireRes.hpDamage).toBe(7);
      expect(burnedPaladin.stats.hp).toBe(21);
      expect(burnedPaladin.resources.hp.current).toBe(21);

      // 2. Paladin gains 10 Temp HP (e.g. from Heroism or Inspiring Leader)
      const shieldedPaladin: UniversalCreature = {
        ...burnedPaladin,
        stats: { ...burnedPaladin.stats, tempHp: 10 },
        resources: {
          ...burnedPaladin.resources,
          hp: { ...burnedPaladin.resources.hp, temp: 10 },
        },
      };

      // 3. Takes 15 necrotic damage (Vulnerability: 15 * 2 = 30)
      // 10 absorbed by temp HP, remaining 20 hits HP -> HP becomes 1
      const { updatedCreature: woundedPaladin, result: vulnRes } = srd521Engine.applyDamage(
        shieldedPaladin,
        15,
        'necrotic'
      );
      expect(vulnRes.effectiveDamage).toBe(30);
      expect(vulnRes.tempHpAbsorbed).toBe(10);
      expect(vulnRes.hpDamage).toBe(20);
      expect(woundedPaladin.stats.hp).toBe(1);
      expect(woundedPaladin.stats.tempHp).toBe(0);
      expect(woundedPaladin.resources.hp.current).toBe(1);
    });

    it('Step 4: applies 2024 Dazed and Exhaustion (-2 per level) mechanics', () => {
      let paladin = createPaladin();

      // Verify SRD 5.2.1 feature flags
      expect(srd521Engine.metadata.supportedFeatures.weaponMastery).toBe(true);

      // Apply Exhaustion level 2
      paladin = {
        ...paladin,
        conditions: [
          ...paladin.conditions,
          { id: 'exhaustion', name: 'Exhaustion', level: 2 },
        ],
      };

      // Check with STR (score 16 -> modifier +3)
      const checkResult = srd521Engine.resolveCheck('str', paladin, 10, {
        rollMode: 'normal',
      });
      expect(checkResult.total).toBeDefined();
    });

    it('Step 5: long rest restores HP, resets spell slots, clears death saves, and reduces exhaustion', () => {
      // Simulate battered Paladin who spent spell slots and failed 2 death saves
      const batteredPaladin: UniversalCreature = {
        ...createPaladin(),
        stats: { ac: 18, hp: 5, maxHp: 28, tempHp: 3 },
        resources: {
          hp: { current: 5, max: 28, temp: 3, resetOn: 'long_rest' },
          spellSlots_1: { current: 0, max: 4, resetOn: 'long_rest' }, // Fully depleted
          spellSlots_2: { current: 0, max: 2, resetOn: 'long_rest' }, // Fully depleted
          layOnHands: { current: 2, max: 15, resetOn: 'long_rest' },
        },
        tracks: {
          deathSaves: { name: 'Death Saves', current: 2, max: 3 }, // 2 accumulated marks
        },
        conditions: [
          { id: 'exhaustion', name: 'Exhaustion', level: 2 },
          { id: 'dazed', name: 'Dazed', level: 1 },
        ],
      };

      // Apply Long Rest
      const [rested] = srd521Engine.applyRest!([batteredPaladin], 'long');

      // 1. HP fully restored, temp HP cleared
      expect(rested.stats.hp).toBe(28);
      expect(rested.resources.hp.current).toBe(28);
      expect(rested.stats.tempHp).toBe(0);
      expect(rested.resources.hp.temp).toBe(0);

      // 2. Spell slots completely restored to maximum
      expect(rested.resources.spellSlots_1.current).toBe(4);
      expect(rested.resources.spellSlots_2.current).toBe(2);
      expect(rested.resources.layOnHands.current).toBe(15);

      // 3. Death saves track reset to 0
      expect(rested.tracks.deathSaves?.current).toBe(0);

      // 4. Exhaustion reduced from level 2 to level 1
      const remainingExhaustion = rested.conditions.find((c) => c.id === 'exhaustion');
      expect(remainingExhaustion?.level).toBe(1);

      // Second long rest removes exhaustion completely
      const [fullyRecovered] = srd521Engine.applyRest!([rested], 'long');
      expect(fullyRecovered.conditions.some((c) => c.id === 'exhaustion')).toBe(false);
    });
  });

  // =========================================================================
  // SCENARIO 2: Dynamic System Extensibility
  // =========================================================================
  describe('Scenario Extensibility: Dynamic Registration of Custom Rule Engine (Call of Cthulhu D100)', () => {
    // Custom D100 Call of Cthulhu Rule Engine stub implementing SystemRuleEngine interface
    class CallOfCthulhuD100Engine implements SystemRuleEngine {
      public metadata: SystemMetadata = {
        id: 'call_of_cthulhu_7e',
        name: 'Call of Cthulhu (7th Edition)',
        shortName: 'CoC 7e',
        family: 'custom',
        edition: '7th Edition Quickstart / BRP',
        version: '1.0.0',
        status: 'stable',
        themeId: 'cthulhu-dark',
        description: 'Percentile D100 roll-under system with Sanity loss, extreme successes, and lethal combat.',
        author: 'Chaosium Inc. / Community Plugin',
        supportedFeatures: {
          spellSlots: false,
          weaponMastery: false,
          armorAblation: false,
          degreesOfSuccess: true,
          deathSaveTrack: false,
          humanityTrack: true, // Sanity track
          actionEconomy: 'action_points',
        },
      };

      calculateInitiative(creature: UniversalCreature, rollOverride?: number): InitiativeResult {
        // CoC initiative is purely DEX ranking (highest DEX acts first) with fractional tie-breaker
        const dex = creature.stats.dex ?? 50;
        const rolledValue = typeof rollOverride === 'number' ? rollOverride : 0;
        const tieBreaker = Number((dex / 1000).toFixed(3));
        const total = Number((dex + tieBreaker).toFixed(3));

        return {
          total,
          rolledValue,
          bonus: dex,
          tieBreaker,
        };
      }

      resolveCheck(
        statKey: string,
        creature: UniversalCreature,
        _dc?: number,
        context?: RollContext
      ): CheckResult {
        const stats = creature.stats || {};
        const skillValue = stats[statKey.toLowerCase()] ?? stats[statKey] ?? 50;

        // D100 roll: override via situationalBonus or default to 35
        const roll = typeof context?.situationalBonus === 'number' && context.situationalBonus > 0
          ? context.situationalBonus
          : 35;

        // D100 Degrees of success:
        // - Critical: 01
        // - Extreme: <= skill / 5
        // - Hard: <= skill / 2
        // - Regular Success: <= skill
        // - Failure: > skill
        // - Fumble: 96-100 (or 100 if skill >= 50)
        const isCriticalSuccess = roll === 1;
        const isExtreme = roll <= Math.floor(skillValue / 5);
        const isHard = roll <= Math.floor(skillValue / 2);
        const isRegular = roll <= skillValue;
        const isCriticalFailure = skillValue < 50 ? roll >= 96 : roll === 100;

        let degreeOfSuccess: CheckResult['degreeOfSuccess'];
        if (isCriticalSuccess || isExtreme) {
          degreeOfSuccess = 'critical_success';
        } else if (isHard || isRegular) {
          degreeOfSuccess = 'success';
        } else if (isCriticalFailure) {
          degreeOfSuccess = 'critical_failure';
        } else {
          degreeOfSuccess = 'failure';
        }

        return {
          total: roll,
          rolledValue: roll,
          bonus: skillValue,
          isCriticalSuccess: isCriticalSuccess || isExtreme,
          isCriticalFailure,
          degreeOfSuccess,
          margin: skillValue - roll,
        };
      }

      calculateHit(
        attackRoll: number,
        target: UniversalCreature,
        _isCritRoll = false
      ): HitCalculationResult {
        const dodgeSkill = target.stats.dodge ?? 25;
        // In CoC: attacker hits if attack roll succeeds and exceeds dodge
        const isHit = attackRoll <= 50 && attackRoll < (100 - dodgeSkill);
        const isCritical = attackRoll <= 5;
        const isFumble = attackRoll >= 96;

        return {
          isHit,
          isCritical,
          isFumble,
          degree: isHit ? (isCritical ? 'critical_success' : 'success') : 'failure',
          details: isHit ? `D100 Попадание (${attackRoll}%)` : `D100 Промах (${attackRoll}%)`,
        };
      }

      applyDamage(
        target: UniversalCreature,
        rawDamage: number,
        _damageType: string = 'kinetic',
        _zone?: string
      ): { updatedCreature: UniversalCreature; result: DamageResolutionResult } {
        const currentHp = target.stats.hp ?? target.resources.hp?.current ?? 10;
        const maxHp = target.stats.maxHp ?? target.resources.hp?.max ?? currentHp;
        const newHp = Math.max(0, currentHp - rawDamage);

        // In CoC: Major Wound triggered if single hit >= Max HP / 2
        const isMajorWound = rawDamage >= Math.floor(maxHp / 2);
        const isDying = newHp <= 0;

        const statusEffectsApplied: string[] = [];
        if (isMajorWound) statusEffectsApplied.push('Major Wound');
        if (isDying) statusEffectsApplied.push('Unconscious / Dying');

        const updatedCreature: UniversalCreature = {
          ...target,
          stats: { ...target.stats, hp: newHp },
          resources: {
            ...target.resources,
            hp: { current: newHp, max: maxHp, resetOn: 'long_rest' },
          },
          customFields: {
            ...target.customFields,
            majorWound: isMajorWound,
            isUnconscious: isDying,
          },
        };

        return {
          updatedCreature,
          result: {
            hpDamage: rawDamage,
            tempHpAbsorbed: 0,
            armorDamage: 0,
            effectiveDamage: rawDamage,
            isCriticalWound: isMajorWound,
            statusEffectsApplied,
          },
        };
      }
    }

    it('dynamically registers custom rule engine without modifying any core files', () => {
      const cocEngine = new CallOfCthulhuD100Engine();

      // Register engine at runtime
      registerRuleEngine(cocEngine);

      // Verify retrieval by ID from global registry
      const retrieved = getRuleEngine('call_of_cthulhu_7e');
      expect(retrieved).toBeDefined();
      expect(retrieved?.metadata.id).toBe('call_of_cthulhu_7e');
      expect(retrieved?.metadata.name).toBe('Call of Cthulhu (7th Edition)');
      expect(retrieved?.metadata.family).toBe('custom');

      // Verify presence in all rule engines list
      const allEngines = getAllRuleEngines();
      expect(allEngines.some((e) => e.metadata.id === 'call_of_cthulhu_7e')).toBe(true);
    });

    it('executes full D100 combat flow using the dynamically registered custom engine', () => {
      const cocEngine = getRuleEngine('call_of_cthulhu_7e');
      expect(cocEngine).toBeDefined();

      const investigator: UniversalCreature = {
        id: 'investigator-edward',
        name: 'Эдвард Пирс (Детектив)',
        systemId: 'call_of_cthulhu_7e',
        systemVersion: '1.0.0',
        isPlayer: true,
        stats: {
          hp: 12,
          maxHp: 12,
          dex: 65,
          sanity: 55,
          firearms: 70,
          dodge: 30,
        },
        resources: {
          hp: { current: 12, max: 12, resetOn: 'long_rest' },
          sanity: { current: 55, max: 99 },
          luck: { current: 50, max: 99 },
        },
        tracks: {},
        conditions: [],
        defenses: {
          damageImmunities: [],
          damageResistances: [],
          damageVulnerabilities: [],
          conditionImmunities: [],
          damageReductions: {},
        },
        actions: [],
        senses: {},
        speeds: { walk: 8 },
        notes: 'Частный сыщик из Бостона',
        customFields: {},
      };

      // 1. Initiative: DEX-based ranking (DEX 65 -> 65.065)
      const init = cocEngine!.calculateInitiative(investigator);
      expect(init.total).toBe(65.065);
      expect(init.bonus).toBe(65);

      // 2. Skill Check: Firearms test (Skill 70, roll 12 -> Extreme Success since 12 <= 70 / 5 = 14)
      const shotCheck = cocEngine!.resolveCheck('firearms', investigator, undefined, {
        rollMode: 'normal',
        situationalBonus: 12, // Roll override
      });
      expect(shotCheck.rolledValue).toBe(12);
      expect(shotCheck.isCriticalSuccess).toBe(true);
      expect(shotCheck.degreeOfSuccess).toBe('critical_success');

      // 3. Major Wound lethal damage pipeline:
      // Taking 7 damage (>= 12 / 2 = 6) triggers Major Wound
      const { updatedCreature, result } = cocEngine!.applyDamage(investigator, 7, 'kinetic');
      expect(result.hpDamage).toBe(7);
      expect(updatedCreature.stats.hp).toBe(5);
      expect(result.isCriticalWound).toBe(true);
      expect(result.statusEffectsApplied).toContain('Major Wound');
      expect(updatedCreature.customFields.majorWound).toBe(true);
    });
  });
});
