import { useMemo } from 'react';
import { useCombatStore } from '../../store/combatStore';
import { useCombatNumpadState, setQuickBuffer, setQuickFeedback } from '../../hooks/useCombatNumpadHotkeys';
import { getLocalizedName, useTranslation } from '../../i18n';
import { Badge, Button } from '../ui';
import { Crosshair, Skull, Check, CornerDownLeft, X, ArrowUpDown, Swords, Heart, Shield } from 'lucide-react';

export function CombatQuickInputHud() {
  const { t, language } = useTranslation();
  const {
    combatants,
    inspectedCombatantId,
    currentTurnIndex,
    setInspectedCombatantId,
    applyDamage,
    applyHealing,
    applyTempHp,
    updateCombatant,
  } = useCombatStore();
  const { buffer, feedback } = useCombatNumpadState();

  const target = useMemo(() => {
    if (combatants.length === 0) return null;
    if (inspectedCombatantId) {
      const found = combatants.find((c) => c.id === inspectedCombatantId);
      if (found) return found;
    }
    return combatants[currentTurnIndex] || combatants[0] || null;
  }, [combatants, inspectedCombatantId, currentTurnIndex]);

  const operation = useMemo(() => {
    if (!buffer) return null;
    if (buffer.includes('+')) return 'heal';
    if (buffer.includes('/')) return 'temp_hp';
    return 'damage';
  }, [buffer]);

  const targetName = target ? getLocalizedName(target, language) : t('combatHud.noneSelected');
  const hasActiveInput = buffer.trim().length > 0;

  const handleApply = () => {
    if (!target || !buffer.trim()) return;
    const currentBuf = buffer.trim();
    const tName = getLocalizedName(target, language);

    let op: 'damage' | 'heal' | 'temp_hp' = 'damage';
    if (currentBuf.includes('+')) op = 'heal';
    else if (currentBuf.includes('/')) op = 'temp_hp';
    else if (currentBuf.includes('-')) op = 'damage';

    const digitsMatch = currentBuf.match(/\d+/);
    const amount = digitsMatch ? parseInt(digitsMatch[0], 10) : 0;

    if (amount > 0) {
      if (op === 'damage') {
        applyDamage(target.id, amount);
        setQuickFeedback({
          text: t('combatServices.hotkeyDamage', { amount, name: tName }),
          type: 'damage',
          timestamp: Date.now(),
        });
      } else if (op === 'heal') {
        applyHealing(target.id, amount);
        setQuickFeedback({
          text: t('combatServices.hotkeyHeal', { amount, name: tName }),
          type: 'heal',
          timestamp: Date.now(),
        });
      } else if (op === 'temp_hp') {
        applyTempHp(target.id, amount);
        setQuickFeedback({
          text: t('combatServices.hotkeyTempHp', { amount, name: tName }),
          type: 'temp_hp',
          timestamp: Date.now(),
        });
      }
      setTimeout(() => setQuickFeedback(null), 2800);
    }
    setQuickBuffer('');
  };

  const handleKnockout = () => {
    if (!target) return;
    const tName = getLocalizedName(target, language);
    if (target.hp > 0) {
      updateCombatant(target.id, { hp: 0, isDying: true, isDead: false });
      setQuickFeedback({
        text: t('combatServices.hotkeyUnconscious', { name: tName }),
        type: 'knockout',
        timestamp: Date.now(),
      });
    } else if (!target.isDead) {
      updateCombatant(target.id, { hp: 0, isDying: false, isDead: true });
      setQuickFeedback({
        text: t('combatServices.hotkeyKilled', { name: tName }),
        type: 'knockout',
        timestamp: Date.now(),
      });
    } else {
      updateCombatant(target.id, { hp: 1, isDying: false, isDead: false });
      setQuickFeedback({
        text: t('combatServices.hotkeyRevived', { name: tName }),
        type: 'heal',
        timestamp: Date.now(),
      });
    }
    setTimeout(() => setQuickFeedback(null), 2800);
  };

  const handleCycleTarget = () => {
    if (combatants.length <= 1) return;
    const currentIdx = target ? combatants.findIndex((c) => c.id === target.id) : currentTurnIndex;
    const nextIdx = currentIdx >= combatants.length - 1 ? 0 : currentIdx + 1;
    const nextTarget = combatants[nextIdx];
    if (nextTarget) {
      setInspectedCombatantId(nextTarget.id);
    }
  };

  if (combatants.length === 0) return null;

  const feedbackVariant =
    feedback?.type === 'damage'
      ? 'damage'
      : feedback?.type === 'heal'
      ? 'heal'
      : feedback?.type === 'temp_hp'
      ? 'info'
      : feedback?.type === 'knockout'
      ? 'magic'
      : 'accent';

  return (
    <aside
      aria-label={t('combatHud.ariaLabel')}
      className="relative flex-shrink-0 px-3 py-1.5 bg-surface border-t border-hairline flex items-center justify-between gap-2 text-xs select-none"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-elevated border border-hairline text-[11px] text-secondary min-w-0 truncate">
          <Crosshair className="w-3 h-3 text-accent flex-shrink-0" />
          <span className="text-muted">{t('combatHud.targetLabel')}</span>
          <strong className="text-primary font-semibold truncate max-w-[120px] sm:max-w-[160px]">
            {targetName}
          </strong>
          {target && (
            <span className="font-mono text-[10px] text-muted tabular-nums">
              ({target.hp}/{target.maxHp} {t('combatHud.hpLabel')})
            </span>
          )}
        </div>

        {feedback && (
          <Badge variant={feedbackVariant} size="sm" icon={<Check className="w-3 h-3" />}>
            <span className="truncate max-w-[260px]">{feedback.text}</span>
          </Badge>
        )}
      </div>

      {hasActiveInput ? (
        <div className="flex items-center gap-2 bg-elevated px-2.5 py-1 rounded-md border border-border-accent">
          <span className="text-[10px] uppercase font-semibold text-muted font-sans inline-flex items-center gap-1">
            {operation === 'damage' && (
              <>
                <Swords className="w-3 h-3 text-semantic-damage" />
                <span>{t('combatHud.damageMode')}</span>
              </>
            )}
            {operation === 'heal' && (
              <>
                <Heart className="w-3 h-3 text-semantic-heal" />
                <span>{t('combatHud.healingMode')}</span>
              </>
            )}
            {operation === 'temp_hp' && (
              <>
                <Shield className="w-3 h-3 text-semantic-save" />
                <span>{t('combatHud.tempHpMode')}</span>
              </>
            )}
          </span>
          <span
            className={`font-mono text-sm font-bold tabular-nums tracking-wider px-1 ${
              operation === 'heal'
                ? 'text-semantic-heal'
                : operation === 'temp_hp'
                ? 'text-semantic-save'
                : 'text-semantic-damage'
            }`}
          >
            {buffer}
          </span>
          <Button
            variant="secondary"
            size="xs"
            onClick={handleApply}
            title={t('combatHud.applyTitle')}
            className="h-6 min-h-[24px] px-1.5 text-[10px] font-mono"
          >
            <span>Enter</span>
            <CornerDownLeft className="w-2.5 h-2.5" />
          </Button>
          <span className="text-[10px] text-muted hidden sm:inline">{t('combatHud.enterHint')}</span>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setQuickBuffer('')}
            title={t('combatHud.clearTitle')}
            className="h-6 min-h-[24px] px-1.5 text-[10px] font-mono"
          >
            <span>Esc</span>
            <X className="w-2.5 h-2.5" />
          </Button>
        </div>
      ) : (
        <div className="hidden xl:flex flex-wrap items-center justify-end gap-1 text-[11px] text-muted flex-shrink min-w-0">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setQuickBuffer('-')}
            title={t('combatHud.damageTitle')}
            className="h-6 min-h-[24px] px-1.5 gap-1 text-[11px]"
          >
            <kbd className="px-1 py-0.5 rounded-sm bg-canvas border border-hairline font-mono text-[10px] text-semantic-damage">
              -14
            </kbd>
            <span>{t('combatHud.damageMode')}</span>
          </Button>
          <span className="w-px h-3 bg-hairline" />
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setQuickBuffer('+')}
            title={t('combatHud.healingTitle')}
            className="h-6 min-h-[24px] px-1.5 gap-1 text-[11px]"
          >
            <kbd className="px-1 py-0.5 rounded-sm bg-canvas border border-hairline font-mono text-[10px] text-semantic-heal">
              +10
            </kbd>
            <span>{t('combatHud.healingMode')}</span>
          </Button>
          <span className="w-px h-3 bg-hairline" />
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setQuickBuffer('/')}
            title={t('combatHud.tempHpTitle')}
            className="h-6 min-h-[24px] px-1.5 gap-1 text-[11px]"
          >
            <kbd className="px-1 py-0.5 rounded-sm bg-canvas border border-hairline font-mono text-[10px] text-semantic-save">
              /5
            </kbd>
            <span>{t('combatHud.tempHpMode')}</span>
          </Button>
          <span className="w-px h-3 bg-hairline" />
          <Button
            variant="ghost"
            size="xs"
            onClick={handleKnockout}
            title={t('combatHud.knockoutTitle')}
            className="h-6 min-h-[24px] px-1.5 gap-1 text-[11px]"
          >
            <kbd className="px-1 py-0.5 rounded-sm bg-canvas border border-hairline font-mono text-[10px] text-semantic-magic inline-flex items-center gap-0.5">
              <Skull className="w-2.5 h-2.5" />
              <span>X/Del</span>
            </kbd>
            <span>{t('combatHud.knockoutBtn')}</span>
          </Button>
          <span className="w-px h-3 bg-hairline" />
          <Button
            variant="ghost"
            size="xs"
            onClick={handleCycleTarget}
            title={t('combatHud.selectTitle')}
            className="h-6 min-h-[24px] px-1.5 gap-1 text-[11px]"
          >
            <kbd className="px-1 py-0.5 rounded-sm bg-canvas border border-hairline font-mono text-[10px] text-accent inline-flex items-center gap-0.5">
              <ArrowUpDown className="w-2.5 h-2.5" />
              <span>{t('combatHud.arrowsHint')}</span>
            </kbd>
            <span>{t('combatHud.selectHint')}</span>
          </Button>
        </div>
      )}
    </aside>
  );
}
