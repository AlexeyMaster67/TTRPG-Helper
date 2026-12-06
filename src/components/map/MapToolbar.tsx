import React, { useEffect, useRef } from 'react';
import {
  AppWindow,
  CloudFog,
  DoorClosed,
  Eraser,
  EyeOff,
  Grid,
  Hand,
  MapPin,
  Maximize2,
  Monitor,
  MousePointer,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Sparkles,
  ToyBrick,
  Trash2,
  Undo2,
  Upload,
  Users,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useMapStore, revokeBlobUrlIfUnused } from '../../store/mapStore';
import { useCombatStore } from '../../store/combatStore';
import { useTokenForgeStore } from '../../store/tokenForgeStore';
import { useTranslation } from '../../i18n';
import { broadcastService } from '../../services/broadcastService';
import { GridType } from '../../types/map';
import { Button, Card, Tabs, Tooltip } from '../ui';
import { MapToolbarTooltipSurface } from './MapToolbarTooltipSurface';
import { AoePopover, AOE_DAMAGE_COLORS, QUICK_PRESETS } from './toolbar/AoePopover';
import { LightPopover } from './toolbar/LightPopover';
import { WeatherPopover, WEATHER_OPTIONS } from './toolbar/WeatherPopover';
import { GridTexturesPopover } from './toolbar/GridTexturesPopover';
import { PropsPopover } from './toolbar/PropsPopover';
import { ContextualToolStrip } from './toolbar/ContextualToolStrip';

export { AOE_DAMAGE_COLORS, QUICK_PRESETS, WEATHER_OPTIONS };

interface MapToolbarProps {
  onFitToViewport: () => void;
  isMasterView?: boolean;
  viewportSize?: { width: number; height: number };
  topLeftSlot?: React.ReactNode;
}

export function MapToolbar({
  onFitToViewport,
  isMasterView = true,
  viewportSize,
  topLeftSlot,
}: MapToolbarProps) {
  const { t } = useTranslation();

  const scale = useMapStore((s) => s.scale);
  const gridCellSize = useMapStore((s) => s.gridCellSize);
  const isGridVisible = useMapStore((s) => s.isGridVisible);
  const gridType = useMapStore((s) => s.gridType);
  const activeTool = useMapStore((s) => s.activeTool);
  const drawingLines = useMapStore((s) => s.drawingLines);
  const pins = useMapStore((s) => s.pins);
  const walls = useMapStore((s) => s.walls);
  const isFogEnabled = useMapStore((s) => s.isFogEnabled);
  const mapTokens = useMapStore((s) => s.mapTokens);

  const setImageUrl = useMapStore((s) => s.setImageUrl);
  const setGridCellSize = useMapStore((s) => s.setGridCellSize);
  const toggleGrid = useMapStore((s) => s.toggleGrid);
  const setGridType = useMapStore((s) => s.setGridType);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const zoomIn = useMapStore((s) => s.zoomIn);
  const zoomOut = useMapStore((s) => s.zoomOut);
  const resetView = useMapStore((s) => s.resetView);
  const undoLastDrawing = useMapStore((s) => s.undoLastDrawing);
  const clearPins = useMapStore((s) => s.clearPins);
  const toggleFog = useMapStore((s) => s.toggleFog);
  const addMapToken = useMapStore((s) => s.addMapToken);
  const openProceduralModal = useMapStore((s) => s.openProceduralModal);

  const surfaceRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingBlobUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const pending = pendingBlobUrlsRef.current;
    return () => {
      pending.forEach((url) => revokeBlobUrlIfUnused(url));
      pending.clear();
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name);
    if (isVideo) {
      const videoUrl = URL.createObjectURL(file);
      pendingBlobUrlsRef.current.add(videoUrl);

      const tempVideo = document.createElement('video');
      tempVideo.preload = 'metadata';
      tempVideo.src = videoUrl;
      tempVideo.onloadedmetadata = () => {
        pendingBlobUrlsRef.current.delete(videoUrl);
        setImageUrl(videoUrl, tempVideo.videoWidth || 1920, tempVideo.videoHeight || 1080, true);
        tempVideo.onloadedmetadata = null;
        tempVideo.onerror = null;
        tempVideo.removeAttribute('src');
        tempVideo.load();
      };
      tempVideo.onerror = () => {
        pendingBlobUrlsRef.current.delete(videoUrl);
        revokeBlobUrlIfUnused(videoUrl);
        tempVideo.onloadedmetadata = null;
        tempVideo.onerror = null;
        tempVideo.removeAttribute('src');
        tempVideo.load();
      };
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      if (result) {
        const img = new Image();
        img.onload = () => {
          setImageUrl(result, img.width, img.height, false);
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
  };

  /**
   * Computes center coordinates dynamically from the live map viewport rect
   * (with viewportSize prop and window fallback for SSR/headless environments).
   */
  const getViewportCenter = () => {
    const state = useMapStore.getState();
    const safeScale = Math.max(state.scale, 0.1);
    const viewportRect = surfaceRef.current
      ?.closest?.('[data-map-viewport]')
      ?.getBoundingClientRect();

    const viewW =
      viewportRect && viewportRect.width > 0
        ? viewportRect.width
        : viewportSize?.width && viewportSize.width > 0
        ? viewportSize.width
        : typeof window !== 'undefined'
        ? window.innerWidth
        : 1200;

    const viewH =
      viewportRect && viewportRect.height > 0
        ? viewportRect.height
        : viewportSize?.height && viewportSize.height > 0
        ? viewportSize.height
        : typeof window !== 'undefined'
        ? window.innerHeight
        : 800;

    let cx = (-state.panX + viewW / 2) / safeScale;
    let cy = (-state.panY + viewH / 2) / safeScale;
    const cellSize = state.gridCellSize || 50;
    cx = Math.round(cx / cellSize) * cellSize;
    cy = Math.round(cy / cellSize) * cellSize;
    const maxX = Math.max(cellSize, (state.imageWidth || viewW) - cellSize);
    const maxY = Math.max(cellSize, (state.imageHeight || viewH) - cellSize);
    cx = Math.max(cellSize, Math.min(maxX, cx));
    cy = Math.max(cellSize, Math.min(maxY, cy));
    return { x: cx, y: cy };
  };

  const selectLabel = t('map.toolSelect');
  const panLabel = t('map.toolPan');
  const deployLabel = t('map.toolDeploy');
  const addTokenLabel = t('map.toolAddToken');
  const forgeLabel = t('map.toolForge');
  const rulerLabel = t('map.toolRuler');
  const drawLabel = t('map.toolDraw');
  const eraserLabel = t('map.toolEraser');
  const undoLabel = t('map.toolUndo');
  const pinLabel = t('map.toolPin');
  const wallLabel = t('map.wallLabel');
  const doorLabel = t('map.doorLabel');
  const secretLabel = t('map.secretDoorLabel');
  const windowLabel = t('map.windowLabel');
  const fogLabel = t('map.toolFog');

  return (
    <MapToolbarTooltipSurface className="w-full h-full pointer-events-none relative z-[var(--z-toolbar,30)]">
      <div ref={surfaceRef} className="w-full h-full relative">
        {/* Bottom-Center 2-Level Minimalist Dock */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-[var(--z-toolbar,30)] flex flex-col items-center gap-1.5 max-w-[calc(100%-1.5rem)] select-none">
          {/* Level 2: Contextual Active Tool Strip */}
          {isMasterView && <ContextualToolStrip />}

          {/* Level 1: Primary Tools Row */}
          <Card
            variant="elevated"
            className="pointer-events-auto px-1.5 py-1 flex items-center flex-nowrap overflow-x-auto no-scrollbar max-w-full gap-0.5"
          >
            {!isMasterView ? (
              <div className="flex items-center gap-1.5 px-2 py-1 text-accent text-xs font-medium">
                <Hand className="h-3.5 w-3.5 flex-shrink-0" />
                <span>{t('map.panModeActive')}</span>
              </div>
            ) : (
              <>
                {/* Load Map */}
                <Tooltip content={t('map.loadMapTooltip')}>
                  <Button
                    variant="primary"
                    size="xs"
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {t('map.loadMap')}
                  </Button>
                </Tooltip>

                <div className="h-4 w-px bg-hairline mx-0.5" />

                {/* Mode: Select & Pan */}
                <Tooltip content={t('map.toolSelectTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'select'}
                    aria-label={selectLabel}
                    onClick={() => setActiveTool('select')}
                  >
                    <MousePointer className="h-3.5 w-3.5" />
                    <span className="sr-only">{selectLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolPanTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'pan'}
                    aria-label={panLabel}
                    onClick={() => setActiveTool('pan')}
                  >
                    <Hand className="h-3.5 w-3.5" />
                    <span className="sr-only">{panLabel}</span>
                  </Button>
                </Tooltip>

                <div className="h-4 w-px bg-hairline mx-0.5" />

                {/* Tokens & Forge */}
                <Tooltip content={t('map.toolDeployTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    aria-label={deployLabel}
                    onClick={() => useCombatStore.getState().autoArrangeCombatantsOnMap()}
                  >
                    <Users className="h-3.5 w-3.5 text-semantic-heal" />
                    <span className="sr-only">{deployLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolAddTokenTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    aria-label={addTokenLabel}
                    className="relative"
                    onClick={() => {
                      const { x, y } = getViewportCenter();
                      addMapToken({
                        id: crypto.randomUUID(),
                        name: t('map.newTokenDefault'),
                        x,
                        y,
                        size: 'medium',
                        hp: 20,
                        maxHp: 20,
                        ac: 12,
                        speed: t('map.defaultSpeed'),
                        isVisibleToPlayers: true,
                      });
                    }}
                  >
                    <Plus className="h-3.5 w-3.5 text-semantic-heal" />
                    <span className="sr-only">{addTokenLabel}</span>
                    {mapTokens.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-semantic-heal leading-none">
                        {mapTokens.length}
                      </span>
                    )}
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolForgeTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    aria-label={forgeLabel}
                    onClick={() => useTokenForgeStore.getState().openForge()}
                  >
                    <Sparkles className="h-3.5 w-3.5 text-accent" />
                    <span className="sr-only">{forgeLabel}</span>
                  </Button>
                </Tooltip>

                <div className="h-4 w-px bg-hairline mx-0.5" />

                {/* Tactical Measurements */}
                <Tooltip content={t('map.toolRulerTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'ruler'}
                    aria-label={rulerLabel}
                    onClick={() => setActiveTool(activeTool === 'ruler' ? 'select' : 'ruler')}
                  >
                    <Ruler className="h-3.5 w-3.5" />
                    <span className="sr-only">{rulerLabel}</span>
                  </Button>
                </Tooltip>

                <AoePopover getViewportCenter={getViewportCenter} />

                <div className="h-4 w-px bg-hairline mx-0.5" />

                {/* Paint Engine */}
                <Tooltip content={t('map.toolDrawTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'draw'}
                    aria-label={drawLabel}
                    onClick={() => setActiveTool(activeTool === 'draw' ? 'select' : 'draw')}
                  >
                    <Pencil className="h-3.5 w-3.5 text-accent" />
                    <span className="sr-only">{drawLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolEraserTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'eraser'}
                    aria-label={eraserLabel}
                    onClick={() => setActiveTool(activeTool === 'eraser' ? 'select' : 'eraser')}
                  >
                    <Eraser className="h-3.5 w-3.5 text-semantic-damage" />
                    <span className="sr-only">{eraserLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolUndoTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    disabled={drawingLines.length === 0}
                    aria-label={undoLabel}
                    className="relative"
                    onClick={undoLastDrawing}
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    <span className="sr-only">{undoLabel}</span>
                    {drawingLines.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-muted leading-none">
                        {drawingLines.length}
                      </span>
                    )}
                  </Button>
                </Tooltip>

                <div className="h-4 w-px bg-hairline mx-0.5" />

                {/* Pins & Barriers */}
                <div className="flex items-center gap-0.5">
                  <Tooltip content={t('map.toolPinTip')}>
                    <Button
                      variant="icon"
                      size="sm"
                      active={activeTool === 'pin'}
                      aria-label={pinLabel}
                      className="relative"
                      onClick={() => setActiveTool(activeTool === 'pin' ? 'select' : 'pin')}
                    >
                      <MapPin className="h-3.5 w-3.5 text-semantic-warning" />
                      <span className="sr-only">{pinLabel}</span>
                      {pins.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-semantic-warning leading-none">
                          {pins.length}
                        </span>
                      )}
                    </Button>
                  </Tooltip>
                  {pins.length > 0 && (
                    <Tooltip content={t('map.clearPinsTip')}>
                      <Button
                        variant="icon"
                        size="xs"
                        aria-label={t('map.clearPinsAria')}
                        onClick={clearPins}
                      >
                        <Trash2 className="h-3 w-3 text-semantic-damage" />
                      </Button>
                    </Tooltip>
                  )}
                </div>

                <PropsPopover />

                <Tooltip content={t('map.toolWallTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'wall'}
                    aria-label={wallLabel}
                    onClick={() => setActiveTool(activeTool === 'wall' ? 'select' : 'wall')}
                  >
                    <ToyBrick className="h-3.5 w-3.5 text-semantic-save" />
                    <span className="sr-only">{wallLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolDoorTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'door'}
                    aria-label={doorLabel}
                    onClick={() => setActiveTool(activeTool === 'door' ? 'select' : 'door')}
                  >
                    <DoorClosed className="h-3.5 w-3.5 text-accent" />
                    <span className="sr-only">{doorLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolSecretTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'secret_door'}
                    aria-label={secretLabel}
                    onClick={() =>
                      setActiveTool(activeTool === 'secret_door' ? 'select' : 'secret_door')
                    }
                  >
                    <EyeOff className="h-3.5 w-3.5 text-semantic-magic" />
                    <span className="sr-only">{secretLabel}</span>
                  </Button>
                </Tooltip>

                <Tooltip content={t('map.toolWindowTip')}>
                  <Button
                    variant="icon"
                    size="sm"
                    active={activeTool === 'window'}
                    aria-label={windowLabel}
                    className="relative"
                    onClick={() => setActiveTool(activeTool === 'window' ? 'select' : 'window')}
                  >
                    <AppWindow className="h-3.5 w-3.5 text-semantic-save" />
                    <span className="sr-only">{windowLabel}</span>
                    {walls.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-muted leading-none">
                        {walls.length}
                      </span>
                    )}
                  </Button>
                </Tooltip>

                <div className="h-4 w-px bg-hairline mx-0.5" />

                {/* Dynamic Lighting & Fog of War */}
                <LightPopover getViewportCenter={getViewportCenter} />

                <Tooltip
                  content={isFogEnabled ? t('map.toolFogDisableTip') : t('map.toolFogEnableTip')}
                >
                  <Button
                    variant="icon"
                    size="sm"
                    active={isFogEnabled || activeTool === 'fog'}
                    aria-label={fogLabel}
                    onClick={() => {
                      if (!isFogEnabled) {
                        toggleFog();
                        setActiveTool('fog');
                      } else {
                        toggleFog();
                        if (activeTool === 'fog') setActiveTool('select');
                      }
                    }}
                  >
                    <CloudFog
                      className={`h-3.5 w-3.5 ${isFogEnabled ? 'text-semantic-magic' : ''}`}
                    />
                    <span className="sr-only">{fogLabel}</span>
                  </Button>
                </Tooltip>
              </>
            )}
          </Card>
        </div>

        {/* Top Responsive Row: Scene Director (Left) + Viewport, Grid & Environment Island (Right) */}
        <div className="pointer-events-none absolute top-2.5 inset-x-2.5 z-[var(--z-toolbar,30)] flex flex-wrap items-start justify-between gap-2">
          {topLeftSlot && (
            <div className="pointer-events-auto min-w-0 max-w-full">
              {topLeftSlot}
            </div>
          )}
          <Card
            variant="elevated"
            className="pointer-events-auto ml-auto flex items-center flex-wrap gap-1.5 px-2 py-1 text-xs select-none"
          >
          {isMasterView && (
            <>
              <WeatherPopover />

              <div className="h-4 w-px bg-hairline" />

              <Tooltip content={t('map.gridToggleTip')}>
                <Button
                  variant="ghost"
                  size="xs"
                  active={isGridVisible}
                  icon={<Grid className="h-3.5 w-3.5" />}
                  onClick={toggleGrid}
                >
                  <span className="hidden sm:inline">{t('map.gridBtn')}</span>
                </Button>
              </Tooltip>

              <div className="flex items-center gap-0.5 font-mono text-xs">
                <Button
                  variant="secondary"
                  size="xs"
                  className="w-6 px-0"
                  aria-label={t('map.gridDecreaseAria')}
                  onClick={() => setGridCellSize(gridCellSize - 5)}
                >
                  -
                </Button>
                <span className="text-[11px] text-secondary px-1 font-mono tabular-nums">
                  {gridCellSize}px
                </span>
                <Button
                  variant="secondary"
                  size="xs"
                  className="w-6 px-0"
                  aria-label={t('map.gridIncreaseAria')}
                  onClick={() => setGridCellSize(gridCellSize + 5)}
                >
                  +
                </Button>
              </div>

              <Tabs
                size="xs"
                variant="segmented"
                activeId={gridType}
                onChange={(id) => setGridType(id as GridType)}
                items={[
                  { id: 'square', label: t('map.gridSquare') },
                  { id: 'hex-pointy', label: t('map.gridHexV') },
                  { id: 'hex-flat', label: t('map.gridHexH') },
                ]}
              />

              <GridTexturesPopover />

              <div className="h-4 w-px bg-hairline" />
            </>
          )}

          {/* Zoom Controls */}
          <div className="flex items-center gap-0.5 font-mono text-xs">
            <Tooltip content={t('map.zoomOutTip')}>
              <Button
                variant="icon"
                size="xs"
                aria-label={t('map.zoomOutAria')}
                onClick={zoomOut}
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>

            <span className="text-[11px] text-accent font-semibold px-1 min-w-[38px] text-center tabular-nums">
              {Math.round(scale * 100)}%
            </span>

            <Tooltip content={t('map.zoomInTip')}>
              <Button
                variant="icon"
                size="xs"
                aria-label={t('map.zoomInAria')}
                onClick={zoomIn}
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>

            <Tooltip content={t('map.fitViewportTip')}>
              <Button
                variant="icon"
                size="xs"
                aria-label={t('map.fitViewportAria')}
                onClick={onFitToViewport}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>

            <Tooltip content={t('map.resetZoomTip')}>
              <Button
                variant="icon"
                size="xs"
                aria-label={t('map.resetZoomAria')}
                onClick={resetView}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </Tooltip>
          </div>

          {isMasterView && (
            <>
              <Tooltip content={t('map.playersSyncTip')}>
                <Button
                  variant="success"
                  size="xs"
                  icon={<Monitor className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const { panX, panY, scale: currentScale } = useMapStore.getState();
                    broadcastService.send({
                      type: 'SYNC_VIEWPORT',
                      payload: { panX, panY, scale: currentScale },
                    });
                  }}
                >
                  <span className="hidden sm:inline">{t('map.playersSync')}</span>
                </Button>
              </Tooltip>

              <div className="h-4 w-px bg-hairline" />

              <Tooltip content={t('map.mapGeneratorTip')}>
                <Button
                  variant="outline"
                  size="xs"
                  icon={<Wand2 className="h-3.5 w-3.5 text-accent" />}
                  onClick={openProceduralModal}
                >
                  <span>{t('map.mapGenerator')}</span>
                </Button>
              </Tooltip>

              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept="image/*,video/mp4,video/webm"
                className="hidden"
              />
            </>
          )}
        </Card>
        </div>
      </div>
    </MapToolbarTooltipSurface>
  );
}
