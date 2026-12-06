import { Shield } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { localizeSkill } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';
import {
  localizeDefenses,
  localizeConditionImmunities,
  localizeSenses,
  localizeLanguages,
} from './statblockUtils';

export interface StatblockDefensesProps {
  combatant: Combatant;
}

export function StatblockDefenses({ combatant }: StatblockDefensesProps) {
  const { t, language } = useTranslation();
  const sb = combatant.statblock;

  return (
    <>
      {sb?.skills && Object.keys(sb.skills).length > 0 && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">{t('statblock.skillsLabel')} </strong>
            <span className="font-mono tabular-nums text-secondary break-words [overflow-wrap:anywhere]">
              {Object.entries(sb.skills)
                .map(
                  ([sk, val]) =>
                    `${localizeSkill(sk, language)} ${(val as number) >= 0 ? `+${val}` : val}`
                )
                .join(', ')}
            </span>
          </div>
        </div>
      )}

      {sb?.damage_vulnerabilities && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">
              {t('statblock.damageVulnerabilitiesLabel')}{' '}
            </strong>
            <span className="text-secondary break-words [overflow-wrap:anywhere]">
              {localizeDefenses(sb.damage_vulnerabilities, language)}
            </span>
          </div>
        </div>
      )}

      {sb?.damage_resistances && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">
              {t('statblock.damageResistancesLabel')}{' '}
            </strong>
            <span className="text-secondary break-words [overflow-wrap:anywhere]">
              {localizeDefenses(sb.damage_resistances, language)}
            </span>
          </div>
        </div>
      )}

      {sb?.damage_immunities && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">
              {t('statblock.damageImmunitiesLabel')}{' '}
            </strong>
            <span className="text-secondary break-words [overflow-wrap:anywhere]">
              {localizeDefenses(sb.damage_immunities, language)}
            </span>
          </div>
        </div>
      )}

      {sb?.condition_immunities && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">
              {t('statblock.conditionImmunitiesLabel')}{' '}
            </strong>
            <span className="text-secondary break-words [overflow-wrap:anywhere]">
              {localizeConditionImmunities(sb.condition_immunities, language)}
            </span>
          </div>
        </div>
      )}

      {sb?.senses && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">{t('statblock.sensesLabel')} </strong>
            <span className="text-secondary break-words [overflow-wrap:anywhere]">
              {localizeSenses(sb.senses, language)}
            </span>
          </div>
        </div>
      )}

      {sb?.languages && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">{t('statblock.languagesLabel')} </strong>
            <span className="text-secondary break-words [overflow-wrap:anywhere]">
              {localizeLanguages(sb.languages, language)}
            </span>
          </div>
        </div>
      )}

      {(combatant.cr || sb?.cr) && (
        <div className="flex min-w-0 items-start gap-1.5">
          <Shield className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 leading-snug break-words [overflow-wrap:anywhere]">
            <strong className="font-bold text-primary">{t('statblock.challengeLabel')} </strong>
            <span className="font-mono font-bold tabular-nums text-accent">
              {combatant.cr || sb?.cr}{' '}
              {(sb as any)?.xp
                ? `(${Number((sb as any).xp).toLocaleString()} ${t('statblock.challengeXp')})`
                : ''}
            </span>
            {sb?.pb && (
              <span className="ml-2 inline-block whitespace-nowrap font-mono text-xs tabular-nums text-muted">
                {t('statblock.pbInline', { pb: sb.pb })}
              </span>
            )}
          </div>
        </div>
      )}
    </>
  );
}
