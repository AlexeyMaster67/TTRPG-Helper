import React, { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Sparkles, Swords, UserPlus } from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { useTranslation } from '../../i18n';
import { CombatantCard } from './CombatantCard';
import { CombatHeader } from './CombatHeader';
import { CombatQuickInputHud } from '../combat/CombatQuickInputHud';
import { Button, EmptyState, Input, Modal } from '../ui';

const CombatantRow = React.memo(function CombatantRow({ id }: { id: string }) {
  const combatant = useCombatStore((s) => s.combatants.find((c) => c.id === id));
  const isActiveTurn = useCombatStore((s) => s.combatants[s.currentTurnIndex]?.id === id);
  const isInspected = useCombatStore((s) => s.inspectedCombatantId === id);
  return combatant ? (
    <CombatantCard combatant={combatant} isActiveTurn={isActiveTurn} isInspected={isInspected} />
  ) : null;
});

export function CombatRoster() {
  const { t } = useTranslation();
  const combatantIds = useCombatStore(useShallow((s) => s.combatants.map((c) => c.id)));
  const populateDefaultEncounter = useCombatStore((s) => s.populateDefaultEncounter);
  const addCombatant = useCombatStore((s) => s.addCombatant);

  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [playerHp, setPlayerHp] = useState('30');
  const [playerAc, setPlayerAc] = useState('15');
  const [playerInit, setPlayerInit] = useState('15');

  const handleCreatePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;

    const hpNum = parseInt(playerHp, 10) || 20;
    const acNum = parseInt(playerAc, 10) || 10;
    const initNum = parseInt(playerInit, 10) || 10;

    addCombatant({
      name: playerName.trim(),
      nameRu: playerName.trim(),
      isPlayer: true,
      hp: hpNum,
      maxHp: hpNum,
      ac: acNum,
      initiative: initNum,
      initBonus: 2,
      speed: t('combat.defaultSpeed'),
      color: '#10B981',
    });

    setPlayerName('');
    setShowAddPlayerModal(false);
  };

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden select-none">
      <CombatHeader onAddPlayer={() => setShowAddPlayerModal(true)} />

      <div className="flex-1 overflow-y-auto scroll-smooth px-3 pb-24 pt-2">
        {combatantIds.length === 0 ? (
          <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-hairline bg-surface/40 p-6">
            <EmptyState
              icon={<Swords className="h-8 w-8 text-accent" />}
              title={t('combat.emptyRosterHeading')}
              description={t('combat.emptyRosterDesc')}
              action={
                <Button
                  variant="primary"
                  size="sm"
                  icon={<Sparkles className="h-4 w-4" />}
                  onClick={populateDefaultEncounter}
                >
                  {t('combat.loadSampleEncounter')}
                </Button>
              }
            />
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-hairline">
            {combatantIds.map((id) => (
              <CombatantRow key={id} id={id} />
            ))}
          </div>
        )}
      </div>

      <CombatQuickInputHud />

      <Modal
        isOpen={showAddPlayerModal}
        onClose={() => setShowAddPlayerModal(false)}
        size="sm"
        title={t('combat.addPlayerTitle')}
        icon={<UserPlus className="h-4 w-4 text-semantic-heal" />}
      >
        <form onSubmit={handleCreatePlayer} className="flex flex-col gap-3.5 text-xs">
          <div>
            <label className="mb-1.5 block font-medium leading-tight text-secondary">
              {t('combat.addPlayerName')}
            </label>
            <Input
              type="text"
              required
              autoFocus
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder={t('combat.addPlayerPlaceholder')}
            />
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div>
              <label
                className="mb-1.5 block truncate font-medium leading-tight text-secondary"
                title={t('combat.maxHpTooltip')}
              >
                {t('combat.addPlayerMaxHp')}
              </label>
              <Input
                type="number"
                numeric
                value={playerHp}
                onChange={(e) => setPlayerHp(e.target.value)}
                className="text-center"
              />
            </div>
            <div>
              <label
                className="mb-1.5 block truncate font-medium leading-tight text-secondary"
                title={t('combat.acTooltip')}
              >
                {t('combat.addPlayerAc')}
              </label>
              <Input
                type="number"
                numeric
                value={playerAc}
                onChange={(e) => setPlayerAc(e.target.value)}
                className="text-center"
              />
            </div>
            <div>
              <label
                className="mb-1.5 block truncate font-medium leading-tight text-secondary"
                title={t('combat.addPlayerInit')}
              >
                {t('combat.addPlayerInit')}
              </label>
              <Input
                type="number"
                numeric
                value={playerInit}
                onChange={(e) => setPlayerInit(e.target.value)}
                className="text-center"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-hairline pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setShowAddPlayerModal(false)}
            >
              {t('combat.addPlayerCancel')}
            </Button>
            <Button type="submit" variant="primary" size="sm">
              {t('combat.addPlayerSubmit')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
