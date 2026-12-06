import { Shield, Swords, Skull, Check } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { getLocalizedName, useTranslation } from '../../../i18n';
import { Card, Select, Switch, Button, Badge } from '../../ui';
import clsx from 'clsx';

export interface TargetSelectorProps {
  availableTargets: Combatant[];
  attacker: Combatant;
  selectedTargetId: string;
  onSelectTarget: (id: string) => void;
  target?: Combatant;
  isAoEMode: boolean;
  onToggleAoEMode: (isAoE: boolean) => void;
  selectedAoETargetIds: string[];
  onSelectAoETargetIds: (ids: string[]) => void;
  cover?: 'none' | 'half' | 'threeQuarters' | 'total';
  onCoverChange?: (cover: 'none' | 'half' | 'threeQuarters' | 'total') => void;
}

export function TargetSelector({
  availableTargets,
  attacker,
  selectedTargetId,
  onSelectTarget,
  target,
  isAoEMode,
  onToggleAoEMode,
  selectedAoETargetIds,
  onSelectAoETargetIds,
  cover = 'none',
  onCoverChange,
}: TargetSelectorProps) {
  const { t, language } = useTranslation();

  const targetOptions = availableTargets.map((item) => ({
    value: item.id,
    label: `${item.isPlayer ? t('targetedAttack.playerTag') : t('targetedAttack.monsterTag')} ${getLocalizedName(item, language)} — ${t('mobCombat.acShort')}: ${item.ac} | ${t('mobCombat.hpShort')}: ${item.hp}/${item.maxHp}`,
  }));

  const coverOptions = [
    { value: 'none', label: t('targetedAttack.coverNoneLabel') },
    { value: 'half', label: t('targetedAttack.coverHalfLabel') },
    { value: 'threeQuarters', label: t('targetedAttack.coverThreeQuartersLabel') },
    { value: 'total', label: t('targetedAttack.coverTotalLabel') },
  ];

  const toggleAoETarget = (id: string) => {
    if (selectedAoETargetIds.includes(id)) {
      onSelectAoETargetIds(selectedAoETargetIds.filter((existing) => existing !== id));
    } else {
      onSelectAoETargetIds([...selectedAoETargetIds, id]);
    }
  };

  return (
    <Card variant="subtle" className="p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-semibold text-primary flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-semantic-save" />
          <span>{t('targetedAttack.selectTargetStep')}</span>
        </span>
        <Switch
          size="sm"
          checked={isAoEMode}
          onChange={onToggleAoEMode}
          label={t('targetedAttack.multiTargetAoe')}
        />
      </div>

      {!isAoEMode ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
            <div className="flex-1 min-w-0">
              <Select
                value={selectedTargetId}
                onChange={(e) => onSelectTarget(e.target.value)}
                options={targetOptions}
              />
            </div>
            {target && (
              <Badge variant="accent" size="md" className="shrink-0 font-mono tabular-nums">
                <span>{t('targetedAttack.targetAcLabel')}</span>
                <strong className="font-bold text-primary ml-1">{target.ac}</strong>
              </Badge>
            )}
          </div>

          {onCoverChange && target && (
            <div className="flex items-center gap-2.5 pt-2 border-t border-hairline text-xs">
              <span className="text-[11px] text-muted shrink-0">
                {t('targetedAttack.coverLabel')}
              </span>
              <div className="w-64 max-w-full">
                <Select
                  value={cover}
                  onChange={(e) => onCoverChange(e.target.value as 'none' | 'half' | 'threeQuarters' | 'total')}
                  options={coverOptions}
                  className="h-7 min-h-[28px] text-xs"
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] text-muted flex-wrap">
            <span className="text-[10px] text-dim mr-0.5">{t('targetedAttack.quickSelectLabel')}</span>
            <Button
              variant="secondary"
              size="xs"
              icon={<Swords className="h-3 w-3" />}
              onClick={() =>
                onSelectAoETargetIds(
                  availableTargets
                    .filter((item) => (attacker.isPlayer ? !item.isPlayer : item.isPlayer))
                    .map((item) => item.id)
                )
              }
            >
              {t('targetedAttack.allEnemiesBtn')}
            </Button>
            <Button
              variant="secondary"
              size="xs"
              icon={<Shield className="h-3 w-3" />}
              onClick={() =>
                onSelectAoETargetIds(availableTargets.filter((item) => item.isPlayer).map((item) => item.id))
              }
            >
              {t('targetedAttack.allPlayersBtn')}
            </Button>
            <Button
              variant="secondary"
              size="xs"
              icon={<Skull className="h-3 w-3" />}
              onClick={() =>
                onSelectAoETargetIds(availableTargets.filter((item) => !item.isPlayer).map((item) => item.id))
              }
            >
              {t('targetedAttack.allMonstersBtn')}
            </Button>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => onSelectAoETargetIds(availableTargets.map((item) => item.id))}
            >
              {t('targetedAttack.allCountBtn', { count: availableTargets.length })}
            </Button>
            <Button
              variant="danger"
              size="xs"
              onClick={() => onSelectAoETargetIds([])}
            >
              {t('targetedAttack.resetBtn')}
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-surface rounded-md border border-hairline">
            {availableTargets.map((item) => {
              const isChecked = selectedAoETargetIds.includes(item.id);
              return (
                <Button
                  key={item.id}
                  variant="ghost"
                  size="xs"
                  onClick={() => toggleAoETarget(item.id)}
                  aria-pressed={isChecked}
                  className={clsx(
                    'w-full justify-between px-2 py-1.5 h-auto min-h-[30px] border rounded-sm',
                    isChecked
                      ? 'bg-active border-border-accent text-primary'
                      : 'border-transparent text-secondary hover:bg-hover'
                  )}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={clsx(
                        'w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0',
                        isChecked
                          ? 'bg-accent border-accent text-accent-text'
                          : 'bg-canvas border-border-strong'
                      )}
                    >
                      {isChecked && <Check className="w-2.5 h-2.5" />}
                    </span>
                    {item.isPlayer ? (
                      <Shield className="h-3 w-3 text-semantic-save shrink-0" />
                    ) : (
                      <Skull className="h-3 w-3 text-semantic-damage shrink-0" />
                    )}
                    <span className="truncate font-medium">{getLocalizedName(item, language)}</span>
                  </span>
                  <span className="text-[10px] font-mono tabular-nums text-muted shrink-0 ml-1">
                    {t('mobCombat.acShort')} {item.ac} | {item.hp}/{item.maxHp} {t('mobCombat.hpShort')}
                  </span>
                </Button>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
