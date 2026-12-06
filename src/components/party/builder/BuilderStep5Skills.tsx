import React from 'react';
import { Check } from 'lucide-react';
import { Background2024 } from '../../../data/backgrounds2024Data';
import { Class2024 } from '../../../data/classes2024Data';
import { Species2024 } from '../../../data/species2024Data';
import { useTranslation } from '../../../i18n';
import { CharacterStats, DND_SKILLS_RU } from '../../../types/party';
import { calculateAbilityModifier, formatModifier } from '../../../utils/characterCalculations';
import { Card } from '../../ui';

export interface BuilderStep5SkillsProps {
  currentClass: Class2024;
  currentSpecies: Species2024;
  currentBackground: Background2024;
  finalStats: CharacterStats;
  pb: number;
  selectedSkills: string[];
  onToggleSkill: (skillKey: string) => void;
}

export const BuilderStep5Skills: React.FC<BuilderStep5SkillsProps> = ({
  currentClass,
  currentSpecies,
  currentBackground,
  finalStats,
  pb,
  selectedSkills,
  onToggleSkill,
}) => {
  const { t, language } = useTranslation();
  const isRu = language === 'ru';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <span className="text-xs font-semibold text-primary block">
            {t('characterBuilder.classSpeciesSkillsTitle')}
          </span>
          <p className="text-[11px] text-muted tabular-nums">
            {t('characterBuilder.availableSkillsSummary', {
              avail: currentClass.skillCount,
              selected: selectedSkills.length,
            })}
          </p>
        </div>
        <div className="text-[11px] font-mono tabular-nums text-accent">
          {t('characterBuilder.pbLine', { pb })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {DND_SKILLS_RU.map((sk) => {
          const isClassAvailable = currentClass.availableSkills.includes(sk.key);
          const isFromSpecies = currentSpecies.defaultSkills?.includes(sk.key);
          const isFromBackground = currentBackground.skills.includes(sk.key);
          const isSelected =
            selectedSkills.includes(sk.key) || Boolean(isFromSpecies) || isFromBackground;
          const isLocked = Boolean(isFromSpecies) || isFromBackground;

          const statMod = calculateAbilityModifier(finalStats[sk.ability]);
          const bonus = isSelected ? statMod + pb : statMod;
          const skillName = isRu ? sk.nameRu : sk.key;
          const sourceTag = isFromSpecies
            ? t('characterBuilder.tagSpecies')
            : isFromBackground
            ? t('characterBuilder.tagBackground')
            : isClassAvailable
            ? t('characterBuilder.tagClass')
            : '';

          return (
            <Card
              key={sk.key}
              variant={isLocked || isSelected ? 'elevated' : 'interactive'}
              role={isLocked ? undefined : 'button'}
              tabIndex={isLocked ? undefined : 0}
              onClick={() => {
                if (!isLocked) onToggleSkill(sk.key);
              }}
              onKeyDown={(e) => {
                if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onToggleSkill(sk.key);
                }
              }}
              className={`p-2.5 flex items-center justify-between transition-colors ${
                isLocked
                  ? 'border-semantic-heal-border bg-semantic-heal-bg text-semantic-heal cursor-default'
                  : isSelected
                  ? 'border-border-accent bg-accent-subtle text-accent cursor-pointer'
                  : isClassAvailable
                  ? 'border-hairline cursor-pointer'
                  : 'border-hairline opacity-55 cursor-pointer'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    isSelected
                      ? 'bg-accent border-accent text-canvas'
                      : 'border-border-strong'
                  }`}
                >
                  {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </div>
                <div className="truncate">
                  <span className="text-xs font-semibold text-primary block truncate">
                    {skillName}
                  </span>
                  <span className="text-[9px] font-mono text-muted uppercase">
                    {sk.ability} {sourceTag}
                  </span>
                </div>
              </div>

              <span className="font-mono tabular-nums text-xs font-bold text-primary shrink-0">
                {formatModifier(bonus)}
              </span>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
