import React, { useMemo } from 'react';
import clsx from 'clsx';
import { Crosshair, Dices, Shield, Sparkles, X, Zap } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { MasteryBadge } from '../../ui/MasteryBadge';
import { Badge, Button, Card, SectionHeader, Tabs, TabItem } from '../../ui';
import { cleanRussianText, cleanEnglishText, localizeActionName } from '../../../utils/textUtils';
import { parseActionDetails, parseMultiattackPlan } from '../../../utils/attackParser';
import { resolveTokenUrl } from '../../../services/tokenResolver';
import { renderTextWithSpellBadges } from './statblockUtils';
import { useTranslation, plural } from '../../../i18n';

export interface StatblockActionsProps {
  combatant: Combatant;
  currentTarget: Combatant | null;
  livingTargets: Combatant[];
  activeTargetingActionKey: string | null;
  attackAdvantageMode: 'normal' | 'advantage' | 'disadvantage';
  setAttackAdvantageMode: (mode: 'normal' | 'advantage' | 'disadvantage') => void;
  onPerformAttack: (action: any, actionKey?: string, e?: React.MouseEvent) => void;
  onExecuteActionRoll: (action: any, actionKey?: string, e?: React.MouseEvent) => void;
  onExecuteMultiattack: (e?: React.MouseEvent) => void;
  onSelectInlineTarget: (targetId: string, action: any, e?: React.MouseEvent) => void;
  onCloseInlineTargetPicker: () => void;
  onInspectSpell: (spellName: string) => void;
}

type AdvMode = 'normal' | 'advantage' | 'disadvantage';

export function StatblockActions({
  combatant,
  currentTarget,
  livingTargets,
  activeTargetingActionKey,
  attackAdvantageMode,
  setAttackAdvantageMode,
  onPerformAttack,
  onExecuteActionRoll,
  onExecuteMultiattack,
  onSelectInlineTarget,
  onCloseInlineTargetPicker,
  onInspectSpell,
}: StatblockActionsProps) {
  const { t, language } = useTranslation();
  const sb = combatant.statblock;
  const currentTargetId = currentTarget?.id;

  const multiattackAction = sb?.actions?.find((a: any) =>
    /мультиатака|multiattack/i.test(a.name)
  );

  const multiattackPlan = useMemo(() => {
    if (!multiattackAction || !sb?.actions) return [];
    return parseMultiattackPlan(multiattackAction, sb.actions);
  }, [multiattackAction, sb?.actions]);

  const attackSeriesCount = multiattackPlan.length;
  const hasMultiattack = Boolean(multiattackAction && attackSeriesCount > 0);

  const currentTargetName = currentTarget
    ? language === 'en'
      ? currentTarget.name || currentTarget.nameRu || ''
      : cleanRussianText(currentTarget.nameRu || currentTarget.name || '')
    : '';

  const advantageTabs: TabItem<AdvMode>[] = useMemo(
    () => [
      {
        id: 'disadvantage',
        label: t('statblock.disadvShort'),
        title: t('statblock.disadvTooltip'),
      },
      {
        id: 'normal',
        label: t('statblock.normalLabel'),
        title: t('statblock.normalTooltip'),
      },
      {
        id: 'advantage',
        label: t('statblock.advShort'),
        title: t('statblock.advTooltip'),
      },
    ],
    [t]
  );

  const renderInlineTargetPicker = (actionKey: string, action: any) => {
    if (activeTargetingActionKey !== actionKey) return null;

    const actionTitle =
      language === 'en'
        ? action?.name_en || localizeActionName(action?.name, 'en') || t('combatServices.sliceDefaultAction')
        : cleanRussianText(action?.name || t('combatServices.sliceDefaultAction'));

    return (
      <div className="mt-2.5 flex flex-col gap-2 rounded-md border border-border-accent bg-canvas p-2.5">
        <div className="flex items-center justify-between gap-1.5 border-b border-hairline pb-2">
          <div className="flex items-center gap-1.5 truncate text-xs font-bold text-accent">
            <Crosshair className="h-4 w-4 shrink-0 text-semantic-damage" />
            <span className="truncate">
              {t('statblock.targetForAction', { action: actionTitle })}
            </span>
          </div>

          <Button
            variant="icon"
            size="xs"
            onClick={onCloseInlineTargetPicker}
            title={t('statblock.closeTargetPicker')}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
          {livingTargets.length === 0 ? (
            <div className="py-3 text-center text-xs italic text-muted">
              {t('statblock.noLivingTargets')}
            </div>
          ) : (
            livingTargets.map((tgt) => {
              const tokenUrl = resolveTokenUrl(tgt.name, tgt.nameRu, tgt.tokenUrl);
              const initials = (tgt.nameRu || tgt.name).slice(0, 2).toUpperCase();
              const isLockedTarget = tgt.id === currentTargetId;
              const hpPct = Math.max(0, Math.min(100, Math.round((tgt.hp / (tgt.maxHp || 1)) * 100)));
              const targetDisplayName =
                language === 'en'
                  ? tgt.name || tgt.nameRu
                  : cleanRussianText(tgt.nameRu || tgt.name);

              return (
                <div
                  key={tgt.id}
                  onClick={(e) => onSelectInlineTarget(tgt.id, action, e)}
                  className={clsx(
                    'group/target flex min-h-[36px] cursor-pointer items-center justify-between gap-2 rounded-md border p-2 transition-colors select-none',
                    isLockedTarget
                      ? 'border-semantic-damage/60 bg-semantic-damage/15 hover:bg-semantic-damage/20'
                      : 'border-hairline bg-elevated hover:border-border-accent hover:bg-hover'
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-hairline bg-canvas">
                      {tokenUrl ? (
                        <img src={tokenUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <span className="font-mono text-[10px] font-bold tabular-nums text-secondary">
                          {initials}
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={clsx(
                            'truncate text-xs font-semibold',
                            tgt.isPlayer ? 'text-semantic-heal' : 'text-primary'
                          )}
                          title={targetDisplayName}
                        >
                          {targetDisplayName}
                        </span>
                        {isLockedTarget && (
                          <Badge variant="damage" size="sm" className="shrink-0 font-mono">
                            {t('statblock.targetBadge')}
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 truncate font-mono text-xs tabular-nums text-muted">
                        <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                          <Shield className="h-3 w-3 text-muted" />
                          {t('statblock.acUpper')} {tgt.ac}
                        </span>
                        <span className="shrink-0 text-dim">•</span>
                        <span
                          className={clsx(
                            'truncate whitespace-nowrap font-medium',
                            hpPct > 50
                              ? 'text-semantic-heal'
                              : hpPct > 20
                              ? 'text-semantic-warning'
                              : 'text-semantic-damage'
                          )}
                        >
                          {tgt.hp}/{tgt.maxHp} {t('statblock.hpUpper')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="danger"
                    size="xs"
                    icon={<Crosshair className="h-3.5 w-3.5 shrink-0" />}
                    onClick={(e) => onSelectInlineTarget(tgt.id, action, e)}
                    className="shrink-0 font-mono font-bold tabular-nums"
                  >
                    {t('statblock.strikeUpper')}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <Card variant="surface" className="space-y-3 p-3.5">
        <SectionHeader
          title={t('statblock.actionsUpper')}
          icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
          action={
            hasMultiattack && (
              <Button
                variant="outline"
                size="xs"
                icon={<Zap className="h-3.5 w-3.5 text-accent" />}
                onClick={onExecuteMultiattack}
                className="font-mono font-bold uppercase tracking-wider"
                title={
                  currentTarget
                    ? t('statblock.seriesTitleTooltip', {
                        count: attackSeriesCount,
                        name: currentTargetName,
                      })
                    : t('statblock.seriesSelectTooltip')
                }
              >
                {t('statblock.seriesUpper')} ({attackSeriesCount})
              </Button>
            )
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-hairline bg-elevated px-2.5 py-1.5">
          <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted">
            {t('statblock.attackRollColon')}
          </span>
          <Tabs
            variant="segmented"
            size="xs"
            items={advantageTabs}
            activeId={attackAdvantageMode}
            onChange={setAttackAdvantageMode}
          />
        </div>

        <div className="space-y-2.5">
          {sb?.actions && sb.actions.length > 0 ? (
            sb.actions.map((act: any, idx: number) => {
              const actionKey = `action-${idx}`;
              const isMultiattack = /мультиатака|multiattack/i.test(act.name);

              if (isMultiattack) {
                const isMultiPickerOpen =
                  activeTargetingActionKey === 'multiattack' ||
                  activeTargetingActionKey === actionKey;
                return (
                  <div
                    key={idx}
                    className={clsx(
                      'flex flex-col gap-2 rounded-md border bg-elevated p-3 transition-colors',
                      isMultiPickerOpen ? 'border-accent' : 'border-border-accent/60 hover:border-border-accent'
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold tracking-wide text-accent">
                          {language === 'en'
                            ? act.name_en || localizeActionName(act.name, 'en')
                            : cleanRussianText(act.name)}
                        </span>
                        <Badge variant="accent" size="sm" className="font-mono font-bold tabular-nums">
                          {plural(
                            attackSeriesCount,
                            {
                              one: t('statblock.attacksOne'),
                              few: t('statblock.attacksFew'),
                              many: t('statblock.attacksMany'),
                            },
                            language
                          )}
                        </Badge>
                      </div>

                      <Button
                        variant={isMultiPickerOpen ? 'primary' : 'outline'}
                        size="xs"
                        icon={<Zap className="h-3.5 w-3.5" />}
                        onClick={onExecuteMultiattack}
                        className="font-mono font-bold"
                        title={
                          currentTarget
                            ? t('statblock.seriesTitleTooltip', {
                                count: attackSeriesCount,
                                name: currentTargetName,
                              })
                            : t('statblock.seriesSelectTooltip')
                        }
                      >
                        {currentTarget
                          ? t('statblock.seriesOnTarget', {
                              name: currentTargetName.split(' ')[0],
                            })
                          : t('statblock.seriesCountBtn', { count: attackSeriesCount })}
                      </Button>
                    </div>

                    {multiattackPlan.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-muted">{t('statblock.includesLabel')}</span>
                        {multiattackPlan.map((planAct, pIdx) => (
                          <Badge key={pIdx} variant="neutral" size="sm">
                            {pIdx + 1}.{' '}
                            {language === 'en'
                              ? planAct.name_en || localizeActionName(planAct.name, 'en')
                              : cleanRussianText(planAct.name)}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {act.desc && (
                      <p className="text-xs leading-relaxed text-secondary break-words [overflow-wrap:anywhere]">
                        {renderTextWithSpellBadges(
                          language === 'en'
                            ? act.desc_en || cleanEnglishText(act.desc)
                            : cleanRussianText(act.desc),
                          onInspectSpell
                        )}
                      </p>
                    )}

                    {renderInlineTargetPicker('multiattack', {
                      ...act,
                      _isMultiattack: true,
                      name: t('statblock.multiattackSeriesName', { count: attackSeriesCount }),
                    })}
                  </div>
                );
              }

              const { attackBonus, damageFormula, weaponMastery } = parseActionDetails(act);
              const isPickerOpen = activeTargetingActionKey === actionKey;
              const actionDisplayName =
                language === 'en'
                  ? act.name_en || localizeActionName(act.name, 'en')
                  : cleanRussianText(act.name);

              return (
                <div
                  key={idx}
                  className={clsx(
                    'flex flex-col gap-2 rounded-md border bg-elevated p-3 transition-colors',
                    isPickerOpen ? 'border-accent' : 'border-hairline hover:border-border-accent'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      <span
                        onClick={(e) => onPerformAttack(act, actionKey, e)}
                        className="min-w-0 truncate text-xs font-bold tracking-wide text-primary transition-colors cursor-pointer hover:text-accent"
                        title={t('statblock.actionStrikeTooltip', { name: actionDisplayName })}
                      >
                        {actionDisplayName}
                      </span>
                      {weaponMastery && <MasteryBadge property={weaponMastery} />}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {attackBonus !== null && (
                        <Button
                          variant="primary"
                          size="xs"
                          icon={<Dices className="h-3.5 w-3.5 shrink-0" />}
                          onClick={(e) => onExecuteActionRoll(act, actionKey, e)}
                          title={t('statblock.rollToHitAndDamageTooltip')}
                          className="font-mono font-bold tabular-nums"
                        >
                          +{attackBonus}
                        </Button>
                      )}

                      <Button
                        variant={isPickerOpen ? 'primary' : 'danger'}
                        size="xs"
                        icon={<Crosshair className="h-3.5 w-3.5 shrink-0" />}
                        onClick={(e) => onPerformAttack(act, actionKey, e)}
                        title={
                          currentTarget
                            ? t('statblock.strikeTargetTooltip', { name: currentTargetName })
                            : t('statblock.selectTargetForAttack')
                        }
                        className="font-mono font-bold"
                      >
                        {currentTarget ? t('statblock.strikeUpper') : t('statblock.targetBadge')}
                      </Button>

                      {damageFormula && (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={(e) => onExecuteActionRoll(act, actionKey, e)}
                          title={t('statblock.damageClickToRoll', { formula: damageFormula })}
                          className="border-semantic-damage/40 bg-semantic-damage/10 font-mono font-semibold tabular-nums text-semantic-damage hover:border-semantic-damage"
                        >
                          {damageFormula}
                        </Button>
                      )}
                    </div>
                  </div>

                  {act.desc && (
                    <p className="text-xs leading-relaxed text-secondary break-words [overflow-wrap:anywhere]">
                      {renderTextWithSpellBadges(
                        language === 'en'
                          ? act.desc_en || cleanEnglishText(act.desc)
                          : cleanRussianText(act.desc),
                        onInspectSpell
                      )}
                    </p>
                  )}

                  {renderInlineTargetPicker(actionKey, act)}
                </div>
              );
            })
          ) : (
            <div className="py-1 text-xs italic text-muted">{t('statblock.noActionsDescribed')}</div>
          )}
        </div>
      </Card>

      {sb?.bonus_actions && sb.bonus_actions.length > 0 && (
        <Card variant="surface" className="space-y-2.5 p-3.5">
          <SectionHeader
            title={t('statblock.bonusActionsUpper')}
            icon={<Sparkles className="h-3.5 w-3.5 text-semantic-warning" />}
          />
          <div className="space-y-2.5">
            {sb.bonus_actions.map((act: any, i: number) => {
              const bonusKey = `bonus-${i}`;
              const isPickerOpen = activeTargetingActionKey === bonusKey;
              const bonusTitle =
                language === 'en'
                  ? act.name_en || localizeActionName(act.name, 'en')
                  : cleanRussianText(act.name);
              return (
                <div
                  key={i}
                  className={clsx(
                    'flex flex-col gap-2 rounded-md border bg-elevated p-3 text-xs text-secondary transition-colors',
                    isPickerOpen ? 'border-semantic-warning' : 'border-hairline hover:border-border-accent'
                  )}
                >
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 truncate font-bold tracking-wide text-primary" title={bonusTitle}>
                      {bonusTitle}
                    </span>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={(e) => onPerformAttack(act, bonusKey, e)}
                      className="shrink-0 font-mono font-bold uppercase"
                    >
                      {t('statblock.useBtn')}
                    </Button>
                  </div>
                  {act.desc && (
                    <p className="text-xs leading-relaxed text-secondary break-words [overflow-wrap:anywhere]">
                      {renderTextWithSpellBadges(
                        language === 'en'
                          ? act.desc_en || cleanEnglishText(act.desc)
                          : cleanRussianText(act.desc),
                        onInspectSpell
                      )}
                    </p>
                  )}
                  {renderInlineTargetPicker(bonusKey, act)}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {sb?.reactions && sb.reactions.length > 0 && (
        <Card variant="surface" className="space-y-2.5 p-3.5">
          <SectionHeader
            title={t('statblock.reactionsUpper')}
            icon={<Sparkles className="h-3.5 w-3.5 text-semantic-heal" />}
          />
          <div className="space-y-2.5">
            {sb.reactions.map((act: any, i: number) => {
              const reactionKey = `reaction-${i}`;
              const isPickerOpen = activeTargetingActionKey === reactionKey;
              const reactionTitle =
                language === 'en'
                  ? act.name_en || localizeActionName(act.name, 'en')
                  : cleanRussianText(act.name);
              return (
                <div
                  key={i}
                  className={clsx(
                    'flex flex-col gap-2 rounded-md border bg-elevated p-3 text-xs text-secondary transition-colors',
                    isPickerOpen ? 'border-semantic-heal' : 'border-hairline hover:border-semantic-heal/50'
                  )}
                >
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 truncate font-bold tracking-wide text-primary" title={reactionTitle}>
                      {reactionTitle}
                    </span>
                    <Button
                      variant="success"
                      size="xs"
                      onClick={(e) => onPerformAttack(act, reactionKey, e)}
                      className="shrink-0 font-mono font-bold uppercase"
                    >
                      {t('statblock.reactionBtn')}
                    </Button>
                  </div>
                  {act.desc && (
                    <p className="text-xs leading-relaxed text-secondary break-words [overflow-wrap:anywhere]">
                      {renderTextWithSpellBadges(
                        language === 'en'
                          ? act.desc_en || cleanEnglishText(act.desc)
                          : cleanRussianText(act.desc),
                        onInspectSpell
                      )}
                    </p>
                  )}
                  {renderInlineTargetPicker(reactionKey, act)}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {sb?.legendary_actions && sb.legendary_actions.length > 0 && (
        <Card variant="surface" className="space-y-2.5 p-3.5">
          <SectionHeader
            title={`${t('statblock.legendaryActionsUpper')} ${t('statblock.perRoundSuffix')}`}
            icon={<Sparkles className="h-3.5 w-3.5 text-semantic-magic" />}
          />
          <div className="space-y-2.5">
            {sb.legendary_actions.map((act: any, i: number) => {
              const legKey = `legendary-${i}`;
              const isPickerOpen = activeTargetingActionKey === legKey;
              const legTitle =
                language === 'en'
                  ? act.name_en || localizeActionName(act.name, 'en')
                  : cleanRussianText(act.name);
              return (
                <div
                  key={i}
                  className={clsx(
                    'flex flex-col gap-2 rounded-md border bg-elevated p-3 text-xs text-secondary transition-colors',
                    isPickerOpen ? 'border-semantic-magic' : 'border-hairline hover:border-semantic-magic/50'
                  )}
                >
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 truncate font-bold tracking-wide text-primary" title={legTitle}>
                      {legTitle}
                    </span>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={(e) => onPerformAttack(act, legKey, e)}
                      className="shrink-0 border-semantic-magic/50 font-mono font-bold uppercase text-semantic-magic"
                    >
                      {t('statblock.useBtn')}
                    </Button>
                  </div>
                  {act.desc && (
                    <p className="text-xs leading-relaxed text-secondary break-words [overflow-wrap:anywhere]">
                      {renderTextWithSpellBadges(
                        language === 'en'
                          ? act.desc_en || cleanEnglishText(act.desc)
                          : cleanRussianText(act.desc),
                        onInspectSpell
                      )}
                    </p>
                  )}
                  {renderInlineTargetPicker(legKey, act)}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </>
  );
}
