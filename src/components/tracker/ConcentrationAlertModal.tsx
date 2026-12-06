import React, { useState, useEffect } from 'react';
import clsx from 'clsx';
import { Zap, ShieldCheck, ShieldAlert, Dices, Check, AlertOctagon } from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { audioService } from '../../services/audioService';
import { broadcastService } from '../../services/broadcastService';
import { rollDie } from '../../engine/rolls';
import { useTranslation } from '../../i18n';
import { Badge, Button, Card, Modal } from '../ui';

export const ConcentrationAlertModal: React.FC = () => {
  const { t } = useTranslation();

  const alert = useCombatStore((s) => s.concentrationAlert);
  const clearConcentrationAlert = useCombatStore((s) => s.clearConcentrationAlert);
  const removeConcentration = useCombatStore((s) => s.removeConcentration);
  const addDiceLog = useCombatStore((s) => s.addDiceLog);

  const [rollResult, setRollResult] = useState<{
    d20: number;
    modifier: number;
    total: number;
    success: boolean;
  } | null>(null);

  useEffect(() => {
    setRollResult(null);
  }, [alert?.combatantId, alert?.damage, alert?.dc]);

  const combatantId = alert?.combatantId ?? '';
  const combatantName = alert?.combatantName ?? '';
  const damage = alert?.damage ?? 0;
  const dc = alert?.dc ?? 10;
  const conMod = alert?.conMod ?? 0;
  const sign = conMod >= 0 ? `+ ${conMod}` : `- ${Math.abs(conMod)}`;
  const compactSign = conMod >= 0 ? `+${conMod}` : `${conMod}`;

  const handleRollSave = () => {
    if (!alert) return;
    audioService.playDiceRoll();
    const d20 = rollDie(20);
    const total = d20 + conMod;
    const success = total >= dc;

    setRollResult({
      d20,
      modifier: conMod,
      total,
      success,
    });

    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const resultText = success
      ? t('combat.concMaintained')
      : t('combat.concBroken');

    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName,
      actionName: t('combat.concSaveLogAction'),
      attackRoll: {
        d20,
        modifier: conMod,
        total,
        isNat20: d20 === 20,
        isNat1: d20 === 1,
      },
      note: t('combat.concSaveLogNote', {
        dc,
        d20,
        mod: compactSign,
        total,
        result: resultText,
      }),
    });

    broadcastService.send({
      type: 'BROADCAST_ROLL',
      payload: {
        id: crypto.randomUUID(),
        title: t('combat.concBroadcastTitle', { name: combatantName }),
        formula: t('combat.concBroadcastFormula', { mod: compactSign, dc }),
        resultDisplay: t('combat.concBroadcastResult', {
          total,
          dc,
          d20,
          result: resultText,
        }),
        total,
        isCritical: d20 === 20,
        isCriticalMiss: d20 === 1,
        timestamp: Date.now(),
      },
    });

    if (success) {
      audioService.playSfx('magic');
    }
  };

  const handleManualSuccess = () => {
    if (!alert) return;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName,
      actionName: t('combat.concManualMaintainAction'),
      note: t('combat.concManualMaintainNote', { name: combatantName }),
    });
    clearConcentrationAlert();
  };

  const handleManualFailure = () => {
    if (!alert) return;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName,
      actionName: t('combat.concManualLoseAction'),
      note: t('combat.concManualLoseNote', { name: combatantName }),
    });
    removeConcentration(combatantId);
    clearConcentrationAlert();
  };

  const handleDropConcentration = () => {
    if (!alert) return;
    removeConcentration(combatantId);
    clearConcentrationAlert();
  };

  return (
    <Modal
      isOpen={Boolean(alert)}
      onClose={clearConcentrationAlert}
      size="sm"
      icon={<Zap className="h-4 w-4 text-semantic-warning" />}
      title={t('combat.concModalTitle')}
      subtitle={t('combat.concModalSubtitle')}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="xs"
              onClick={handleManualSuccess}
              title={t('combat.concManualSuccessTitle')}
              className="hover:border-semantic-heal/50 hover:text-semantic-heal"
            >
              {t('combat.concManualSuccessBtn')}
            </Button>
            <Button
              variant="secondary"
              size="xs"
              onClick={handleManualFailure}
              title={t('combat.concManualFailTitle')}
              className="hover:border-semantic-damage/50 hover:text-semantic-damage"
            >
              {t('combat.concManualFailBtn')}
            </Button>
          </div>
          <Button variant="ghost" size="xs" onClick={clearConcentrationAlert}>
            {t('combat.concSkipBtn')}
          </Button>
        </div>
      }
    >
      {alert && (
        <div className="flex flex-col gap-3.5 text-xs">
          <Card variant="subtle" className="space-y-2 p-3.5">
            <div className="text-sm font-semibold text-primary">
              {t('combat.concTookDamage', { name: combatantName, damage })}
            </div>
            <div className="flex items-center justify-between rounded-md border border-hairline bg-canvas px-3 py-2">
              <span className="text-secondary">{t('combat.concSaveLabel')}</span>
              <Badge variant="warning" size="md" className="font-mono font-bold">
                {t('targetedAttack.dcPrefix')} {dc}
              </Badge>
            </div>
            <div className="flex items-center justify-between px-1 text-muted">
              <span>{t('combat.concModLabel')}</span>
              <span className="font-mono font-bold tabular-nums text-primary">{compactSign}</span>
            </div>
          </Card>

          {!rollResult ? (
            <Button
              variant="primary"
              size="md"
              icon={<Dices className="h-4 w-4" />}
              onClick={handleRollSave}
              className="w-full font-bold"
            >
              {t('combat.concRollBtn', { mod: sign })}
            </Button>
          ) : (
            <div className="flex flex-col gap-3">
              <Card
                variant="elevated"
                className={clsx(
                  'flex flex-col gap-2 p-3.5',
                  rollResult.success ? 'border-semantic-heal/60' : 'border-semantic-damage/60'
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {rollResult.success ? (
                      <ShieldCheck className="h-5 w-5 text-semantic-heal" />
                    ) : (
                      <ShieldAlert className="h-5 w-5 text-semantic-damage" />
                    )}
                    <span
                      className={clsx(
                        'text-sm font-bold',
                        rollResult.success ? 'text-semantic-heal' : 'text-semantic-damage'
                      )}
                    >
                      {rollResult.success
                        ? t('combat.concMaintained')
                        : t('combat.concBroken')}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-muted">
                    {t('targetedAttack.dcPrefix')} {dc}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-md bg-canvas px-3 py-2 text-xs">
                  <span className="text-muted">
                    {t('combat.concRollPrefix')} d20 (
                    <strong className="text-primary">{rollResult.d20}</strong>){' '}
                    {rollResult.modifier >= 0
                      ? `+ ${rollResult.modifier}`
                      : `- ${Math.abs(rollResult.modifier)}`}
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-primary">
                    = {rollResult.total}
                  </span>
                </div>
              </Card>

              {rollResult.success ? (
                <Button
                  variant="success"
                  size="md"
                  icon={<Check className="h-4 w-4" />}
                  onClick={clearConcentrationAlert}
                  className="w-full"
                >
                  {t('combat.concSuccessClose')}
                </Button>
              ) : (
                <Button
                  variant="danger"
                  size="md"
                  icon={<AlertOctagon className="h-4 w-4" />}
                  onClick={handleDropConcentration}
                  className="w-full"
                >
                  {t('combat.concDrop1Click')}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};
