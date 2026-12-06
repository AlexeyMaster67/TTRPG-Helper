import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  ArrowDownUp,
  UserPlus,
  Users,
  Undo2,
  Redo2,
  Flame,
  Moon,
  ScrollText,
  Swords,
  MoreHorizontal,
  Minus,
  Plus,
} from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { usePartyStore } from '../../store/partyStore';
import { TurnTimer } from '../combat/TurnTimer';
import { useTranslation } from '../../i18n';
import { Badge, Button, Popover } from '../ui';

export const CR_TO_XP: Record<string, number> = {
  '0': 10, '1/8': 25, '0.125': 25, '1/4': 50, '0.25': 50,
  '1/2': 100, '0.5': 100, '1': 200, '2': 450, '3': 700,
  '4': 1100, '5': 1800, '6': 2300, '7': 2900, '8': 3900,
  '9': 5000, '10': 5900, '11': 7200, '12': 8400, '13': 10000,
  '14': 11500, '15': 13000, '16': 15000, '17': 18000,
  '18': 20000, '19': 22000, '20': 25000, '21': 33000,
  '22': 41000, '23': 50000, '24': 62000, '25': 75000,
  '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000,
};

interface CombatHeaderProps {
  onAddPlayer?: () => void;
}

export const CombatHeader: React.FC<CombatHeaderProps> = ({ onAddPlayer }) => {
  const { t } = useTranslation();
  const count = useCombatStore((s) => s.combatants.length);
  const alive = useCombatStore((s) => s.combatants.filter((c) => c.hp > 0).length);
  const totalXp = useCombatStore((s) =>
    s.combatants.reduce((total, c) => total + (c.isPlayer ? 0 : CR_TO_XP[String(c.cr || '0')] || 0), 0)
  );
  const roundCounter = useCombatStore((s) => s.roundCounter);
  const nextTurn = useCombatStore((s) => s.nextTurn);
  const prevTurn = useCombatStore((s) => s.prevTurn);
  const setRound = useCombatStore((s) => s.setRound);
  const resetCombat = useCombatStore((s) => s.resetCombat);
  const sortByInitiative = useCombatStore((s) => s.sortByInitiative);
  const setMobModalOpen = useCombatStore((s) => s.setMobModalOpen);
  const setCombatLogOpen = useCombatStore((s) => s.setCombatLogOpen);
  const logCount = useCombatStore((s) => s.combatLog.length);
  const canUndo = useCombatStore((s) => s.undoStack.length > 0);
  const canRedo = useCombatStore((s) => s.redoStack.length > 0);
  const undoLastAction = useCombatStore((s) => s.undoLastAction);
  const redoLastAction = useCombatStore((s) => s.redoLastAction);

  return (
    <header className="relative z-20 flex flex-col gap-2 border-b border-hairline bg-surface/60 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-secondary">
            {t('combat.round')}{' '}
            <strong className="ml-1 font-mono tabular-nums text-accent">{roundCounter}</strong>
          </span>
          <span
            className="text-muted"
            title={t('combat.activeTooltip', { alive, count })}
          >
            {t('combat.activeShort')}{' '}
            <span className="font-mono tabular-nums text-primary">
              {alive}/{count}
            </span>
          </span>
          <span className="text-muted">
            {t('combat.xpLabel')}{' '}
            <span className="font-mono tabular-nums text-primary">{totalXp.toLocaleString()}</span>
          </span>
        </div>
        <TurnTimer />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="primary"
          size="sm"
          onClick={nextTurn}
          disabled={!count}
          title={t('combat.nextTurnTooltip')}
          className="gap-2 font-bold uppercase tracking-wider"
        >
          <span>{t('combat.nextTurnShort')}</span>
          <kbd className="rounded bg-black/25 px-1 py-0.5 font-mono text-[10px] font-semibold leading-none">
            {t('combat.spaceKey')}
          </kbd>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>

        <Popover
          align="left"
          panelClassName="w-56 p-1.5"
          trigger={
            <Button variant="ghost" size="sm" icon={<UserPlus className="h-3.5 w-3.5" />}>
              <span>{t('combat.addMenuLabel')}</span>
              <ChevronDown className="h-3 w-3 text-muted" />
            </Button>
          }
        >
          {(close) => (
            <div className="flex flex-col gap-0.5">
              {onAddPlayer && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<UserPlus className="h-4 w-4" />}
                  className="w-full justify-start"
                  onClick={() => {
                    onAddPlayer();
                    close();
                  }}
                >
                  {t('combat.addPlayerMenuItem')}
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                icon={<Users className="h-4 w-4" />}
                className="w-full justify-start"
                onClick={() => {
                  usePartyStore.getState().deployPartyToCombat(true);
                  close();
                }}
              >
                {t('combat.deployPartyMenuItem')}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={<Swords className="h-4 w-4" />}
                className="w-full justify-start"
                onClick={() => {
                  setMobModalOpen(true);
                  close();
                }}
              >
                {t('combat.mobCombatMenuItem')}
              </Button>
            </div>
          )}
        </Popover>

        <Button
          variant="ghost"
          size="sm"
          icon={<ScrollText className="h-3.5 w-3.5" />}
          onClick={() => setCombatLogOpen(true)}
          title={t('combat.logTooltip')}
        >
          <span>{t('combat.logShort')}</span>
          {logCount > 0 && (
            <Badge variant="neutral" size="sm" className="font-mono tabular-nums">
              {logCount}
            </Badge>
          )}
        </Button>

        <div className="ml-auto">
          <Popover
            align="right"
            panelClassName="w-64 p-1.5"
            trigger={
              <Button
                variant="icon"
                size="sm"
                aria-label={t('combat.manageCombatAria')}
                title={t('combat.manageCombatAria')}
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            }
          >
            {(close) => (
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between px-2.5 py-1.5 text-xs text-muted">
                  <span>{t('combat.round')}</span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="icon"
                      size="xs"
                      aria-label={t('combat.decreaseRoundAria')}
                      onClick={() => setRound(Math.max(1, roundCounter - 1))}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </Button>
                    <span className="min-w-[1.5rem] text-center font-mono tabular-nums text-primary">
                      {roundCounter}
                    </span>
                    <Button
                      variant="icon"
                      size="xs"
                      aria-label={t('combat.increaseRoundAria')}
                      onClick={() => setRound(roundCounter + 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<ChevronLeft className="h-4 w-4" />}
                  disabled={!count}
                  className="w-full justify-start"
                  onClick={() => {
                    prevTurn();
                    close();
                  }}
                >
                  {t('combat.prevTurn')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<ArrowDownUp className="h-4 w-4" />}
                  disabled={!count}
                  title={t('combat.sort')}
                  className="w-full justify-start"
                  onClick={() => {
                    sortByInitiative();
                    close();
                  }}
                >
                  {t('combat.sortShort')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Undo2 className="h-4 w-4" />}
                  disabled={!canUndo}
                  className="w-full justify-start"
                  onClick={() => {
                    undoLastAction();
                    close();
                  }}
                >
                  {t('combat.undo')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Redo2 className="h-4 w-4" />}
                  disabled={!canRedo}
                  className="w-full justify-start"
                  onClick={() => {
                    redoLastAction();
                    close();
                  }}
                >
                  {t('combat.redo')}
                </Button>
                <div className="my-1 border-t border-hairline" />
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Flame className="h-4 w-4" />}
                  className="w-full justify-start"
                  onClick={() => {
                    usePartyStore.getState().openShortRestModal();
                    close();
                  }}
                >
                  {t('combat.shortRestOption')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Moon className="h-4 w-4" />}
                  className="w-full justify-start"
                  onClick={() => {
                    usePartyStore.getState().longRest();
                    close();
                  }}
                >
                  {t('combat.longRestOption')}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  icon={<RotateCcw className="h-4 w-4" />}
                  disabled={!count}
                  title={t('combat.clear')}
                  className="w-full justify-start bg-transparent border-transparent"
                  onClick={() => {
                    resetCombat();
                    close();
                  }}
                >
                  {t('combat.resetCombatOption')}
                </Button>
              </div>
            )}
          </Popover>
        </div>
      </div>
    </header>
  );
};
