import React from 'react';
import { Dices, Swords } from 'lucide-react';
import { useTranslation } from '../../../i18n';
import { CharacterStats, CharacterWeapon, PartyMember } from '../../../types/party';
import { DAMAGE_TYPES_EN } from '../../../utils/textUtils';
import { Badge, Card, EmptyState, Textarea } from '../../ui';

export interface SheetMainTabProps {
  member: PartyMember;
  stats: CharacterStats;
  getMod: (score: number) => number;
  formatMod: (mod: number) => string;
  onRollAbilityCheck: (label: string, mod: number) => void;
  onRollWeaponAttack: (weapon: CharacterWeapon) => void;
  onUpdateNotes: (notes: string) => void;
}

export const SheetMainTab: React.FC<SheetMainTabProps> = ({
  member,
  stats,
  getMod,
  formatMod,
  onRollAbilityCheck,
  onRollWeaponAttack,
  onUpdateNotes,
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
          {t('sheet.coreAbilitiesTitle')}
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
          {abilityItems.map((s) => {
            const mod = getMod(s.score);
            return (
              <Card
                key={s.key}
                variant="interactive"
                role="button"
                tabIndex={0}
                onClick={() => onRollAbilityCheck(s.label, mod)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onRollAbilityCheck(s.label, mod);
                  }
                }}
                className="p-2.5 border-hairline hover:border-border-accent flex flex-col items-center justify-between cursor-pointer group"
                title={t('sheet.clickRollAbility', { label: s.label, mod: formatMod(mod) })}
              >
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold tracking-wider text-muted group-hover:text-accent">
                    {s.label}
                  </span>
                  <Dices className="w-3 h-3 text-dim group-hover:text-accent" />
                </div>
                <span className="font-mono tabular-nums text-xl font-bold text-primary my-1 group-hover:text-accent">
                  {formatMod(mod)}
                </span>
                <div className="bg-canvas px-2 py-0.5 rounded-full border border-hairline font-mono tabular-nums text-xs text-secondary">
                  {s.score}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card variant="subtle" className="p-3 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block mb-1">
            {t('sheet.passivePerception')}
          </span>
          <span className="text-lg font-mono tabular-nums font-bold text-semantic-magic">
            {member.passivePerception || 10 + getMod(stats.wis)}
          </span>
        </Card>

        <Card variant="subtle" className="p-3 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block mb-1">
            {t('sheet.passiveInvestigation')}
          </span>
          <span className="text-lg font-mono tabular-nums font-bold text-semantic-save">
            {10 + getMod(stats.int)}
          </span>
        </Card>

        <Card variant="subtle" className="p-3 border-hairline">
          <span className="text-[10px] uppercase font-semibold text-muted block mb-1">
            {t('sheet.passiveInsight')}
          </span>
          <span className="text-lg font-mono tabular-nums font-bold text-semantic-heal">
            {10 + getMod(stats.wis)}
          </span>
        </Card>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-2 flex items-center justify-between flex-wrap gap-1">
          <span>{t('sheet.preparedWeaponsTitle')}</span>
          <span className="text-[10px] text-dim font-normal">
            {t('sheet.editWeaponsHint')}
          </span>
        </h3>
        <div className="space-y-2">
          {(member.weapons || []).length > 0 ? (
            (member.weapons || []).map((w) => {
              const dmgTypeDisplay = isEn
                ? DAMAGE_TYPES_EN[w.damageType || ''] || w.damageType
                : w.damageType;
              return (
                <Card
                  key={w.id}
                  variant="interactive"
                  role="button"
                  tabIndex={0}
                  onClick={() => onRollWeaponAttack(w)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onRollWeaponAttack(w);
                    }
                  }}
                  className="p-2.5 border-hairline hover:border-border-accent flex items-center justify-between gap-2 cursor-pointer group"
                  title={t('sheet.clickAttackTooltip', {
                    name: w.name,
                    atk: w.attackBonus || '+0',
                    dmg: w.damage || '1d8',
                  })}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Swords className="w-4 h-4 text-accent shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs font-semibold text-primary group-hover:text-accent truncate">
                          {w.name}
                        </h4>
                        <Dices className="w-3 h-3 text-dim group-hover:text-accent shrink-0" />
                      </div>
                      <p className="text-[10px] text-muted truncate">
                        {dmgTypeDisplay}
                        {w.mastery ? ` • ${t('sheet.masteryWord')}: ${w.mastery}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums shrink-0">
                    {w.attackBonus && (
                      <Badge variant="damage" size="sm" className="font-mono tabular-nums">
                        {w.attackBonus}
                      </Badge>
                    )}
                    {w.damage && (
                      <Badge variant="accent" size="sm" className="font-mono tabular-nums">
                        {w.damage}
                      </Badge>
                    )}
                  </div>
                </Card>
              );
            })
          ) : (
            <EmptyState compact title={t('sheet.noWeaponsYet')} />
          )}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
          {t('sheet.featuresTraitsNotesTitle')}
        </h3>
        <Textarea
          rows={3}
          value={member.notes || ''}
          onChange={(e) => onUpdateNotes(e.target.value)}
          placeholder={t('sheet.notesSheetPlaceholder')}
        />
      </div>
    </div>
  );
};
