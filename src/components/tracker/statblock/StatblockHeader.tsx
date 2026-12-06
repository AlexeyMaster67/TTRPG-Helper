import { Crosshair, Eye, Sparkles, X } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { CreatureSize } from '../../../types/dnd5e';
import { cleanRussianText, localizeMonsterName } from '../../../utils/textUtils';
import { parseActionDetails } from '../../../utils/attackParser';
import { useTranslation } from '../../../i18n';
import { Badge, Button } from '../../ui';
import { formatCreatureSubtitle, SIZE_OPTIONS } from './statblockUtils';

export interface StatblockHeaderProps {
  combatant: Combatant;
  currentTarget: Combatant | null;
  onClearTarget: () => void;
  onPerformAttack: (action: any) => void;
  onOpenTargetedAttack: (combatantId: string) => void;
  onShowcase: () => void;
  onUpdateSize: (size: CreatureSize) => void;
}

export function StatblockHeader({
  combatant,
  currentTarget,
  onClearTarget,
  onPerformAttack,
  onOpenTargetedAttack,
  onShowcase,
  onUpdateSize,
}: StatblockHeaderProps) {
  const { t, language } = useTranslation();
  const sb = combatant.statblock;

  const subtitleText = formatCreatureSubtitle(combatant, language);
  const currentSize = combatant.size || (sb?.size as CreatureSize) || 'Medium';
  const displayName =
    language === 'en'
      ? combatant.name && !/[а-яА-ЯёЁ]/.test(combatant.name)
        ? combatant.name
        : localizeMonsterName(combatant.nameRu || combatant.name, 'en') || combatant.name || ''
      : cleanRussianText(combatant.nameRu || combatant.name || '');

  const currentTargetName = currentTarget
    ? language === 'en'
      ? currentTarget.name || currentTarget.nameRu || ''
      : cleanRussianText(currentTarget.nameRu || currentTarget.name || '')
    : '';

  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2
            className="text-base font-bold uppercase tracking-wider leading-tight text-primary break-words [overflow-wrap:anywhere]"
            title={displayName}
          >
            {displayName}
          </h2>
          <div
            className="mt-0.5 text-xs italic leading-snug tracking-wide text-secondary break-words [overflow-wrap:anywhere]"
            title={subtitleText}
          >
            {subtitleText}
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1">
          {(combatant.cr || sb?.cr) && (
            <Badge variant="accent" size="sm" className="font-mono font-bold tabular-nums">
              {t('statblock.crPrefix', { cr: combatant.cr || sb?.cr || '' })}
            </Badge>
          )}
          {sb?.pb && (
            <span className="whitespace-nowrap font-mono text-xs tabular-nums text-muted">
              {t('statblock.pbPrefix', { pb: sb.pb })}
            </span>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
        <span className="shrink-0 font-sans text-xs font-bold uppercase tracking-wider text-muted">
          {t('statblock.gridUpper')}
        </span>
        <div className="grid max-w-[280px] flex-1 grid-cols-4 gap-1.5">
          {SIZE_OPTIONS.map((opt) => {
            const isSelected = currentSize === opt.id;
            return (
              <Button
                key={opt.id}
                variant={isSelected ? 'primary' : 'secondary'}
                size="xs"
                active={isSelected}
                onClick={() => onUpdateSize(opt.id as CreatureSize)}
                title={t('statblock.setSizeOnMapTooltip', {
                  name: language === 'en' ? opt.id : opt.nameRu,
                })}
                className="font-mono font-bold tabular-nums"
              >
                {opt.label}
              </Button>
            );
          })}
        </div>
      </div>

      {currentTarget && (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md border border-semantic-damage/45 bg-semantic-damage/10 px-3 py-1.5 text-xs">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden text-semantic-damage">
            <Crosshair className="h-4 w-4 shrink-0" />
            <span className="shrink-0">{t('statblock.targetPrefix')}</span>
            <strong className="min-w-0 truncate font-medium text-primary" title={currentTargetName}>
              {currentTargetName}
            </strong>
            <span className="shrink-0 whitespace-nowrap font-mono tabular-nums text-accent">
              ({t('statblock.acUpper')} {currentTarget.ac})
            </span>
          </div>
          <Button
            variant="icon"
            size="xs"
            onClick={onClearTarget}
            title={t('statblock.clearTargetTitle')}
            className="shrink-0 text-muted hover:text-semantic-damage"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      <div className="mt-2.5 flex items-center gap-2">
        {combatant.isPlayer ? (
          <div
            title={t('statblock.tabletopPlayerTooltip')}
            className="flex min-h-[34px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-semantic-heal/40 bg-semantic-heal/10 px-3 py-1 text-xs font-semibold text-semantic-heal"
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span className="truncate">{t('statblock.tabletopPlayerOffline')}</span>
          </div>
        ) : (
          <Button
            variant="danger"
            size="sm"
            icon={<Crosshair className="h-4 w-4 shrink-0" />}
            onClick={() => {
              const firstAttack =
                sb?.actions?.find((a: any) => {
                  const details = parseActionDetails(a);
                  return details.attackBonus !== null || details.damageFormula !== null;
                }) || sb?.actions?.[0];

              if (firstAttack) {
                onPerformAttack(firstAttack);
              } else {
                onOpenTargetedAttack(combatant.id);
              }
            }}
            title={
              currentTarget
                ? t('statblock.strikeTargetTooltip', { name: currentTargetName })
                : t('statblock.targetedAttackTitle')
            }
            className="min-w-0 flex-1 font-bold uppercase tracking-wider"
          >
            <span className="truncate">
              {currentTarget
                ? t('statblock.strikeTargetUpper', { name: currentTargetName.toUpperCase() })
                : t('statblock.targetedAttackUpper')}
            </span>
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          icon={<Eye className="h-4 w-4 shrink-0" />}
          onClick={onShowcase}
          title={t('statblock.showcasePortraitTooltip')}
          className="shrink-0 whitespace-nowrap"
        >
          {t('statblock.toPlayersShort')}
        </Button>
      </div>
    </>
  );
}
