import { useMemo } from 'react';
import { Swords, Dices } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { RollMode } from '../../../types/dnd5e';
import { cleanRussianText, localizeDamageType } from '../../../utils/textUtils';
import { formatDamageFormula, parseActionDetails, parseMultiattackPlan } from '../../../utils/attackParser';
import { useTranslation } from '../../../i18n';
import { Card, Badge, Button, SectionHeader } from '../../ui';
import { AdvantageToggle } from './AdvantageToggle';

export interface MultiattackViewProps {
  attacker?: Combatant;
  advMode: RollMode;
  onAdvModeChange: (mode: RollMode) => void;
  onRollMultiattackSeries: () => void;
}

export function MultiattackView({
  attacker,
  advMode,
  onAdvModeChange,
  onRollMultiattackSeries,
}: MultiattackViewProps) {
  const { t, language } = useTranslation();

  const plannedAttacks = useMemo(() => {
    const actions = attacker?.statblock?.actions || [];
    if (actions.length === 0) return [];
    const multiattackAction = actions.find((a) => /мультиатака|multiattack/i.test(a.name));
    return parseMultiattackPlan(multiattackAction, actions);
  }, [attacker]);

  return (
    <Card variant="subtle" className="p-3.5 space-y-3">
      <SectionHeader
        icon={<Swords className="w-3.5 h-3.5 text-accent" />}
        title={t('targetedAttack.multiattackSeriesHeading')}
        className="mb-0 pb-2"
      />

      {plannedAttacks.length > 0 ? (
        <div className="space-y-1.5">
          {plannedAttacks.map((act, idx) => {
            const parsed = parseActionDetails(act);
            const name = language === 'en' ? act.name : cleanRussianText(act.name);
            const dmgFormula = formatDamageFormula(act.damage_dice, act.damage_bonus) || parsed.damageFormula || '1d8+3';
            const dmgType = localizeDamageType((parsed.damageType || 'slashing') as string, language);
            return (
              <div
                key={`${act.name}-${idx}`}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-surface border border-hairline text-xs"
              >
                <span className="font-medium text-primary truncate">
                  #{idx + 1} {name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0 font-mono">
                  <Badge variant="accent" size="sm">
                    {parsed.attackBonus !== null ? `+${parsed.attackBonus}` : '+5'}
                  </Badge>
                  <Badge variant="neutral" size="sm">
                    {dmgFormula} {dmgType}
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-muted bg-surface p-2.5 rounded-md border border-hairline">
          {t('targetedAttack.multiattackNoPlanDesc')}
        </p>
      )}

      <AdvantageToggle advMode={advMode} onAdvModeChange={onAdvModeChange} />

      <Button
        variant="primary"
        size="md"
        onClick={onRollMultiattackSeries}
        icon={<Dices className="w-4 h-4" />}
        className="w-full"
      >
        {t('targetedAttack.rollMultiattackBtn')}
      </Button>
    </Card>
  );
}
