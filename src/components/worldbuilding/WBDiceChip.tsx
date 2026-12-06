import React, { useState } from 'react';
import clsx from 'clsx';
import { Dices } from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { Badge, Button } from '../ui';

interface WBDiceChipProps {
  formula: string;
  label?: string;
}

export const WBDiceChip: React.FC<WBDiceChipProps> = ({ formula, label }) => {
  const { t } = useTranslation();
  const [lastResult, setLastResult] = useState<number | null>(null);
  const [isRolling, setIsRolling] = useState(false);

  const handleRoll = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsRolling(true);

    try {
      const match = formula.match(/^(\d+)d(\d+)(?:([+-])(\d+))?/i);
      let total = 0;
      const rolls: number[] = [];
      let modifier = 0;

      if (match) {
        const count = parseInt(match[1], 10) || 1;
        const sides = parseInt(match[2], 10) || 20;
        const sign = match[3] || '+';
        const modVal = parseInt(match[4], 10) || 0;
        modifier = sign === '-' ? -modVal : modVal;

        for (let i = 0; i < count; i++) {
          const r = Math.floor(Math.random() * sides) + 1;
          rolls.push(r);
          total += r;
        }
        total += modifier;
      } else {
        total = Math.floor(Math.random() * 20) + 1;
      }

      setTimeout(() => {
        setLastResult(total);
        setIsRolling(false);

        const addDiceLog = useCombatStore.getState().addDiceLog;
        if (addDiceLog) {
          const detail =
            rolls.length > 0
              ? `[${rolls.join(', ')}] ${modifier !== 0 ? (modifier > 0 ? `+${modifier}` : modifier) : ''}`
              : '';
          addDiceLog({
            id: `wbmd-dice-${Date.now()}`,
            timestamp: new Date().toLocaleTimeString(),
            combatantName: 'WBmd',
            actionName: t('wb.diceRollAction', { formula }),
            attackRoll: {
              d20: rolls[0] || total,
              modifier,
              total,
              isNat20: total === 20,
              isNat1: total === 1,
            },
            note: detail,
          });
        }

        usePartyStore.getState().showToast(t('wb.diceRollToast', { formula, total }));
      }, 250);
    } catch {
      setIsRolling(false);
    }
  };

  return (
    <Button
      onClick={handleRoll}
      variant="secondary"
      size="xs"
      active={isRolling || lastResult !== null}
      title={t('wb.diceRollTitle', { formula })}
      className={clsx(
        '!h-6 !min-h-[24px] !px-2 my-0.5 mx-1 font-mono font-semibold text-accent',
        isRolling && 'opacity-75'
      )}
      icon={<Dices className={clsx('w-3.5 h-3.5 text-accent', isRolling && 'animate-spin')} />}
    >
      <span>{label || formula}</span>
      {lastResult !== null && (
        <Badge variant="accent" size="sm" value={lastResult} className="ml-0.5" />
      )}
    </Button>
  );
};
