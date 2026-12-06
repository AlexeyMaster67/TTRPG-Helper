import React, { useState, useEffect, useRef } from 'react';
import { useCombatStore } from '../../store/combatStore';
import { useDice3dStore } from '../../store/dice3dStore';
import { useDiceAnimationStore } from '../../store/diceAnimationStore';
import { rollDie } from '../../engine/rolls';
import { Dice2dRollCard, Dice2dRollData } from './Dice2dRollCard';
import { useTranslation } from '../../i18n';
import { Button } from '../ui/Button';
import {
  Dices,
  ChevronUp,
  ChevronDown,
  Minus,
  Plus,
  Radio,
  EyeOff,
  Eye,
  GripVertical,
} from 'lucide-react';

type AdvantageMode = 'normal' | 'advantage' | 'disadvantage';

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100];

interface QuickDiceBarProps {
  defaultExpanded?: boolean;
  defaultAnchorClass?: string;
}

export const QuickDiceBar: React.FC<QuickDiceBarProps> = ({
  defaultExpanded = true,
  defaultAnchorClass = 'bottom-3 left-1/2 -translate-x-1/2',
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);
  const [advantageMode, setAdvantageMode] = useState<AdvantageMode>('normal');
  const [modifier, setModifier] = useState<number>(0);
  const [broadcastActive, setBroadcastActive] = useState<boolean>(true);
  const activeRoll = useDiceAnimationStore((s) => s.activeRoll);
  const clearRoll = useDiceAnimationStore((s) => s.clearRoll);

  const combatants = useCombatStore((s) => s.combatants);
  const activeCombatantId = useCombatStore((s) => s.activeCombatantId);
  const addDiceLog = useCombatStore((s) => s.addDiceLog);

  const { t, language } = useTranslation();
  const isEn = language === 'en';
  const isSecretRoll = useDice3dStore((s) => s.isSecretRoll);
  const toggleSecretRoll = useDice3dStore((s) => s.toggleSecretRoll);

  const [position, setPosition] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('quick_dice_bar_pos');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return null;
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    startX: number;
    startY: number;
    elemX: number;
    elemY: number;
    hasMoved: boolean;
  } | null>(null);

  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        if (!prev || !containerRef.current) return prev;
        const rect = containerRef.current.getBoundingClientRect();
        const maxX = Math.max(8, window.innerWidth - rect.width - 8);
        const maxY = Math.max(8, window.innerHeight - rect.height - 8);
        const newX = Math.min(Math.max(8, prev.x), maxX);
        const newY = Math.min(Math.max(8, prev.y), maxY);
        return { x: newX, y: newY };
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      elemX: rect.left,
      elemY: rect.top,
      hasMoved: false,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current || !containerRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.hasMoved && Math.hypot(dx, dy) > 4) {
      dragRef.current.hasMoved = true;
    }
    if (dragRef.current.hasMoved) {
      const rect = containerRef.current.getBoundingClientRect();
      const maxX = Math.max(8, window.innerWidth - rect.width - 8);
      const maxY = Math.max(8, window.innerHeight - rect.height - 8);
      setPosition({
        x: Math.min(Math.max(8, dragRef.current.elemX + dx), maxX),
        y: Math.min(Math.max(8, dragRef.current.elemY + dy), maxY),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const hadMoved = dragRef.current.hasMoved;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (hadMoved && position) {
      try {
        localStorage.setItem('quick_dice_bar_pos', JSON.stringify(position));
      } catch {
        // ignore
      }
    } else if (!hadMoved && !isExpanded) {
      setIsExpanded(true);
    }
    dragRef.current = null;
  };

  const handleResetPosition = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPosition(null);
    try {
      localStorage.removeItem('quick_dice_bar_pos');
    } catch {
      // ignore
    }
  };

  const handleRoll = (sides: number) => {
    const r1 = rollDie(sides);
    let r2: number | undefined;
    let kept = r1;

    if (advantageMode === 'advantage') {
      r2 = rollDie(sides);
      kept = Math.max(r1, r2);
    } else if (advantageMode === 'disadvantage') {
      r2 = rollDie(sides);
      kept = Math.min(r1, r2);
    }

    const total = kept + modifier;
    const isNat20 = sides === 20 && kept === 20;
    const isNat1 = sides === 20 && kept === 1;

    const activeCombatant = combatants.find((c) => c.id === activeCombatantId);
    const rollerName = activeCombatant
      ? (isEn ? (activeCombatant.name || activeCombatant.nameRu) : (activeCombatant.nameRu || activeCombatant.name))
      : undefined;

    const title = rollerName
      ? `${rollerName}: d${sides}`
      : t('dice.rollTitleSides', { sides });

    const rollData: Dice2dRollData = {
      id: crypto.randomUUID(),
      sides,
      r1,
      r2,
      kept,
      modifier,
      total,
      mode: advantageMode,
      isNat20,
      isNat1,
      title,
      rollerName,
    };

    useDiceAnimationStore.getState().triggerRoll(rollData, broadcastActive);

    const modStr =
      modifier !== 0
        ? modifier > 0
          ? ` + ${modifier}`
          : ` - ${Math.abs(modifier)}`
        : '';
    const formulaStr = `d${sides}${r2 !== undefined ? `[${r1}, ${r2}]` : `(${kept})`}${modStr} = ${total}`;
    const timeStr = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const quickSource = t('dice.quickRollSource');
    const secretPrefix = isSecretRoll ? t('dice.secretTag') : '';
    addDiceLog({
      id: crypto.randomUUID(),
      timestamp: timeStr,
      combatantName: isSecretRoll
        ? `${secretPrefix}${rollerName || quickSource}`
        : rollerName || quickSource,
      actionName: `${secretPrefix}${t('dice.rollActionLabel', { sides, mod: modStr })}`,
      attackRoll:
        sides === 20
          ? {
              d20: kept,
              modifier,
              total,
              isNat20,
              isNat1,
            }
          : undefined,
      damageRoll:
        sides !== 20
          ? {
              formula: `1d${sides}${modStr}`,
              total,
              damageType: t('dice.universalDamage'),
              details: formulaStr,
            }
          : undefined,
      note: isNat20
        ? `${t('dice.critHitShortBanner')} ${formulaStr}`
        : isNat1
        ? `${t('dice.critMissShortBanner')} ${formulaStr}`
        : formulaStr,
    });
  };

  const isNearTop = position ? position.y < 280 : false;
  const isRightAnchored = !position && defaultAnchorClass.includes('right-');
  const containerStyle: React.CSSProperties = position
    ? {
        position: 'fixed',
        left: `${position.x}px`,
        top: `${position.y}px`,
        bottom: 'auto',
        transform: 'none',
      }
    : {};

  return (
    <div
      ref={containerRef}
      style={containerStyle}
      className={`fixed z-40 select-none ${!position ? defaultAnchorClass : ''}`}
    >
      {activeRoll && (
        <div
          className={`absolute z-50 ${
            isRightAnchored ? 'right-0' : 'left-1/2 -translate-x-1/2'
          } ${isNearTop ? 'top-full mt-3' : 'bottom-full mb-3'}`}
        >
          <Dice2dRollCard data={activeRoll} onClose={clearRoll} />
        </div>
      )}

      {!isExpanded ? (
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onDoubleClick={handleResetPosition}
          className="flex items-center gap-2 rounded-full border border-border-accent bg-surface-translucent px-3.5 py-2 min-h-[36px] text-xs font-semibold text-primary shadow-panel backdrop-blur-md hover:border-accent hover:bg-elevated transition-all cursor-grab active:cursor-grabbing select-none touch-none"
          title={t('dice.quickDiceTooltip')}
        >
          <GripVertical className="h-3.5 w-3.5 text-dim flex-shrink-0" />
          <Dices className="h-4 w-4 text-accent flex-shrink-0" />
          <span>{t('dice.quickDice')}</span>
          <ChevronUp className="h-4 w-4 text-muted flex-shrink-0" />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 rounded-xl border border-hairline bg-surface-translucent px-2.5 py-2 text-xs text-primary shadow-panel backdrop-blur-md">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={handleResetPosition}
            className="flex h-8 w-6 min-h-[32px] items-center justify-center rounded-md text-dim hover:text-primary hover:bg-hover transition-colors cursor-grab active:cursor-grabbing touch-none select-none flex-shrink-0"
            title={t('dice.dragBarTooltip')}
          >
            <GripVertical className="h-4 w-4" />
          </div>

          <Button
            variant="icon"
            size="sm"
            onClick={() => setIsExpanded(false)}
            title={t('dice.collapseBar')}
          >
            <ChevronDown className="h-4 w-4" />
          </Button>

          <div className="inline-flex items-center rounded-md bg-elevated p-0.5 border border-hairline gap-0.5">
            <Button
              variant={advantageMode === 'normal' ? 'primary' : 'ghost'}
              size="xs"
              active={advantageMode === 'normal'}
              onClick={() => setAdvantageMode('normal')}
              title={t('dice.normalShortTooltip')}
            >
              {t('dice.normal')}
            </Button>
            <Button
              variant={advantageMode === 'advantage' ? 'success' : 'ghost'}
              size="xs"
              active={advantageMode === 'advantage'}
              onClick={() => setAdvantageMode('advantage')}
              title={t('dice.advShortTooltip')}
            >
              {t('dice.advantage')}
            </Button>
            <Button
              variant={advantageMode === 'disadvantage' ? 'danger' : 'ghost'}
              size="xs"
              active={advantageMode === 'disadvantage'}
              onClick={() => setAdvantageMode('disadvantage')}
              title={t('dice.disShortTooltip')}
            >
              {t('dice.disadvantage')}
            </Button>
          </div>

          <div className="inline-flex items-center gap-0.5 bg-elevated rounded-md p-0.5 border border-hairline">
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setModifier((m) => m - 1)}
              title={t('dice.decreaseModShort')}
              className="px-1.5"
            >
              <Minus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setModifier(0)}
              className="font-mono tabular-nums font-semibold text-accent px-2"
              title={t('dice.resetMod')}
            >
              {modifier >= 0 ? `+${modifier}` : modifier}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={() => setModifier((m) => m + 1)}
              title={t('dice.increaseModShort')}
              className="px-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="h-5 w-px bg-hairline hidden sm:block" />

          <div className="flex items-center gap-1 sm:gap-1.5">
            {QUICK_DICE.map((sides) => {
              const isD20 = sides === 20;
              return (
                <Button
                  key={sides}
                  variant={isD20 ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => handleRoll(sides)}
                  className="font-mono tabular-nums min-w-[38px]"
                  title={t('dice.rollDieBtnTooltip', {
                    sides,
                    mod: modifier !== 0 ? ` (${modifier >= 0 ? `+${modifier}` : modifier})` : '',
                  })}
                >
                  d{sides}
                </Button>
              );
            })}
          </div>

          <div className="h-5 w-px bg-hairline hidden sm:block" />

          <Button
            variant={isSecretRoll ? 'danger' : 'outline'}
            size="sm"
            active={isSecretRoll}
            onClick={toggleSecretRoll}
            icon={isSecretRoll ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            title={isSecretRoll ? t('dice.secretActiveTooltip') : t('dice.publicActiveTooltip')}
          >
            <span className="text-[11px] font-mono">
              {isSecretRoll ? t('dice.secretShort') : t('dice.publicShort')}
            </span>
          </Button>

          <Button
            variant={!isSecretRoll && broadcastActive ? 'success' : 'outline'}
            size="sm"
            active={!isSecretRoll && broadcastActive}
            onClick={() => setBroadcastActive((b) => !b)}
            disabled={isSecretRoll}
            icon={<Radio className="h-3.5 w-3.5" />}
            title={
              isSecretRoll
                ? t('dice.broadcastDisabledTooltip')
                : broadcastActive
                ? t('dice.broadcastOnTooltip')
                : t('dice.broadcastOffTooltip')
            }
          >
            <span className="text-[11px] font-mono">
              {broadcastActive && !isSecretRoll ? t('dice.playersOn') : t('dice.playersOff')}
            </span>
          </Button>
        </div>
      )}
    </div>
  );
};
