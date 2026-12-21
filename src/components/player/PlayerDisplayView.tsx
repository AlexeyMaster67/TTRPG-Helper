import { useState, useEffect } from 'react';
import clsx from 'clsx';
import { Eye, Maximize2, Minimize2, Shield, Sparkles, X } from 'lucide-react';
import { useCombatStore } from '../../store/combatStore';
import { useMapStore } from '../../store/mapStore';
import { CURRENT_APP_VERSION } from '../../services/updateService';
import { broadcastService } from '../../services/broadcastService';
import { HandoutData, NpcShowcaseData, PublicRollNotification } from '../../types/broadcast';
import { MapBackgroundTexture } from '../../types/map';
import { getLocalizedName, SupportedLanguage, useTranslation } from '../../i18n';
import { cleanRussianText } from '../../utils/textUtils';
import { resolveTokenUrl } from '../../services/tokenResolver';
import { TacticalBattleMap } from '../map/TacticalBattleMap';
import { Dice2dRollCard } from '../dice/Dice2dRollCard';
import { Badge, Button, Card } from '../ui';

function sanitizePlayerVisibleName(
  name: string | null | undefined,
  language: SupportedLanguage,
  fallback: string
): string {
  if (!name) return fallback;
  const withoutMeta = String(name).replace(
    /\s*\((?:босс|boss|миньон|minion|лидер|leader|элита|elite|свита)\)/gi,
    ''
  );
  return language === 'en' ? withoutMeta.trim() : cleanRussianText(withoutMeta);
}

function readThemeAccent(): string {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return 'var(--accent)';
  }
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--accent')
    .trim();
  return value || 'var(--accent)';
}

export function PlayerDisplayView() {
  const { t, language } = useTranslation();

  const {
    combatants,
    currentTurnIndex,
    roundCounter,
    activeCombatantId,
  } = useCombatStore();

  const { isWhiteBackground } = useMapStore();

  const [activeRoll, setActiveRoll] = useState<PublicRollNotification | null>(null);
  const [activeShowcase, setActiveShowcase] = useState<NpcShowcaseData | null>(null);
  const [activeHandout, setActiveHandout] = useState<HandoutData | null>(null);
  const [isCurtainActive, setIsCurtainActive] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeCombatant =
    combatants.find((c) => c.id === activeCombatantId) || combatants[currentTurnIndex];

  useEffect(() => {
    broadcastService.send({ type: 'REQUEST_SYNC' });
    broadcastService.send({ type: 'PLAYER_DISPLAY_PONG' });

    const heartbeatInterval = setInterval(() => {
      broadcastService.send({ type: 'PLAYER_DISPLAY_PONG' });
    }, 3000);

    const handleBeforeUnload = () => {
      broadcastService.send({ type: 'PLAYER_DISPLAY_CLOSED' });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    const unsubscribe = broadcastService.subscribe((msg) => {
      if (msg.type === 'PLAYER_DISPLAY_PING') {
        broadcastService.send({ type: 'PLAYER_DISPLAY_PONG' });
      } else if (msg.type === 'SYNC_COMBAT_STATE') {
        useCombatStore.setState({
          combatants: msg.payload.combatants,
          currentTurnIndex: msg.payload.currentTurnIndex,
          roundCounter: msg.payload.roundCounter,
          activeCombatantId: msg.payload.activeCombatantId,
          activeEffects: (msg.payload.activeEffects as any) || {},
        });
      } else if (msg.type === 'SYNC_VIEWPORT') {
        useMapStore.setState({
          panX: msg.payload.panX,
          panY: msg.payload.panY,
          scale: msg.payload.scale,
        });
      } else if (msg.type === 'SYNC_MAP_STATE') {
        useMapStore.setState({
          imageUrl: msg.payload.mapImageUrl,
          imageWidth: msg.payload.imageWidth ?? 1600,
          imageHeight: msg.payload.imageHeight ?? 1200,
          gridCellSize: msg.payload.gridCellSize,
          isGridVisible: msg.payload.isGridVisible,
          gridType: msg.payload.gridType ?? 'square',
          isVideoMap: msg.payload.isVideoMap ?? false,
          aoeTemplates: msg.payload.aoeTemplates || [],
          ruler: msg.payload.ruler || null,
          drawingLines: msg.payload.drawingLines || [],
          isWhiteBackground: msg.payload.isWhiteBackground ?? false,
          weatherEffect: msg.payload.weatherEffect ?? 'none',
          pins: msg.payload.pins || [],
          walls: msg.payload.walls || [],
          isFogEnabled: msg.payload.isFogEnabled ?? false,
          fogShapes: msg.payload.fogShapes || [],
          mapTokens: (msg.payload.mapTokens || []).filter((tok) => tok.isVisibleToPlayers),
          lights: msg.payload.lights || [],
          isLightingEnabled: msg.payload.isLightingEnabled ?? false,
          ambientLightMode: msg.payload.ambientLightMode ?? 'daylight',
          ambientDarkness: msg.payload.ambientDarkness ?? 0.0,
          backgroundTexture: (msg.payload.backgroundTexture as MapBackgroundTexture) ?? 'none',
          props: msg.payload.props || [],
        });
        if ('isCurtainActive' in msg.payload) {
          setIsCurtainActive(Boolean((msg.payload as { isCurtainActive?: boolean }).isCurtainActive));
        }
      } else if ((msg as { type: string }).type === 'PLAYER_CURTAIN') {
        const curtainPayload = (msg as unknown as { payload?: { isCurtainActive?: boolean } }).payload;
        setIsCurtainActive(Boolean(curtainPayload?.isCurtainActive));
      } else if (msg.type === 'BROADCAST_ROLL') {
        setActiveRoll(msg.payload);
      } else if (msg.type === 'BROADCAST_NPC_SHOWCASE') {
        setActiveShowcase(msg.payload);
      } else if (msg.type === 'DISMISS_NPC_SHOWCASE') {
        setActiveShowcase(null);
      } else if (msg.type === 'BROADCAST_HANDOUT') {
        setActiveHandout(msg.payload);
      } else if (msg.type === 'DISMISS_HANDOUT') {
        setActiveHandout(null);
      }
    });

    return () => {
      clearInterval(heartbeatInterval);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      broadcastService.send({ type: 'PLAYER_DISPLAY_CLOSED' });
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!activeRoll) return;
    const timer = setTimeout(() => {
      setActiveRoll(null);
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeRoll]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        if (activeHandout) setActiveHandout(null);
        if (activeShowcase) setActiveShowcase(null);
        if (activeRoll) setActiveRoll(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeShowcase, activeRoll, activeHandout]);

  const fallbackAccent = readThemeAccent();
  const activeTitle = activeCombatant
    ? sanitizePlayerVisibleName(
        getLocalizedName(activeCombatant, language),
        language,
        t('playerDisplay.creatureFallback')
      )
    : t('playerDisplay.notStarted');

  const handoutText =
    activeHandout?.content ||
    (activeHandout as (HandoutData & { text?: string }) | null)?.text ||
    '';

  const handoutTypeBorderClass =
    activeHandout?.type === 'decree'
      ? 'border-semantic-damage/60'
      : activeHandout?.type === 'bounty'
      ? 'border-semantic-warning/60'
      : activeHandout?.type === 'clue'
      ? 'border-semantic-magic/60'
      : 'border-border-accent';

  const handoutHeaderTitle =
    activeHandout?.type === 'decree'
      ? t('playerDisplay.royalDecree')
      : activeHandout?.type === 'bounty'
      ? t('playerDisplay.wantedBounty')
      : activeHandout?.type === 'clue'
      ? t('playerDisplay.secretClue')
      : activeHandout?.type === 'riddle'
      ? t('playerDisplay.ancientRiddle')
      : t('playerDisplay.ancientMessage');

  return (
    <div className="flex flex-col h-screen w-screen bg-canvas text-primary select-none overflow-hidden font-sans">
      {/* 1. TOP TURN RIBBON */}
      <header className="relative p-2.5 sm:p-3 bg-surface border-b border-hairline flex-shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Round Badge */}
          <Card
            variant="elevated"
            className="flex items-center gap-2 border-border-accent px-3 sm:px-4 py-1.5 flex-shrink-0"
          >
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1 whitespace-nowrap">
                <Sparkles className="h-2.5 w-2.5 text-accent" />
                {t('playerDisplay.roundBadge')}
              </span>
              <span className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-accent leading-none mt-0.5">
                {roundCounter}
              </span>
            </div>
          </Card>

          {/* Active Creature Banner */}
          <div className="flex-1 min-w-0 px-2 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-accent flex items-center gap-1.5 whitespace-nowrap">
              <Sparkles className="h-2.5 w-2.5" />
              {t('playerDisplay.activeTurnBanner')}
            </span>
            <h1
              className="text-base sm:text-xl md:text-2xl font-bold font-heading tracking-wide text-primary truncate max-w-full leading-tight mt-0.5"
              title={activeTitle}
            >
              {activeTitle}
            </h1>
          </div>

          <div className="w-[72px] sm:w-[96px] flex-shrink-0" />
        </div>

        {/* Turn Queue Chips Ribbon */}
        <div className="flex items-center gap-2 overflow-x-auto py-2 px-2 min-h-[60px] no-scrollbar border-t border-hairline">
          {combatants.map((c, idx) => {
            const isActive = idx === currentTurnIndex;
            const hpPercent = Math.max(0, Math.min(1, c.hp / (c.maxHp || 1)));
            const tokenUrl = resolveTokenUrl(c.name, c.nameRu, c.tokenUrl || c.avatarUrl);
            const displayName = sanitizePlayerVisibleName(
              getLocalizedName(c, language),
              language,
              t('playerDisplay.creatureFallback')
            );

            let statusBadge = null;
            if (c.isPlayer) {
              statusBadge = (
                <Badge variant="heal">
                  {c.hp}/{c.maxHp} {t('playerDisplay.hpShort')}
                </Badge>
              );
            } else if (c.isDead) {
              statusBadge = <Badge variant="damage">{t('playerDisplay.dead')}</Badge>;
            } else if (c.hp <= 0) {
              statusBadge = <Badge variant="magic">{t('playerDisplay.unconscious')}</Badge>;
            } else if (hpPercent <= 0.25) {
              statusBadge = <Badge variant="damage">{t('playerDisplay.dying')}</Badge>;
            } else if (hpPercent <= 0.5) {
              statusBadge = <Badge variant="warning">{t('playerDisplay.bloodiedShort')}</Badge>;
            } else {
              statusBadge = <Badge variant="heal">{t('playerDisplay.healthy')}</Badge>;
            }

            return (
              <Card
                key={c.id}
                variant="elevated"
                active={isActive}
                className={clsx(
                  'flex items-center gap-2.5 px-3 py-2 flex-shrink-0 transition-colors',
                  isActive
                    ? 'border-accent bg-active text-primary'
                    : 'border-hairline bg-elevated text-secondary opacity-85 hover:opacity-100'
                )}
              >
                <div
                  className={clsx(
                    'w-8 h-8 rounded-full overflow-hidden border-2 flex-shrink-0 bg-canvas flex items-center justify-center',
                    c.isPlayer ? 'border-accent' : 'border-semantic-damage/70'
                  )}
                >
                  {tokenUrl ? (
                    <img src={tokenUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center font-mono text-[10px] font-bold text-primary"
                      style={{ backgroundColor: c.color || fallbackAccent }}
                    >
                      {(getLocalizedName(c, language) || '??')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="flex flex-col min-w-0 justify-center leading-tight">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={clsx(
                        'text-xs font-semibold truncate max-w-[130px] sm:max-w-[160px] leading-tight',
                        isActive
                          ? 'text-primary'
                          : c.isPlayer
                          ? 'text-semantic-heal'
                          : 'text-secondary'
                      )}
                      title={displayName}
                    >
                      {displayName}
                    </span>
                    {c.isPlayer && <Badge variant="heal">{t('playerDisplay.playerTag')}</Badge>}
                    {isActive && <Badge variant="accent">{t('playerDisplay.turnTag')}</Badge>}
                  </div>
                  <div className="mt-1 flex items-center min-w-0">{statusBadge}</div>
                </div>
              </Card>
            );
          })}
        </div>
      </header>

      {/* 2. MAIN TACTICAL MAP */}
      <main
        className={clsx(
          'flex-1 min-h-0 min-w-0 relative overflow-hidden',
          isWhiteBackground ? 'bg-white' : 'bg-canvas'
        )}
      >
        <TacticalBattleMap isMasterView={false} />

        {/* 3. FLOATING 2D ANIMATED DICE ROLL */}
        {activeRoll && (
          <div className="absolute inset-0 z-[var(--z-popover,40)] pointer-events-none flex items-center justify-center p-4">
            <div className="pointer-events-auto">
              <Dice2dRollCard
                data={
                  activeRoll.dice2d || {
                    dice:
                      activeRoll.dice3d && activeRoll.dice3d.length > 0
                        ? activeRoll.dice3d.map((d, idx) => ({
                            id: `${d.sides}-${d.result}-${idx}`,
                            sides: d.sides,
                            value: d.result,
                          }))
                        : undefined,
                    sides: activeRoll.dice3d?.[0]?.sides || 20,
                    r1: activeRoll.total,
                    kept: activeRoll.total,
                    modifier: 0,
                    total: activeRoll.total,
                    mode: 'normal',
                    isNat20: !!activeRoll.isCritical,
                    isNat1: !!activeRoll.isCriticalMiss,
                    title:
                      language === 'en'
                        ? activeRoll.title || t('playerDisplay.rollFallback')
                        : cleanRussianText(activeRoll.title),
                    damageType: activeRoll.damageType,
                  }
                }
                onClose={() => setActiveRoll(null)}
                isPlayerView={true}
              />
            </div>
          </div>
        )}

        {/* 4. FLOATING MONSTER ART SHOWCASE */}
        {activeShowcase && (
          <div className="absolute inset-0 z-[var(--z-drawer,50)] flex items-center justify-center bg-[var(--bg-overlay)] p-4 sm:p-6">
            <Card
              variant="elevated"
              className="relative max-w-lg w-full max-h-[90vh] overflow-y-auto border-border-accent p-6 text-center space-y-4 shadow-modal"
            >
              <div className="absolute top-3 right-3">
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => setActiveShowcase(null)}
                  title={t('playerDisplay.closeShowcase')}
                  aria-label={t('playerDisplay.closeShowcase')}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="mx-auto w-36 h-36 sm:w-44 sm:h-44 rounded-full border-2 border-border-accent overflow-hidden bg-canvas flex items-center justify-center flex-shrink-0">
                {activeShowcase.avatarUrl ? (
                  <img
                    src={activeShowcase.avatarUrl}
                    alt={activeShowcase.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center w-full h-full bg-surface text-accent">
                    <Eye className="h-14 w-14 sm:h-16 sm:w-16 opacity-60" />
                  </div>
                )}
              </div>

              <div className="px-2">
                <h2 className="text-xl sm:text-2xl font-bold font-heading text-accent tracking-wide break-words leading-tight">
                  {language === 'en'
                    ? getLocalizedName(activeShowcase, language)
                    : cleanRussianText(getLocalizedName(activeShowcase, language))}
                </h2>
                {activeShowcase.creatureType && (
                  <p className="text-xs text-muted uppercase tracking-widest mt-1 break-words flex items-center justify-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-accent" />
                    <span>
                      {language === 'en'
                        ? activeShowcase.creatureType
                        : cleanRussianText(activeShowcase.creatureType)}
                    </span>
                  </p>
                )}
              </div>

              {activeShowcase.notes && (
                <Card variant="subtle" className="max-h-40 overflow-y-auto p-3">
                  <p className="text-xs text-secondary italic max-w-md mx-auto leading-relaxed break-words">
                    «
                    {language === 'en'
                      ? activeShowcase.notes
                      : cleanRussianText(activeShowcase.notes)}
                    »
                  </p>
                </Card>
              )}
            </Card>
          </div>
        )}

        {/* 4.1. CURTAIN / COVER OVERLAY */}
        <div
          aria-hidden={!isCurtainActive}
          className={clsx(
            'absolute inset-0 z-[var(--z-drawer,50)] flex flex-col items-center justify-center bg-canvas text-center p-6 transition-opacity duration-500 ease-out',
            isCurtainActive
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          )}
          style={{
            backgroundImage:
              'radial-gradient(circle at center, rgba(212, 175, 55, 0.08) 0%, rgba(9, 9, 11, 0.96) 55%, #09090b 100%)',
          }}
        >
          <div className="flex flex-col items-center gap-4 max-w-md select-none">
            <div className="w-16 h-16 rounded-full border border-border-accent/60 bg-surface/60 flex items-center justify-center text-accent shadow-modal">
              <Shield className="h-7 w-7 opacity-85" />
            </div>
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-muted">
                TTRPG Helper
              </p>
              <h2 className="text-2xl sm:text-3xl font-heading font-bold tracking-[0.14em] uppercase text-primary">
                {language === 'en' ? 'Pause' : 'Пауза'}
              </h2>
            </div>
            <div className="flex items-center gap-2 text-accent/60">
              <span className="h-px w-8 bg-border-accent/40" />
              <Sparkles className="h-3 w-3" />
              <span className="h-px w-8 bg-border-accent/40" />
            </div>
            <p className="text-xs text-muted tracking-wide">
              {language === 'en'
                ? 'The table will resume shortly'
                : 'Игра скоро продолжится'}
            </p>
          </div>
        </div>

        {/* 4.2. HANDOUT OVERLAY */}
        {activeHandout && (
          <div className="absolute inset-0 z-[var(--z-modal,60)] flex items-center justify-center bg-[var(--bg-overlay)] p-4 sm:p-8">
            <Card
              variant="elevated"
              className={clsx(
                'relative max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 text-center space-y-4 shadow-modal border-2',
                handoutTypeBorderClass
              )}
            >
              <div className="absolute top-3 right-3">
                <Button
                  variant="icon"
                  size="sm"
                  onClick={() => setActiveHandout(null)}
                  title={t('playerDisplay.closeHandout')}
                  aria-label={t('playerDisplay.closeHandout')}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center justify-center gap-2 text-accent">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="text-xs sm:text-sm font-heading font-bold tracking-widest uppercase">
                  {handoutHeaderTitle}
                </span>
                <Sparkles className="h-3.5 w-3.5" />
              </div>

              <h2 className="text-2xl sm:text-3xl font-heading font-bold tracking-wide text-primary border-b pb-3 border-hairline">
                {language === 'en' ? activeHandout.title : cleanRussianText(activeHandout.title)}
              </h2>

              {activeHandout.imageUrl && (
                <div className="my-4 rounded-md overflow-hidden border border-hairline max-h-64 sm:max-h-80 flex items-center justify-center bg-canvas">
                  <img
                    src={activeHandout.imageUrl}
                    alt={activeHandout.title}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              )}

              {handoutText && (
                <div className="text-sm sm:text-base text-secondary leading-relaxed whitespace-pre-line text-left px-2 sm:px-4">
                  {language === 'en' ? handoutText : cleanRussianText(handoutText)}
                </div>
              )}

              <div className="pt-4 border-t border-hairline flex items-center justify-between text-xs text-muted italic">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-3 w-3 text-accent" />
                  <span>{t('playerDisplay.handoutFooterFlavor')}</span>
                </span>
                <span>{t('playerDisplay.escToClose')}</span>
              </div>
            </Card>
          </div>
        )}
      </main>

      {/* 5. FOOTER CONTROL BAR */}
      <footer className="h-9 bg-surface border-t border-hairline px-4 flex items-center justify-between text-xs text-muted flex-shrink-0">
        <span className="text-[11px]">
          {t('playerDisplay.versionFooter', { version: CURRENT_APP_VERSION })}
        </span>

        <Button
          variant="secondary"
          size="xs"
          onClick={toggleFullscreen}
          aria-label={
            isFullscreen
              ? t('playerDisplay.exitFullscreenShort')
              : t('playerDisplay.fullscreenShort')
          }
          icon={
            isFullscreen ? (
              <Minimize2 className="h-3 w-3" />
            ) : (
              <Maximize2 className="h-3 w-3" />
            )
          }
        >
          {isFullscreen
            ? t('playerDisplay.exitFullscreenShort')
            : t('playerDisplay.fullscreenShort')}
        </Button>
      </footer>
    </div>
  );
}
