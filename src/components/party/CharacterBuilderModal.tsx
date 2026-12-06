import { useState, useMemo } from 'react';
import { usePartyStore } from '../../store/partyStore';
import { useTokenForgeStore } from '../../store/tokenForgeStore';
import { useTranslation } from '../../i18n';
import { SPECIES_2024_DATA, Species2024, SpeciesLineage } from '../../data/species2024Data';
import { CLASSES_2024_DATA, Class2024 } from '../../data/classes2024Data';
import { BACKGROUNDS_2024_DATA, Background2024 } from '../../data/backgrounds2024Data';
import { ARMOR_2024_DATA, WEAPONS_2024_DATA } from '../../data/equipment2024Data';
import {
  CharacterStats,
  CharacterWeapon,
  EquipmentItem,
  PartyMember,
} from '../../types/party';
import {
  calculateAbilityModifier,
  formatModifier,
  calculateProficiencyBonus,
  calculatePointBuy,
  calculateArmorClass,
  calculateHitPoints,
  calculatePassivePerception,
  calculateSpellSlots,
  calculateSpellSaveDc,
  calculateSpellAttackBonus,
} from '../../utils/characterCalculations';
import { rollDie } from '../../engine/rolls';
import {
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Check,
  FileDown,
} from 'lucide-react';
import { downloadTtrpghFile } from '../../services/ttrpghFormat';
import { Button, Modal } from '../ui';
import { BuilderStep1Class } from './builder/BuilderStep1Class';
import { BuilderStep2Species } from './builder/BuilderStep2Species';
import { BuilderStep3Background } from './builder/BuilderStep3Background';
import {
  BuilderStep4Abilities,
  StatGenerationMethod,
} from './builder/BuilderStep4Abilities';
import { BuilderStep5Skills } from './builder/BuilderStep5Skills';
import { BuilderStep6Equipment } from './builder/BuilderStep6Equipment';
import { BuilderStep7Final } from './builder/BuilderStep7Final';

export function CharacterBuilderModal() {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';

  const { isCharacterBuilderOpen, closeCharacterBuilder, addMember, showToast } = usePartyStore();
  const { openForge, savedTokens } = useTokenForgeStore();

  const [step, setStep] = useState<number>(1);

  // Step 1: Basic Info
  const [name, setName] = useState<string>('');
  const [level, setLevel] = useState<number>(1);
  const [selectedClassId, setSelectedClassId] = useState<string>('fighter');
  const [selectedSubclassId, setSelectedSubclassId] = useState<string>('');

  // Step 2: Species
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>('human');
  const [selectedLineageId, setSelectedLineageId] = useState<string>('');
  const [hexbloodAncestralSpeciesId, setHexbloodAncestralSpeciesId] = useState<string>('');

  // Step 3: Background & Bonuses
  const [selectedBackgroundId, setSelectedBackgroundId] = useState<string>('soldier');
  const [bonusPlusTwo, setBonusPlusTwo] = useState<keyof CharacterStats>('str');
  const [bonusPlusOne, setBonusPlusOne] = useState<keyof CharacterStats>('con');

  // Step 4: Ability Scores
  const [statMethod, setStatMethod] = useState<StatGenerationMethod>('point_buy');
  const [baseStats, setBaseStats] = useState<CharacterStats>({
    str: 15,
    dex: 14,
    con: 13,
    int: 12,
    wis: 10,
    cha: 8,
  });

  // Step 5: Skills
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  // Step 6: Equipment
  const [selectedArmorId, setSelectedArmorId] = useState<string>('chain_mail');
  const [hasShield, setHasShield] = useState<boolean>(true);
  const [selectedWeaponIds, setSelectedWeaponIds] = useState<string[]>(['longsword']);

  // Step 7: Avatar
  const [avatarUrl, setAvatarUrl] = useState<string>('');

  const currentClass: Class2024 = useMemo(
    () => CLASSES_2024_DATA.find((c) => c.id === selectedClassId) || CLASSES_2024_DATA[0],
    [selectedClassId]
  );

  const currentSpecies: Species2024 = useMemo(
    () => SPECIES_2024_DATA.find((s) => s.id === selectedSpeciesId) || SPECIES_2024_DATA[0],
    [selectedSpeciesId]
  );

  const currentLineage: SpeciesLineage | undefined = useMemo(() => {
    return currentSpecies.lineages?.find((l) => l.id === selectedLineageId);
  }, [currentSpecies, selectedLineageId]);

  const currentBackground: Background2024 = useMemo(
    () =>
      BACKGROUNDS_2024_DATA.find((b) => b.id === selectedBackgroundId) ||
      BACKGROUNDS_2024_DATA[0],
    [selectedBackgroundId]
  );

  const finalStats: CharacterStats = useMemo(() => {
    const res: CharacterStats = { ...baseStats };
    res[bonusPlusTwo] = (res[bonusPlusTwo] || 10) + 2;
    res[bonusPlusOne] = (res[bonusPlusOne] || 10) + 1;
    return res;
  }, [baseStats, bonusPlusTwo, bonusPlusOne]);

  const pb = useMemo(() => calculateProficiencyBonus(level), [level]);
  const strMod = useMemo(() => calculateAbilityModifier(finalStats.str), [finalStats.str]);
  const dexMod = useMemo(() => calculateAbilityModifier(finalStats.dex), [finalStats.dex]);
  const conMod = useMemo(() => calculateAbilityModifier(finalStats.con), [finalStats.con]);
  const wisMod = useMemo(() => calculateAbilityModifier(finalStats.wis), [finalStats.wis]);

  const currentArmor = useMemo(
    () => ARMOR_2024_DATA.find((a) => a.id === selectedArmorId) || ARMOR_2024_DATA[0],
    [selectedArmorId]
  );

  const isWarforged = currentSpecies.id === 'warforged';
  const isDwarf = currentSpecies.id === 'dwarf';
  const isBeasthide = currentSpecies.id === 'shifter' && selectedLineageId === 'beasthide';

  const finalAc = useMemo(() => {
    return calculateArmorClass({
      armorType: currentArmor.category,
      baseArmorAc: currentArmor.baseAc,
      dexMod,
      hasShield,
      characterClass: currentClass.nameRu,
      conMod,
      wisMod,
      isWarforged,
      isBeasthideShifted: isBeasthide,
    });
  }, [currentArmor, dexMod, hasShield, currentClass, conMod, wisMod, isWarforged, isBeasthide]);

  const finalHp = useMemo(() => {
    return calculateHitPoints({
      hitDieValue: currentClass.hitDieValue,
      level,
      conMod,
      isDwarf,
      rollMethod: 'average',
    });
  }, [currentClass.hitDieValue, level, conMod, isDwarf]);

  const effectiveSpeed = useMemo(() => {
    let spd = currentSpecies.speed;
    if (currentLineage?.speedBonus) {
      spd += currentLineage.speedBonus;
    }
    if (selectedSpeciesId === 'hexblood' && hexbloodAncestralSpeciesId) {
      const ancestor = SPECIES_2024_DATA.find((s) => s.id === hexbloodAncestralSpeciesId);
      if (ancestor && ancestor.speed > spd) {
        spd = ancestor.speed;
      }
    }
    return `${spd} ${isRu ? 'фт.' : 'ft.'}`;
  }, [currentSpecies, currentLineage, selectedSpeciesId, hexbloodAncestralSpeciesId, isRu]);

  const effectiveDarkvision = useMemo(() => {
    let dv = currentSpecies.darkvision;
    if (currentLineage?.darkvision && currentLineage.darkvision > dv) {
      dv = currentLineage.darkvision;
    }
    return dv;
  }, [currentSpecies, currentLineage]);

  const isPerceptionProficient =
    selectedSkills.includes('Perception') ||
    currentSpecies.defaultSkills?.includes('Perception');
  const passivePerception = useMemo(() => {
    return calculatePassivePerception(
      wisMod,
      pb,
      isPerceptionProficient ? 'proficient' : undefined
    );
  }, [wisMod, pb, isPerceptionProficient]);

  const spellSlots = useMemo(() => {
    return calculateSpellSlots(currentClass.casterType, level);
  }, [currentClass.casterType, level]);

  const spellAbility = currentClass.spellcastingAbility || 'cha';
  const spellMod = calculateAbilityModifier(finalStats[spellAbility]);
  const spellAttackBonus = calculateSpellAttackBonus(pb, spellMod);
  const spellSaveDc = calculateSpellSaveDc(pb, spellMod);

  const pointBuyValidation = useMemo(() => {
    return calculatePointBuy(baseStats);
  }, [baseStats]);

  const handleStatChange = (key: keyof CharacterStats, delta: number) => {
    setBaseStats((prev) => {
      const current = prev[key];
      const next = Math.max(8, Math.min(15, current + delta));
      return { ...prev, [key]: next };
    });
  };

  const handleRoll4d6 = () => {
    const rollStat = () => {
      const rolls = [rollDie(6), rollDie(6), rollDie(6), rollDie(6)];
      rolls.sort((a, b) => a - b);
      return rolls[1] + rolls[2] + rolls[3];
    };
    setBaseStats({
      str: rollStat(),
      dex: rollStat(),
      con: rollStat(),
      int: rollStat(),
      wis: rollStat(),
      cha: rollStat(),
    });
  };

  const handleApplyStandardArray = () => {
    setBaseStats({
      str: 15,
      dex: 14,
      con: 13,
      int: 12,
      wis: 10,
      cha: 8,
    });
  };

  const handleToggleSkill = (skillKey: string) => {
    setSelectedSkills((prev) => {
      if (prev.includes(skillKey)) {
        return prev.filter((s) => s !== skillKey);
      }
      return [...prev, skillKey];
    });
  };

  const handleToggleWeapon = (weaponId: string) => {
    setSelectedWeaponIds((prev) => {
      if (prev.includes(weaponId)) {
        if (prev.length === 1) return prev;
        return prev.filter((id) => id !== weaponId);
      }
      return [...prev, weaponId];
    });
  };

  const canProceed = () => {
    if (step === 1) return name.trim().length > 0;
    if (step === 3) return bonusPlusTwo !== bonusPlusOne;
    if (step === 4 && statMethod === 'point_buy') return pointBuyValidation.isValid;
    return true;
  };

  const buildCurrentMember = (): Omit<PartyMember, 'id'> => {
    const skillProficiencies: Record<string, 'proficient'> = {};
    selectedSkills.forEach((sk) => {
      skillProficiencies[sk] = 'proficient';
    });
    currentSpecies.defaultSkills?.forEach((sk) => {
      skillProficiencies[sk] = 'proficient';
    });
    currentBackground.skills.forEach((sk) => {
      skillProficiencies[sk] = 'proficient';
    });

    const weaponsList: CharacterWeapon[] = selectedWeaponIds.map((wid, idx) => {
      const wData = WEAPONS_2024_DATA.find((w) => w.id === wid) || WEAPONS_2024_DATA[0];
      const isFinesse = wData.properties.some(
        (p) => p.includes('Фехтовальное') || p.includes('Finesse')
      );
      const isRanged = wData.properties.some(
        (p) => p.includes('Боеприпас') || p.includes('Ammunition')
      );
      const attackStatMod = isRanged || (isFinesse && dexMod > strMod) ? dexMod : strMod;
      const totalAttackBonus = attackStatMod + pb;
      const damageBonus = attackStatMod >= 0 ? `+${attackStatMod}` : `${attackStatMod}`;

      return {
        id: `w-${Date.now()}-${idx}`,
        name: isRu ? wData.nameRu : wData.nameEn,
        attackBonus: formatModifier(totalAttackBonus),
        damage: `${wData.damage}${damageBonus}`,
        damageType: wData.damageType,
        mastery: wData.mastery,
        notes: wData.properties.join(', '),
      };
    });

    const equipmentList: EquipmentItem[] = [
      {
        id: `eq-${Date.now()}-1`,
        name: isRu ? currentArmor.nameRu : currentArmor.nameEn,
        quantity: 1,
        notes: `${t('party.acAbbr')} ${currentArmor.baseAc}`,
      },
    ];

    if (hasShield) {
      equipmentList.push({
        id: `eq-${Date.now()}-2`,
        name: t('characterBuilder.notesShield'),
        quantity: 1,
        notes: t('characterBuilder.notesPlus2Ac'),
      });
    }

    const speciesDisplayName = isRu
      ? `${currentSpecies.nameRu}${currentLineage ? ` (${currentLineage.nameRu})` : ''}`
      : `${currentSpecies.nameEn}${
          currentLineage ? ` (${currentLineage.nameEn || currentLineage.nameRu})` : ''
        }`;

    const backgroundDisplayName = isRu
      ? `${currentBackground.nameRu} (${t('characterBuilder.notesFeat')}: ${currentBackground.featNameRu})`
      : `${currentBackground.nameEn} (${t('characterBuilder.notesFeat')}: ${
          currentBackground.featNameEn || currentBackground.featNameRu
        })`;

    const darkvisionText =
      effectiveDarkvision > 0
        ? t('characterBuilder.notesDarkvision', { dv: effectiveDarkvision })
        : t('characterBuilder.notesNoDarkvision');

    const notesParts: string[] = [
      `${t('characterBuilder.species')}: ${speciesDisplayName}`,
      `${t('characterBuilder.backgrounds')}: ${backgroundDisplayName}`,
      darkvisionText,
      `${t('characterBuilder.speedWord')}: ${effectiveSpeed}`,
    ];

    if (currentSpecies.resistances && currentSpecies.resistances.length > 0) {
      notesParts.push(
        `${t('characterBuilder.notesResistances')}: ${currentSpecies.resistances.join(', ')}`
      );
    }

    currentSpecies.traits.forEach((tr) => {
      const traitName = isRu ? tr.nameRu : tr.nameEn || tr.nameRu;
      notesParts.push(`${traitName}: ${tr.descriptionRu}`);
    });

    const chosenSubclassName = selectedSubclassId
      ? isRu
        ? currentClass.subclasses?.find((s) => s.id === selectedSubclassId)?.nameRu
        : currentClass.subclasses?.find((s) => s.id === selectedSubclassId)?.nameEn ||
          currentClass.subclasses?.find((s) => s.id === selectedSubclassId)?.nameRu
      : '';

    const classDisplayName = `${isRu ? currentClass.nameRu : currentClass.nameEn}${
      chosenSubclassName ? ` (${chosenSubclassName})` : ''
    }`;

    return {
      name: name.trim(),
      characterClass: classDisplayName,
      species: isRu ? currentSpecies.nameRu : currentSpecies.nameEn,
      level,
      ac: finalAc,
      maxHp: finalHp,
      currentHp: finalHp,
      tempHp: 0,
      initBonus: dexMod,
      passivePerception,
      speed: effectiveSpeed,
      color: '#3B82F6',
      avatarUrl: avatarUrl || undefined,
      inspiration: currentSpecies.id === 'human',
      proficiencyBonus: pb,
      hitDiceMax: level,
      hitDiceCurrent: level,
      hitDiceType: currentClass.hitDie,
      exhaustion: 0,
      stats: finalStats,
      savingThrowProficiencies: currentClass.savingThrows,
      skillProficiencies,
      spellcastingAbility: currentClass.casterType !== 'none' ? spellAbility : undefined,
      spellAttackBonus: currentClass.casterType !== 'none' ? spellAttackBonus : undefined,
      spellSaveDc: currentClass.casterType !== 'none' ? spellSaveDc : undefined,
      spellSlots: currentClass.casterType !== 'none' ? spellSlots : undefined,
      weapons: weaponsList,
      equipment: equipmentList,
      notes: notesParts.join('\n\n'),
    };
  };

  const handleCreateCharacter = () => {
    const newMember = buildCurrentMember();
    addMember(newMember);
    showToast(t('characterBuilder.toastCreated', { name: name.trim() }));
    closeCharacterBuilder();
  };

  const handleExportDirectTtrpgh = () => {
    const newMember = buildCurrentMember();
    const fullMember: PartyMember = {
      ...newMember,
      id: `temp-${Date.now()}`,
    };
    downloadTtrpghFile(fullMember, avatarUrl || undefined);
    showToast(t('characterBuilder.toastExported', { name: name.trim() }));
  };

  if (!isCharacterBuilderOpen) return null;

  const stepDescriptions: Record<number, string> = {
    1: t('characterBuilder.stepDesc1'),
    2: t('characterBuilder.stepDesc2'),
    3: t('characterBuilder.stepDesc3'),
    4: t('characterBuilder.stepDesc4'),
    5: t('characterBuilder.stepDesc5'),
    6: t('characterBuilder.stepDesc6'),
    7: t('characterBuilder.stepDesc7'),
  };

  const navSteps = [
    { s: 1, label: t('characterBuilder.navStep1') },
    { s: 2, label: t('characterBuilder.navStep2') },
    { s: 3, label: t('characterBuilder.navStep3') },
    { s: 4, label: t('characterBuilder.navStep4') },
    { s: 5, label: t('characterBuilder.navStep5') },
    { s: 6, label: t('characterBuilder.navStep6') },
    { s: 7, label: t('characterBuilder.navStep7') },
  ];

  return (
    <Modal
      isOpen={isCharacterBuilderOpen}
      onClose={closeCharacterBuilder}
      size="xl"
      icon={<Sparkles className="w-4 h-4 text-accent" />}
      title={t('characterBuilder.wizardTitle')}
      subtitle={`${t('characterBuilder.stepCounter', { step })}${stepDescriptions[step]}`}
      bodyClassName="p-0 flex flex-col overflow-hidden"
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            icon={<ChevronLeft className="w-4 h-4" />}
          >
            {t('characterBuilder.backBtn')}
          </Button>

          {step < 7 ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                if (canProceed()) setStep((s) => Math.min(7, s + 1));
              }}
              disabled={!canProceed()}
            >
              <span>{t('characterBuilder.nextBtn')}</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleExportDirectTtrpgh}
                title={t('characterBuilder.downloadTtrpghTooltip')}
                icon={<FileDown className="w-4 h-4 text-semantic-heal" />}
              >
                {t('characterBuilder.downloadTtrpghBtn')}
              </Button>

              <Button
                variant="success"
                size="sm"
                onClick={handleCreateCharacter}
                icon={<Check className="w-4 h-4" />}
              >
                {t('characterBuilder.createCharacterBtn')}
              </Button>
            </div>
          )}
        </div>
      }
      className="select-none"
    >
      {/* Minimalist Step Bar */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 bg-surface border-b border-hairline text-xs font-mono overflow-x-auto no-scrollbar gap-1.5 shrink-0">
        {navSteps.map((item) => {
          const isCurrent = step === item.s;
          const isCompleted = item.s < step;
          return (
            <Button
              key={item.s}
              variant={isCurrent ? 'secondary' : 'ghost'}
              size="xs"
              active={isCurrent}
              onClick={() => {
                if (item.s < step || canProceed()) {
                  setStep(item.s);
                }
              }}
              className={`whitespace-nowrap ${
                isCurrent
                  ? 'border-border-accent bg-accent-subtle text-accent font-semibold'
                  : isCompleted
                  ? 'text-semantic-heal'
                  : 'text-dim opacity-70'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                  isCompleted
                    ? 'bg-semantic-heal text-canvas font-bold'
                    : isCurrent
                    ? 'bg-accent text-canvas font-bold'
                    : 'bg-elevated text-muted'
                }`}
              >
                {isCompleted ? <Check className="w-2.5 h-2.5 stroke-[3]" /> : item.s}
              </span>
              <span>{item.label}</span>
            </Button>
          );
        })}
      </div>

      {/* Step Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6">
        {step === 1 && (
          <BuilderStep1Class
            name={name}
            level={level}
            selectedClassId={selectedClassId}
            selectedSubclassId={selectedSubclassId}
            currentClass={currentClass}
            onChangeName={setName}
            onChangeLevel={setLevel}
            onSelectClass={(id) => {
              setSelectedClassId(id);
              setSelectedSubclassId('');
            }}
            onSelectSubclass={setSelectedSubclassId}
          />
        )}

        {step === 2 && (
          <BuilderStep2Species
            selectedSpeciesId={selectedSpeciesId}
            selectedLineageId={selectedLineageId}
            hexbloodAncestralSpeciesId={hexbloodAncestralSpeciesId}
            currentSpecies={currentSpecies}
            onSelectSpecies={(spId, linId) => {
              setSelectedSpeciesId(spId);
              setSelectedLineageId(linId);
            }}
            onSelectLineage={setSelectedLineageId}
            onChangeHexbloodAncestor={setHexbloodAncestralSpeciesId}
          />
        )}

        {step === 3 && (
          <BuilderStep3Background
            selectedBackgroundId={selectedBackgroundId}
            bonusPlusTwo={bonusPlusTwo}
            bonusPlusOne={bonusPlusOne}
            onSelectBackground={setSelectedBackgroundId}
            onChangePlusTwo={setBonusPlusTwo}
            onChangePlusOne={setBonusPlusOne}
          />
        )}

        {step === 4 && (
          <BuilderStep4Abilities
            statMethod={statMethod}
            baseStats={baseStats}
            bonusPlusTwo={bonusPlusTwo}
            bonusPlusOne={bonusPlusOne}
            pointBuyValidation={pointBuyValidation}
            onChangeMethod={setStatMethod}
            onStatChange={handleStatChange}
            onSetStatValue={(k, val) => setBaseStats((prev) => ({ ...prev, [k]: val }))}
            onRoll4d6={handleRoll4d6}
            onApplyStandardArray={handleApplyStandardArray}
          />
        )}

        {step === 5 && (
          <BuilderStep5Skills
            currentClass={currentClass}
            currentSpecies={currentSpecies}
            currentBackground={currentBackground}
            finalStats={finalStats}
            pb={pb}
            selectedSkills={selectedSkills}
            onToggleSkill={handleToggleSkill}
          />
        )}

        {step === 6 && (
          <BuilderStep6Equipment
            currentClass={currentClass}
            currentArmor={currentArmor}
            selectedArmorId={selectedArmorId}
            hasShield={hasShield}
            selectedWeaponIds={selectedWeaponIds}
            finalAc={finalAc}
            finalHp={finalHp}
            effectiveSpeed={effectiveSpeed}
            effectiveDarkvision={effectiveDarkvision}
            dexMod={dexMod}
            passivePerception={passivePerception}
            isWarforged={isWarforged}
            isDwarf={isDwarf}
            onChangeArmor={setSelectedArmorId}
            onToggleShield={setHasShield}
            onToggleWeapon={handleToggleWeapon}
          />
        )}

        {step === 7 && (
          <BuilderStep7Final
            name={name}
            level={level}
            currentClass={currentClass}
            currentSpecies={currentSpecies}
            avatarUrl={avatarUrl}
            savedTokens={savedTokens}
            finalAc={finalAc}
            finalHp={finalHp}
            effectiveSpeed={effectiveSpeed}
            dexMod={dexMod}
            onChangeAvatarUrl={setAvatarUrl}
            onOpenTokenForge={() =>
              openForge({ name: name.trim() || t('characterBuilder.heroFallback') })
            }
          />
        )}
      </div>
    </Modal>
  );
}
