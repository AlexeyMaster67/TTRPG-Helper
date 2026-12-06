import clsx from 'clsx';
import { Eye, X, Sparkles, Crosshair, FileText } from 'lucide-react';
import { Combatant } from '../../../types/combat';
import { cleanRussianText, localizeMonsterName } from '../../../utils/textUtils';
import { resolveTokenUrl } from '../../../services/tokenResolver';
import { usePartyStore } from '../../../store/partyStore';
import { useTokenForgeStore } from '../../../store/tokenForgeStore';
import { useTranslation } from '../../../i18n';
import { Badge, Button, Input } from '../../ui';

export const CLONE_BADGE_STYLE =
  'bg-elevated text-primary border border-border-strong font-mono font-bold';

export interface CombatantHeaderProps {
  combatant: Combatant;
  isActiveTurn: boolean;
  isTarget: boolean;
  isEditingInit: boolean;
  tempInit: string;
  setTempInit: (val: string) => void;
  onSaveInit: () => void;
  onStartEditingInit: () => void;
  onCancelEditingInit: () => void;
  onToggleTarget: () => void;
  onShowcase: () => void;
  onRemove: () => void;
}

export function CombatantHeader({
  combatant,
  isActiveTurn,
  isTarget,
  isEditingInit,
  tempInit,
  setTempInit,
  onSaveInit,
  onStartEditingInit,
  onCancelEditingInit,
  onToggleTarget,
  onShowcase,
  onRemove,
}: CombatantHeaderProps) {
  const { t, language } = useTranslation();

  const tokenUrl = resolveTokenUrl(combatant.name, combatant.nameRu, combatant.tokenUrl);

  const displayName =
    language === 'en'
      ? combatant.name && !/[а-яА-ЯёЁ]/.test(combatant.name)
        ? combatant.name
        : localizeMonsterName(combatant.nameRu || combatant.name, 'en') || combatant.name || ''
      : cleanRussianText(combatant.nameRu || combatant.name || '');

  const initials = (displayName || '??').slice(0, 2).toUpperCase();

  const cloneMatch = displayName.match(/#(\d+)/);
  const cloneNumber = cloneMatch ? cloneMatch[1] : null;
  const isDead = combatant.isDead;

  return (
    <>
      <div className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {isEditingInit ? (
            <div
              className="flex h-7 w-10 shrink-0 items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <Input
                type="number"
                numeric
                value={tempInit}
                autoFocus
                onChange={(e) => setTempInit(e.target.value)}
                onBlur={onSaveInit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onSaveInit();
                  if (e.key === 'Escape') onCancelEditingInit();
                }}
                className="h-7 px-1 text-center text-xs font-bold text-accent"
              />
            </div>
          ) : (
            <Button
              variant={isActiveTurn ? 'primary' : 'secondary'}
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onStartEditingInit();
              }}
              title={t('combat.clickToSetInit')}
              className="h-7 w-7 shrink-0 rounded-full px-0 font-mono font-bold tabular-nums"
            >
              {combatant.initiative}
            </Button>
          )}

          <Button
            variant="icon"
            size="xs"
            active={isTarget}
            onClick={(e) => {
              e.stopPropagation();
              onToggleTarget();
            }}
            title={isTarget ? t('combat.targetLockedTitle') : t('combat.targetSelectTitle')}
            className={clsx(
              'shrink-0',
              isTarget
                ? 'border-semantic-damage/60 bg-semantic-damage/15 text-semantic-damage'
                : 'text-dim opacity-0 group-hover:opacity-100 hover:text-semantic-damage'
            )}
          >
            <Crosshair className="h-3.5 w-3.5" />
          </Button>

          <div
            className="group/avatar relative shrink-0 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              const faction = combatant.isPlayer ? 'ally-blue' : 'enemy';
              useTokenForgeStore.getState().openForge({
                initialImage: tokenUrl || null,
                name: combatant.nameRu || combatant.name,
                targetCombatantId: combatant.id,
                faction,
              });
            }}
            title={t('combat.openTokenForgeTitle')}
          >
            <div
              className={clsx(
                'flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border-2 bg-canvas transition-colors group-hover/avatar:border-accent',
                combatant.isPlayer ? 'border-semantic-heal/80' : 'border-semantic-damage/80'
              )}
            >
              {tokenUrl ? (
                <img src={tokenUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="font-mono text-[10px] font-bold text-secondary">
                  {initials}
                </span>
              )}
            </div>
            {cloneNumber && (
              <span
                className={clsx(
                  'absolute -bottom-1 -right-1 z-10 flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-0.5 text-[8px] leading-none whitespace-nowrap',
                  CLONE_BADGE_STYLE
                )}
                title={t('combat.cloneLabel', { num: cloneNumber })}
              >
                #{cloneNumber}
              </span>
            )}
          </div>

          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <span
              className={clsx(
                'truncate text-xs font-bold leading-tight tracking-tight sm:text-sm',
                isActiveTurn ? 'text-primary' : 'text-secondary',
                combatant.isPlayer && 'text-semantic-heal'
              )}
              title={displayName}
            >
              {displayName}
            </span>

            {combatant.isPlayer && (
              <Button
                variant="outline"
                size="xs"
                icon={<FileText className="h-3 w-3" />}
                onClick={(e) => {
                  e.stopPropagation();
                  const party = usePartyStore.getState();
                  const pMember = party.members.find(
                    (m) =>
                      m.name.toLowerCase() === (combatant.nameRu || combatant.name).toLowerCase() ||
                      m.name.toLowerCase() === combatant.name.toLowerCase()
                  );
                  if (pMember) {
                    party.openCharacterSheet(pMember.id);
                  } else if (party.members.length > 0) {
                    party.openCharacterSheet(party.members[0].id);
                  }
                }}
                title={t('combat.openSheetTitle')}
                className="h-5 shrink-0 border-semantic-heal/50 px-1.5 font-mono text-[10px] text-semantic-heal hover:border-border-accent hover:text-accent"
              >
                {t('combat.sheetBadge')}
              </Button>
            )}

            {isDead && (
              <Badge variant="damage" size="sm" className="shrink-0 font-bold">
                {t('combat.deadUpper')}
              </Badge>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            variant="icon"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              const faction = combatant.isPlayer ? 'ally-blue' : 'enemy';
              useTokenForgeStore.getState().openForge({
                initialImage: tokenUrl || null,
                name: combatant.nameRu || combatant.name,
                targetCombatantId: combatant.id,
                faction,
              });
            }}
            title={t('combat.tokenForgeTitle')}
            className="text-accent"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="icon"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              onShowcase();
            }}
            title={t('combat.broadcastScreenTitle')}
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="icon"
            size="xs"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            title={t('combat.removeFromCombatTitle')}
            className="text-muted hover:text-semantic-damage"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </>
  );
}
