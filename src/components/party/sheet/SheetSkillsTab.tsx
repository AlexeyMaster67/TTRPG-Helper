import React from 'react';
import { Dices } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { CharacterStats, DND_SKILLS_RU, PartyMember } from '../../../types/party';
import { Button, Card } from '../../ui';

export interface SheetSkillsTabProps {
  member: PartyMember;
  stats: CharacterStats;
  pb: number;
  getMod: (score: number) => number;
  formatMod: (mod: number) => string;
  onToggleSave: (statKey: string) => void;
  onRollSavingThrow: (label: string, mod: number) => void;
  onToggleSkill: (skillKey: string) => void;
  onRollSkillCheck: (nameRu: string, abilityKey: string, bonus: number, nameEn?: string) => void;
}

export const SheetSkillsTab: React.FC<SheetSkillsTabProps> = ({
  member,
  stats,
  pb,
  getMod,
  formatMod,
  onToggleSave,
  onRollSavingThrow,
  onToggleSkill,
  onRollSkillCheck,
}) => {
  const { t, language } = useTranslation();
  const isEn = language === 'en';

  const abilityItems: Array<{ key: keyof CharacterStats; label: string; score: number }> = [
    { key: 'str', label: t('sheet.strShort'), score: stats.str },
    { key: 'dex', label: t('sheet.dexShort'), score: stats.dex },
    { key: 'con', label: t('sheet.conShort'), score: stats.con },
    { key: 'int', label: t('sheet.intShort'), score: stats.int },
    { key: 'wis', label: t('sheet.wisShort'), score: stats.wis },
    { key: 'cha', label: t('sheet.chaShort'), score: stats.cha },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
          {t('sheet.abilitySavesTitle')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {abilityItems.map((s) => {
            const isProf = (member.savingThrowProficiencies || []).includes(s.key);
            const mod = getMod(s.score) + (isProf ? pb : 0);
            return (
              <Card
                key={s.key}
                variant={isProf ? 'elevated' : 'subtle'}
                className={`p-2.5 flex items-center justify-between gap-1 ${
                  isProf ? 'border-border-accent bg-accent-subtle' : 'border-hairline'
                }`}
              >
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onToggleSave(s.key)}
                  className="px-1 h-auto min-h-0 gap-1.5 justify-start"
                  title={t('sheet.toggleSaveTooltip')}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      isProf ? 'bg-accent border-accent' : 'border-border-strong'
                    }`}
                  >
                    {isProf && <span className="w-1.5 h-1.5 rounded-full bg-canvas" />}
                  </span>
                  <span className="text-xs font-semibold text-primary">{s.label}</span>
                </Button>

                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => onRollSavingThrow(s.label, mod)}
                  className="font-mono tabular-nums px-1.5 h-6 min-h-0 text-accent"
                  title={t('sheet.rollSaveTooltip', { label: s.label, mod: formatMod(mod) })}
                  icon={<Dices className="w-3 h-3 text-muted" />}
                >
                  {formatMod(mod)}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2 flex items-center justify-between flex-wrap gap-1">
          <span>{t('sheet.allSkillsTitle')}</span>
          <span className="text-[10px] text-dim font-normal">
            {t('sheet.skillsLegend')}
          </span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {DND_SKILLS_RU.map((sk) => {
            const profState = member.skillProficiencies?.[sk.key];
            const statScore = stats[sk.ability] || 10;
            const baseMod = getMod(statScore);
            const bonus =
              profState === 'expertise'
                ? baseMod + pb * 2
                : profState === 'proficient'
                ? baseMod + pb
                : baseMod;
            const skillDisplayName = isEn ? sk.key : sk.nameRu;

            return (
              <Card
                key={sk.key}
                variant={profState ? 'elevated' : 'subtle'}
                className={`p-2.5 flex items-center justify-between gap-2 ${
                  profState === 'expertise'
                    ? 'border-border-accent bg-accent-subtle'
                    : profState === 'proficient'
                    ? 'border-semantic-heal-border bg-semantic-heal-bg'
                    : 'border-hairline'
                }`}
              >
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() => onToggleSkill(sk.key)}
                  className="px-1 h-auto min-h-0 flex-1 min-w-0 justify-start text-left"
                  title={t('sheet.toggleSkillTooltip')}
                >
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      profState === 'expertise'
                        ? 'bg-accent border-accent text-canvas'
                        : profState === 'proficient'
                        ? 'bg-semantic-heal border-semantic-heal text-canvas'
                        : 'border-border-strong text-transparent'
                    }`}
                  >
                    {profState === 'expertise' ? 'E' : profState === 'proficient' ? 'P' : ''}
                  </div>

                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-primary block truncate">
                      {skillDisplayName}
                    </span>
                    <span className="text-[9px] uppercase font-mono text-dim">
                      {sk.ability}
                    </span>
                  </div>
                </Button>

                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => onRollSkillCheck(sk.nameRu, sk.ability, bonus, sk.key)}
                  className={`font-mono tabular-nums px-1.5 h-6 min-h-0 shrink-0 ${
                    profState === 'expertise'
                      ? 'text-accent'
                      : profState === 'proficient'
                      ? 'text-semantic-heal'
                      : 'text-primary'
                  }`}
                  title={t('sheet.rollSkillTooltip', {
                    name: skillDisplayName,
                    mod: formatMod(bonus),
                  })}
                  icon={<Dices className="w-3 h-3 text-muted" />}
                >
                  {formatMod(bonus)}
                </Button>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};
