import React, { useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  CloudFog,
  DoorClosed,
  Eraser,
  Eye,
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
import {
  useMapStore,
  revokeBlobUrlIfUnused,
  calculateTvGridCellSize,
} from '../../store/mapStore';
import { useCombatStore } from '../../store/combatStore';
import { useTokenForgeStore } from '../../store/tokenForgeStore';
import { useTranslation } from '../../i18n';
import { broadcastService } from '../../services/broadcastService';
import { GridType } from '../../types/map';
import { Button, Card, Popover, Switch, Tabs, Tooltip } from '../ui';
import { MapToolbarTooltipSurface } from './MapToolbarTooltipSurface';
import { AoePopover, AOE_DAMAGE_COLORS, QUICK_PRESETS } from './toolbar/AoePopover';
import { LightPopover } from './toolbar/LightPopover';
import { WeatherPopover, WEATHER_OPTIONS } from './toolbar/WeatherPopover';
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
  const { t, language } = useTranslation();

  const scale = useMapStore((s) => s.scale);
  const gridCellSize = useMapStore((s) => s.gridCellSize);
  const isGridVisible = useMapStore((s) => s.isGridVisible);
  const gridType = useMapStore((s) => s.gridType);
  const activeTool = useMapStore((s) => s.activeTool);
  const imageUrl = useMapStore((s) => s.imageUrl);
  const drawingLines = useMapStore((s) => s.drawingLines);
  const pins = useMapStore((s) => s.pins);
  const walls = useMapStore((s) => s.walls);
  const isFogEnabled = useMapStore((s) => s.isFogEnabled);
  const mapTokens = useMapStore((s) => s.mapTokens);
  const isPlayerDisplayOpen = useMapStore((s) => s.isPlayerDisplayOpen);
  const isCurtainActive = useMapStore((s) => s.isCurtainActive);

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
  const setCurtainActive = useMapStore((s) => s.setCurtainActive);

  const [tvDiagonal, setTvDiagonal] = useState('55');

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
        const prevImageUrl = useMapStore.getState().imageUrl;
        setImageUrl(videoUrl, tempVideo.videoWidth || 1920, tempVideo.videoHeight || 1080, true);
        if (prevImageUrl && prevImageUrl !== videoUrl && prevImageUrl.startsWith('blob:')) {
          revokeBlobUrlIfUnused(prevImageUrl);
        }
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
            className="pointer-events-auto px-1.5 py-1 flex items-center flex-nowrap justify-center gap-0.5"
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
                  {imageUrl ? (
                    <Button
                      variant="icon"
                      size="sm"
                      aria-label={t('map.loadMap')}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span className="sr-only">{t('map.loadMap')}</span>
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="xs"
                      icon={<Upload className="h-3.5 w-3.5" />}
                      className="whitespace-nowrap shrink-0"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {t('map.loadMap')}
                    </Button>
                  )}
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

                {/* Tokens Group Popover */}
                <Popover
                  align="center"
                  placement="top"
                  panelClassName="w-56 p-1.5 space-y-0.5"
                  trigger={
                    <Tooltip content={addTokenLabel}>
                      <Button variant="icon" size="sm" aria-label={addTokenLabel} className="relative">
                        <Users className="h-3.5 w-3.5" />
                        <span className="sr-only">{addTokenLabel}</span>
                        {mapTokens.length > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-muted leading-none">
                            {mapTokens.length}
                          </span>
                        )}
                      </Button>
                    </Tooltip>
                  }
                >
                  {(close) => (
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Users className="h-3.5 w-3.5 text-muted" />}
                        className="w-full justify-start"
                        onClick={() => {
                          useCombatStore.getState().autoArrangeCombatantsOnMap();
                          close();
                        }}
                      >
                        {deployLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Plus className="h-3.5 w-3.5 text-muted" />}
                        className="w-full justify-start"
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
                          close();
                        }}
                      >
                        {addTokenLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<Sparkles className="h-3.5 w-3.5 text-muted" />}
                        className="w-full justify-start"
                        onClick={() => {
                          useTokenForgeStore.getState().openForge();
                          close();
                        }}
                      >
                        {forgeLabel}
                      </Button>
                    </div>
                  )}
                </Popover>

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

                {/* Paint & Pins Popover */}
                <Popover
                  align="center"
                  placement="top"
                  panelClassName="w-56 p-1.5 space-y-0.5"
                  trigger={
                    <Tooltip content={drawLabel}>
                      <Button
                        variant="icon"
                        size="sm"
                        active={
                          activeTool === 'draw' || activeTool === 'eraser' || activeTool === 'pin'
                        }
                        aria-label={drawLabel}
                        className="relative"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="sr-only">{drawLabel}</span>
                        {pins.length > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-muted leading-none">
                            {pins.length}
                          </span>
                        )}
                      </Button>
                    </Tooltip>
                  }
                >
                  {(close) => (
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'draw'}
                        icon={<Pencil className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          setActiveTool(activeTool === 'draw' ? 'select' : 'draw');
                          close();
                        }}
                      >
                        {drawLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'eraser'}
                        icon={<Eraser className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          setActiveTool(activeTool === 'eraser' ? 'select' : 'eraser');
                          close();
                        }}
                      >
                        {eraserLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={drawingLines.length === 0}
                        icon={<Undo2 className="h-3.5 w-3.5" />}
                        className="w-full justify-between"
                        onClick={() => undoLastDrawing()}
                      >
                        <span>{undoLabel}</span>
                        {drawingLines.length > 0 && (
                          <span className="font-mono text-[10px] text-muted">
                            {drawingLines.length}
                          </span>
                        )}
                      </Button>
                      <div className="border-t border-hairline my-0.5" />
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'pin'}
                        icon={<MapPin className="h-3.5 w-3.5" />}
                        className="w-full justify-between"
                        onClick={() => {
                          setActiveTool(activeTool === 'pin' ? 'select' : 'pin');
                          close();
                        }}
                      >
                        <span>{pinLabel}</span>
                        {pins.length > 0 && (
                          <span className="font-mono text-[10px] text-muted">{pins.length}</span>
                        )}
                      </Button>
                      {pins.length > 0 && (
                        <Button
                          variant="danger"
                          size="sm"
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          className="w-full justify-start"
                          onClick={() => {
                            clearPins();
                            close();
                          }}
                        >
                          {t('map.clearPinsAria')}
                        </Button>
                      )}
                    </div>
                  )}
                </Popover>

                <PropsPopover />

                {/* Walls & Fog Popover */}
                <Popover
                  align="center"
                  placement="top"
                  panelClassName="w-56 p-1.5 space-y-0.5"
                  trigger={
                    <Tooltip content={wallLabel}>
                      <Button
                        variant="icon"
                        size="sm"
                        active={
                          activeTool === 'wall' ||
                          activeTool === 'door' ||
                          activeTool === 'secret_door' ||
                          activeTool === 'window' ||
                          activeTool === 'fog' ||
                          isFogEnabled
                        }
                        aria-label={wallLabel}
                        className="relative"
                      >
                        <ToyBrick className="h-3.5 w-3.5" />
                        <span className="sr-only">{wallLabel}</span>
                        {walls.length > 0 && (
                          <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-muted leading-none">
                            {walls.length}
                          </span>
                        )}
                      </Button>
                    </Tooltip>
                  }
                >
                  {(close) => (
                    <div className="flex flex-col gap-0.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'wall'}
                        icon={<ToyBrick className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          setActiveTool(activeTool === 'wall' ? 'select' : 'wall');
                          close();
                        }}
                      >
                        {wallLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'door'}
                        icon={<DoorClosed className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          setActiveTool(activeTool === 'door' ? 'select' : 'door');
                          close();
                        }}
                      >
                        {doorLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'secret_door'}
                        icon={<EyeOff className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          setActiveTool(activeTool === 'secret_door' ? 'select' : 'secret_door');
                          close();
                        }}
                      >
                        {secretLabel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        active={activeTool === 'window'}
                        icon={<AppWindow className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          setActiveTool(activeTool === 'window' ? 'select' : 'window');
                          close();
                        }}
                      >
                        {windowLabel}
                      </Button>
                      <div className="border-t border-hairline my-0.5" />
                      <Button
                        variant="ghost"
                        size="sm"
                        active={isFogEnabled || activeTool === 'fog'}
                        icon={<CloudFog className="h-3.5 w-3.5" />}
                        className="w-full justify-start"
                        onClick={() => {
                          if (!isFogEnabled) {
                            toggleFog();
                            setActiveTool('fog');
                          } else {
                            toggleFog();
                            if (activeTool === 'fog') setActiveTool('select');
                          }
                          close();
                        }}
                      >
                        {fogLabel}
                      </Button>
                    </div>
                  )}
                </Popover>

                <LightPopover getViewportCenter={getViewportCenter} />
              </>
            )}
          </Card>
        </div>

        {/* Top Responsive Row: Scene Director (Left) + Viewport, Grid & Environment Island (Right) */}
        <div className="pointer-events-none absolute top-2.5 inset-x-2.5 z-[var(--z-toolbar,30)] flex flex-wrap items-center justify-center gap-2">
          {topLeftSlot && (
            <div className="pointer-events-auto min-w-0 max-w-full">
              {topLeftSlot}
            </div>
          )}
          <Card
            variant="elevated"
            className="pointer-events-auto flex items-center flex-wrap gap-1.5 px-2 py-1 text-xs select-none"
          >
          {isMasterView && (
            <>
              <WeatherPopover />

              <div className="h-4 w-px bg-hairline" />

              <Popover
                align="center"
                placement="bottom"
                panelClassName="w-60 p-3 space-y-3"
                trigger={
                  <Tooltip content={t('map.gridToggleTip')}>
                    <Button
                      variant="ghost"
                      size="xs"
                      active={isGridVisible}
                      icon={<Grid className="h-3.5 w-3.5" />}
                    >
                      <span className="hidden 2xl:inline">{t('map.gridBtn')}</span>
                    </Button>
                  </Tooltip>
                }
              >
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between border-b border-hairline pb-2">
                    <Switch
                      size="sm"
                      checked={isGridVisible}
                      onChange={toggleGrid}
                      label={t('map.showGridSwitch')}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-secondary">
                      {t('map.cellSizeLabel')}
                    </span>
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
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
                      {t('map.gridGeometryLabel')}
                    </span>
                    <Tabs
                      size="xs"
                      fullWidth
                      variant="segmented"
                      activeId={gridType}
                      onChange={(id) => setGridType(id as GridType)}
                      items={[
                        { id: 'square', label: t('map.gridSquare') },
                        { id: 'hex-pointy', label: t('map.gridHexV') },
                        { id: 'hex-flat', label: t('map.gridHexH') },
                      ]}
                    />
                  </div>

                  <div className="pt-2 border-t border-hairline flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-medium text-secondary whitespace-nowrap"
                      title={
                        language === 'en'
                          ? 'Calibrate 1 inch cell for flat TV tabletop play'
                          : 'Калибровка клетки 1 дюйм для игры на ТВ'
                      }
                    >
                      TV 1&quot;
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={10}
                        max={150}
                        step={1}
                        value={tvDiagonal}
                        onChange={(e) => setTvDiagonal(e.target.value)}
                        aria-label={
                          language === 'en'
                            ? 'TV diagonal in inches'
                            : 'Диагональ ТВ в дюймах'
                        }
                        className="w-12 h-7 px-1.5 rounded-sm bg-canvas border border-hairline text-primary font-mono text-[11px] tabular-nums text-right outline-none focus:border-border-accent"
                      />
                      <span className="text-[11px] text-muted font-mono">&quot;</span>
                      <Button
                        variant="secondary"
                        size="xs"
                        onClick={() => {
                          const diag = parseFloat(tvDiagonal);
                          if (!Number.isFinite(diag) || diag <= 0) return;
                          setGridCellSize(calculateTvGridCellSize(diag));
                        }}
                      >
                        {language === 'en' ? 'Set' : 'Задать'}
                      </Button>
                    </div>
                  </div>
                </div>
              </Popover>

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
              {isPlayerDisplayOpen && (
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
                      <span className="hidden 2xl:inline">{t('map.playersSync')}</span>
                    </Button>
                  </Tooltip>

                  <Tooltip
                    content={
                      isCurtainActive
                        ? language === 'en'
                          ? 'Reveal Player Display'
                          : 'Открыть экран игроков'
                        : language === 'en'
                        ? 'Hide map behind curtain'
                        : 'Скрыть карту занавесом'
                    }
                  >
                    <Button
                      variant="secondary"
                      size="xs"
                      active={isCurtainActive}
                      aria-label={
                        isCurtainActive
                          ? language === 'en'
                            ? 'Reveal Player Display'
                            : 'Открыть экран игроков'
                          : language === 'en'
                          ? 'Curtain'
                          : 'Занавес'
                      }
                      icon={
                        isCurtainActive ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )
                      }
                      onClick={() => setCurtainActive(!isCurtainActive)}
                    >
                      <span className="hidden 2xl:inline">
                        {isCurtainActive
                          ? language === 'en'
                            ? 'Reveal'
                            : 'Открыть'
                          : language === 'en'
                          ? 'Curtain'
                          : 'Занавес'}
                      </span>
                    </Button>
                  </Tooltip>
                </>
              )}

              <div className="h-4 w-px bg-hairline" />

              <Tooltip content={t('map.mapGeneratorTip')}>
                <Button
                  variant="outline"
                  size="xs"
                  icon={<Wand2 className="h-3.5 w-3.5 text-accent" />}
                  onClick={openProceduralModal}
                  className="whitespace-nowrap"
                >
                  <span className="hidden 2xl:inline">{t('map.mapGenerator')}</span>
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
