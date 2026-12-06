import { Swords, Heart, Shield, X, ChevronRight } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { useTranslation } from '../../../i18n';
import { localizeStat } from '../../../utils/textUtils';
import { Button, Popover } from '../../ui';

export interface CombatantQuickActionsProps {
  combatant: Combatant;
  onAttack: () => void;
  onToggleHpPopover: () => void;
  onRollSave: (statName: string, nameRu: string, bonus: number) => void;
  onNextTurn: () => void;
}

export function CombatantQuickActions({
  combatant,
  onAttack,
  onToggleHpPopover,
  onRollSave,
  onNextTurn,
}: CombatantQuickActionsProps) {
  const { t, language } = useTranslation();

  const getSaveOptions = () => {
    const sb = combatant.statblock;
    const stats = [
      { stat: 'str', label: localizeStat('str', false, language), score: sb?.str ?? 10 },
      { stat: 'dex', label: localizeStat('dex', false, language), score: sb?.dex ?? 10 },
      { stat: 'con', label: localizeStat('con', false, language), score: sb?.con ?? 10 },
      { stat: 'intellect', label: localizeStat('intellect', false, language), score: sb?.intellect ?? 10 },
      { stat: 'wis', label: localizeStat('wis', false, language), score: sb?.wis ?? 10 },
      { stat: 'cha', label: localizeStat('cha', false, language), score: sb?.cha ?? 10 },
    ];

    return stats.map((st) => {
      const explicitSave =
        sb?.saves?.[st.stat.toUpperCase()] ??
        sb?.saves?.[st.stat] ??
        sb?.saves?.[st.label];
      const mod = Math.floor((st.score - 10) / 2);
      const bonus = explicitSave !== undefined ? Number(explicitSave) : mod;
      const isProficient = explicitSave !== undefined;
      return {
        ...st,
        nameRu: st.label,
        bonus,
        isProficient,
      };
    });
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mt-2 grid grid-cols-2 gap-2 border-t border-hairline pt-2 select-none sm:grid-cols-4"
    >
      <Button
        variant="secondary"
        size="sm"
        icon={<Swords className="h-3.5 w-3.5 text-accent" />}
        onClick={(e) => {
          e.stopPropagation();
          onAttack();
        }}
        title={t('combat.quickAttackTitle')}
        className="w-full"
      >
        {t('combat.quickAttack')}
      </Button>

      <Button
        variant="secondary"
        size="sm"
        icon={<Heart className="h-3.5 w-3.5 text-semantic-damage" />}
        onClick={(e) => {
          e.stopPropagation();
          onToggleHpPopover();
        }}
        title={t('combat.quickHpTitle')}
        className="w-full hover:border-semantic-damage/40 hover:text-semantic-damage"
      >
        {t('combat.quickDamageHp')}
      </Button>

      <Popover
        align="right"
        placement="top"
        className="w-full [&>div]:w-full"
        panelClassName="w-64 p-3"
        trigger={
          <Button
            variant="secondary"
            size="sm"
            icon={<Shield className="h-3.5 w-3.5 text-semantic-save" />}
            title={t('combat.quickSaveTitle')}
            className="w-full hover:border-semantic-save/40 hover:text-semantic-save"
          >
            {t('combat.quickSave')}
          </Button>
        }
      >
        {(close) => (
          <div onClick={(e) => e.stopPropagation()} className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-hairline pb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-semantic-save">
                {t('combat.savingThrowHeading')}
              </span>
              <Button variant="icon" size="xs" onClick={close}>
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {getSaveOptions().map((st) => {
                const modText = st.bonus >= 0 ? `+${st.bonus}` : `${st.bonus}`;
                return (
                  <Button
                    key={st.stat}
                    variant={st.isProficient ? 'info' : 'secondary'}
                    size="sm"
                    onClick={() => {
                      onRollSave(st.stat, st.nameRu, st.bonus);
                      close();
                    }}
                    title={t('combat.rollSaveTooltip', { ability: st.nameRu, mod: modText })}
                    className="h-auto flex-col gap-0.5 py-1.5 font-mono"
                  >
                    <span className="font-sans text-[10px] font-semibold text-muted">
                      {st.label}
                    </span>
                    <span className="font-bold tabular-nums text-primary">{modText}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </Popover>

      <Button
        variant="primary"
        size="sm"
        icon={<ChevronRight className="h-4 w-4" />}
        onClick={(e) => {
          e.stopPropagation();
          onNextTurn();
        }}
        title={t('combat.quickTurnTitle')}
        className="w-full font-bold"
      >
        {t('combat.quickTurn')}
      </Button>
    </div>
  );
}
