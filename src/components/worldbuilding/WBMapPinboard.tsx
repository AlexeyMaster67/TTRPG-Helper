import React, { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  ArrowLeft,
  Compass,
  Download,
  ExternalLink,
  FileCode2,
  Map as MapIcon,
  MapPin as MapPinIcon,
  Monitor,
  Plus,
  RotateCcw,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useTranslation } from '../../i18n';
import { useWBStore } from '../../store/wbStore';
import { useMapStore } from '../../store/mapStore';
import { useSceneStore } from '../../store/sceneStore';
import { broadcastService } from '../../services/broadcastService';
import { WBMapPin } from '../../types/wbmd';
import {
  AtlasBiome,
  AtlasData,
  createDefaultAtlasData,
  exportAtlasToSvg,
  GeneratedAtlasTerrain,
  renderAtlasToCanvas,
} from '../../engine/worldAtlasGenerator';
import { AtlasEditorTool, AtlasInspectorPanel } from './atlas/AtlasInspectorPanel';
import { Badge, Button, Card, EmptyState, Select } from '../ui';

export const WBMapPinboard: React.FC = () => {
  const { t } = useTranslation();
  const mapPins = useWBStore((s) => s.mapPins);
  const addMapPin = useWBStore((s) => s.addMapPin);
  const removeMapPin = useWBStore((s) => s.removeMapPin);
  const activeMapImage = useWBStore((s) => s.activeMapImage);
  const setActiveMapImage = useWBStore((s) => s.setActiveMapImage);
  const atlasMaps = useWBStore((s) => s.atlasMaps);
  const activeAtlasMapId = useWBStore((s) => s.activeAtlasMapId);
  const createAtlasMap = useWBStore((s) => s.createAtlasMap);
  const selectAtlasMap = useWBStore((s) => s.selectAtlasMap);
  const updateAtlasData = useWBStore((s) => s.updateAtlasData);
  const deleteAtlasMap = useWBStore((s) => s.deleteAtlasMap);
  const setViewMode = useWBStore((s) => s.setViewMode);
  const notes = useWBStore((s) => s.notes);
  const selectNote = useWBStore((s) => s.selectNote);
  const createNote = useWBStore((s) => s.createNote);

  const [zoom, setZoom] = useState(1);
  const [selectedPin, setSelectedPin] = useState<WBMapPin | null>(null);
  const [activeTool, setActiveTool] = useState<AtlasEditorTool>('pin');
  const [brushRadius, setBrushRadius] = useState(6);
  const [activeBiome, setActiveBiome] = useState<AtlasBiome>('forest');
  const [selectedStampId, setSelectedStampId] = useState('city');
  const [stampScale, setStampScale] = useState(1);
  const [stampRotation, setStampRotation] = useState(0);
  const [stampLabel, setStampLabel] = useState('');
  const [autoCreateNoteOnStamp, setAutoCreateNoteOnStamp] = useState(true);
  const [stampSpray, setStampSpray] = useState(false);
  const [labelText, setLabelText] = useState('');
  const [labelSize, setLabelSize] = useState<'region' | 'city' | 'sea'>('region');
  const [pendingSpline, setPendingSpline] = useState<Array<{ x: number; y: number }>>([]);
  const [isPainting, setIsPainting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastSprayPosRef = useRef<{ x: number; y: number } | null>(null);
  const terrainCacheRef = useRef<{ key: string; terrain: GeneratedAtlasTerrain } | null>(null);

  const activeMap = useMemo(
    () => atlasMaps.find((m) => m.id === activeAtlasMapId) ?? null,
    [atlasMaps, activeAtlasMapId]
  );

  const isAtlasMode = activeMap ? activeMap.mode === 'atlas' : false;
  const atlasData: AtlasData | null = activeMap?.mode === 'atlas'
    ? activeMap.atlasData ?? createDefaultAtlasData()
    : null;

  const visiblePins = useMemo(() => {
    if (!activeMap) return mapPins;
    return mapPins.filter((p) => !p.mapId || p.mapId === activeMap.id);
  }, [mapPins, activeMap]);

  const locationNotes = Object.values(notes).filter(
    (n) =>
      n.meta.type === 'location' ||
      n.id.toLowerCase().includes('локаци') ||
      n.id.toLowerCase().includes('location')
  );

  // Render Atlas Canvas whenever atlasData changes
  useEffect(() => {
    if (!isAtlasMode || !atlasData || !canvasRef.current) return;
    const terrainKey = JSON.stringify({
      config: atlasData.config,
      brushStrokes: atlasData.brushStrokes,
    });
    const cached =
      terrainCacheRef.current?.key === terrainKey
        ? terrainCacheRef.current.terrain
        : undefined;

    const terrain = renderAtlasToCanvas(canvasRef.current, atlasData, {
      isPlayerView: false,
      targetWidth: 1280,
      targetHeight: 800,
      terrainCache: cached,
    });
    terrainCacheRef.current = { key: terrainKey, terrain };
  }, [isAtlasMode, atlasData]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string | undefined;
      if (!result) return;
      if (!activeMap) {
        createAtlasMap(file.name.replace(/\.[^.]+$/, ''), 'world', 'image', result);
      } else {
        setActiveMapImage(result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getRelativePercent = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const applyBrushAt = (x: number, y: number) => {
    if (!activeMap || !isAtlasMode) return;
    if (activeTool === 'stamp' && stampSpray) {
      const last = lastSprayPosRef.current;
      if (last && Math.hypot(x - last.x, y - last.y) < 2.2) return;
      lastSprayPosRef.current = { x, y };
      const jx = Math.max(1, Math.min(99, x + (Math.random() - 0.5) * 2.4));
      const jy = Math.max(1, Math.min(99, y + (Math.random() - 0.5) * 2.4));
      const jScale = Number((stampScale * (0.85 + Math.random() * 0.3)).toFixed(2));
      updateAtlasData(activeMap.id, (prev) => ({
        ...prev,
        stamps: [
          ...prev.stamps,
          {
            id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            stampId: selectedStampId,
            x: jx,
            y: jy,
            scale: jScale,
            rotation: stampRotation,
          },
        ],
      }));
      return;
    }
    if (activeTool === 'land' || activeTool === 'water' || activeTool === 'biome') {
      updateAtlasData(activeMap.id, (prev) => ({
        ...prev,
        brushStrokes: [
          ...prev.brushStrokes,
          {
            id: `br_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            kind: activeTool,
            biome: activeTool === 'biome' ? activeBiome : undefined,
            x,
            y,
            radius: brushRadius,
          },
        ],
      }));
    } else if (activeTool === 'fog_hide' || activeTool === 'fog_reveal') {
      updateAtlasData(activeMap.id, (prev) => ({
        ...prev,
        fogStrokes: [
          ...prev.fogStrokes,
          {
            id: `fog_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            x,
            y,
            radius: brushRadius,
            mode: activeTool === 'fog_hide' ? 'hide' : 'reveal',
          },
        ],
      }));
    }
  };

  const handleSurfaceMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isAtlasMode) return;
    if (
      activeTool === 'land' ||
      activeTool === 'water' ||
      activeTool === 'biome' ||
      activeTool === 'fog_hide' ||
      activeTool === 'fog_reveal' ||
      (activeTool === 'stamp' && stampSpray)
    ) {
      setIsPainting(true);
      lastSprayPosRef.current = null;
      const { x, y } = getRelativePercent(e);
      applyBrushAt(x, y);
    }
  };

  const handleSurfaceMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isPainting || !isAtlasMode) return;
    const { x, y } = getRelativePercent(e);
    applyBrushAt(x, y);
  };

  const handleSurfaceMouseUp = () => {
    if (isPainting) setIsPainting(false);
    lastSprayPosRef.current = null;
  };

  const handleMapClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    const { x, y } = getRelativePercent(e);

    if (activeTool === 'pin' || !isAtlasMode) {
      if (activeTool !== 'pin') return;
      const available = locationNotes.length > 0 ? locationNotes : Object.values(notes);
      const chosen = available[0];
      const newPin: WBMapPin = {
        id: `pin-${Date.now()}`,
        mapId: activeMap?.id,
        noteId: chosen ? chosen.id : '',
        title: chosen ? chosen.title : t('wb.newPinDefault'),
        x,
        y,
        color: 'var(--semantic-heal)',
      };
      addMapPin(newPin);
      setSelectedPin(newPin);
      return;
    }

    if (!activeMap || !isAtlasMode) return;

    if (activeTool === 'river' || activeTool === 'road') {
      setPendingSpline((prev) => [...prev, { x, y }]);
      return;
    }

    if (activeTool === 'stamp') {
      if (stampSpray) return; // Handled on mousedown/mousemove spray stroke
      const resolvedLabel = stampLabel.trim();
      let createdNoteId: string | undefined;
      if (autoCreateNoteOnStamp && resolvedLabel) {
        createdNoteId = await createNote('', resolvedLabel, 'location');
        const autoPin: WBMapPin = {
          id: `pin-${Date.now()}`,
          mapId: activeMap.id,
          noteId: createdNoteId,
          title: resolvedLabel,
          x,
          y,
          color: 'var(--accent)',
        };
        addMapPin(autoPin);
      }

      updateAtlasData(activeMap.id, (prev) => ({
        ...prev,
        stamps: [
          ...prev.stamps,
          {
            id: `st_${Date.now()}`,
            stampId: selectedStampId,
            x,
            y,
            scale: stampScale,
            rotation: stampRotation,
            label: resolvedLabel || undefined,
            noteId: createdNoteId,
          },
        ],
      }));
      return;
    }

    if (activeTool === 'label') {
      const txt = labelText.trim();
      if (!txt) return;
      updateAtlasData(activeMap.id, (prev) => ({
        ...prev,
        labels: [
          ...prev.labels,
          {
            id: `lbl_${Date.now()}`,
            text: txt,
            x,
            y,
            size: labelSize,
          },
        ],
      }));
    }
  };

  const commitSpline = () => {
    if (!activeMap || pendingSpline.length < 2) return;
    const kind = activeTool === 'road' ? 'road' : 'river';
    updateAtlasData(activeMap.id, (prev) => ({
      ...prev,
      splines: [
        ...prev.splines,
        {
          id: `sp_${Date.now()}`,
          kind,
          points: pendingSpline,
        },
      ],
    }));
    setPendingSpline([]);
  };

  const renderExportDataUrl = (isPlayerView: boolean): string | null => {
    if (isAtlasMode && atlasData) {
      const offscreen = document.createElement('canvas');
      renderAtlasToCanvas(offscreen, atlasData, {
        isPlayerView,
        targetWidth: atlasData.config.width,
        targetHeight: atlasData.config.height,
      });
      return offscreen.toDataURL('image/png');
    }
    return activeMap?.imageUrl ?? activeMapImage ?? null;
  };

  const handleExportPng = () => {
    const url = renderExportDataUrl(false);
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeMap?.name || 'world-atlas').replace(/\s+/g, '_')}.png`;
    a.click();
  };

  const handleExportSvg = () => {
    if (!atlasData) return;
    const svg = exportAtlasToSvg(atlasData);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(activeMap?.name || 'world-atlas').replace(/\s+/g, '_')}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSendToPlayerDisplay = () => {
    const url = renderExportDataUrl(true);
    if (!url) return;
    broadcastService.send({
      type: 'BROADCAST_HANDOUT',
      payload: {
        id: `atlas_handout_${Date.now()}`,
        title: activeMap?.name || t('wb.atlasMapDefaultName'),
        content: '',
        imageUrl: url,
        type: 'map',
        timestamp: Date.now(),
      },
    });
  };

  const handleOpenInBattlemap = () => {
    const url = renderExportDataUrl(false);
    if (!url) return;
    const w = atlasData?.config.width ?? 1920;
    const h = atlasData?.config.height ?? 1200;
    const sceneName = activeMap?.name || t('wb.atlasMapDefaultName');
    const sceneStore = useSceneStore.getState();
    const mapStore = useMapStore.getState();
    const newId = sceneStore.createScene(sceneName, url, false);
    sceneStore.updateScene(newId, {
      imageUrl: url,
      imageWidth: w,
      imageHeight: h,
      folder: 'Wilderness',
    });
    sceneStore.switchScene(newId);
    mapStore.setImageUrl(url, w, h);
    window.dispatchEvent(new CustomEvent('ttrpg:switch-tab', { detail: 'map' }));
  };

  const noteOptions = [
    { value: '', label: t('wb.selectNotePrompt') },
    ...Object.values(notes).map((n) => ({
      value: n.id,
      label: n.title,
    })),
  ];

  const mapOptions = atlasMaps.map((m) => ({
    value: m.id,
    label: `${m.name} (${m.mode === 'atlas' ? 'Atlas' : 'IMG'})`,
  }));

  const hasRenderableMap = isAtlasMode ? Boolean(atlasData) : Boolean(activeMap?.imageUrl || activeMapImage);

  return (
    <div className="relative w-full h-full bg-canvas flex flex-col select-none overflow-hidden">
      {/* Top Toolbar */}
      <div className="p-2 border-b border-hairline bg-surface flex flex-wrap items-center justify-between z-[var(--z-sticky,20)] gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="secondary"
            size="xs"
            onClick={() => setViewMode('workspace')}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
          >
            <span>{t('wb.backToNotes')}</span>
          </Button>

          <div className="w-px h-4 bg-hairline mx-0.5" />

          {atlasMaps.length > 0 && (
            <div className="w-44">
              <Select
                value={activeMap?.id ?? ''}
                options={mapOptions}
                onChange={(e) => selectAtlasMap(e.target.value)}
              />
            </div>
          )}

          <Button
            variant="primary"
            size="xs"
            onClick={() =>
              createAtlasMap(
                `${t('wb.atlasMapDefaultName')} ${atlasMaps.length + 1}`,
                'world',
                'atlas'
              )
            }
            icon={<Sparkles className="w-3.5 h-3.5" />}
          >
            <span>{t('wb.atlasNewButton')}</span>
          </Button>

          <Button
            variant="secondary"
            size="xs"
            onClick={() => fileInputRef.current?.click()}
            icon={<Upload className="w-3.5 h-3.5" />}
          >
            <span>{hasRenderableMap ? t('wb.changeMap') : t('wb.selectMapImage')}</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {activeMap && (
            <Button
              variant="icon"
              size="xs"
              onClick={() => deleteAtlasMap(activeMap.id)}
              title={t('wb.atlasDeleteMap')}
              aria-label={t('wb.atlasDeleteMap')}
              className="text-semantic-damage"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasRenderableMap && (
            <>
              <Button
                variant="secondary"
                size="xs"
                onClick={handleExportPng}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                <span>PNG</span>
              </Button>
              {isAtlasMode && (
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={handleExportSvg}
                  icon={<FileCode2 className="w-3.5 h-3.5" />}
                >
                  <span>SVG</span>
                </Button>
              )}
              <Button
                variant="secondary"
                size="xs"
                onClick={handleSendToPlayerDisplay}
                icon={<Monitor className="w-3.5 h-3.5" />}
              >
                <span>{t('wb.atlasSendToPlayers')}</span>
              </Button>
              <Button
                variant="secondary"
                size="xs"
                onClick={handleOpenInBattlemap}
                icon={<Swords className="w-3.5 h-3.5" />}
              >
                <span>{t('wb.atlasOpenInBattlemap')}</span>
              </Button>
            </>
          )}

          <div className="w-px h-4 bg-hairline mx-0.5" />

          <Button
            variant="icon"
            size="xs"
            onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
            title={t('wb.zoomIn')}
            aria-label={t('wb.zoomIn')}
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Badge variant="neutral" className="tabular-nums">
            {Math.round(zoom * 100)}%
          </Badge>
          <Button
            variant="icon"
            size="xs"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.2))}
            title={t('wb.zoomOut')}
            aria-label={t('wb.zoomOut')}
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <Button
            variant="icon"
            size="xs"
            onClick={() => setZoom(1)}
            title={t('wb.resetZoom')}
            aria-label={t('wb.resetZoom')}
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Main Split: Atlas Inspector + Map Viewport */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {isAtlasMode && atlasData && activeMap && (
          <AtlasInspectorPanel
            atlasData={atlasData}
            activeTool={activeTool}
            onToolChange={(tool) => {
              setPendingSpline([]);
              setActiveTool(tool);
            }}
            brushRadius={brushRadius}
            onBrushRadiusChange={setBrushRadius}
            activeBiome={activeBiome}
            onActiveBiomeChange={setActiveBiome}
            selectedStampId={selectedStampId}
            onSelectStampId={setSelectedStampId}
            stampScale={stampScale}
            onStampScaleChange={setStampScale}
            stampRotation={stampRotation}
            onStampRotationChange={setStampRotation}
            stampLabel={stampLabel}
            onStampLabelChange={setStampLabel}
            stampSpray={stampSpray}
            onStampSprayChange={setStampSpray}
            autoCreateNoteOnStamp={autoCreateNoteOnStamp}
            onAutoCreateNoteOnStampChange={setAutoCreateNoteOnStamp}
            labelText={labelText}
            onLabelTextChange={setLabelText}
            labelSize={labelSize}
            onLabelSizeChange={setLabelSize}
            pendingSplineCount={pendingSpline.length}
            onFinishSpline={commitSpline}
            onCancelSpline={() => setPendingSpline([])}
            onUpdateConfig={(updates) =>
              updateAtlasData(activeMap.id, (prev) => ({
                ...prev,
                config: { ...prev.config, ...updates },
              }))
            }
            onToggleFogDefault={(hidden) =>
              updateAtlasData(activeMap.id, (prev) => ({
                ...prev,
                fogDefaultHidden: hidden,
              }))
            }
            onClearFog={() =>
              updateAtlasData(activeMap.id, (prev) => ({
                ...prev,
                fogDefaultHidden: false,
                fogStrokes: [],
              }))
            }
            onResetEdits={() =>
              updateAtlasData(activeMap.id, (prev) => ({
                ...prev,
                brushStrokes: [],
                splines: [],
                stamps: [],
                labels: [],
                fogStrokes: [],
                fogDefaultHidden: false,
              }))
            }
          />
        )}

        {/* Map Content Viewport */}
        <div
          className="flex-1 relative overflow-auto flex items-center justify-center p-4"
          onMouseUp={handleSurfaceMouseUp}
          onMouseLeave={handleSurfaceMouseUp}
        >
          {hasRenderableMap ? (
            <div
              onClick={handleMapClick}
              onMouseDown={handleSurfaceMouseDown}
              onMouseMove={handleSurfaceMouseMove}
              onDoubleClick={() => {
                if (activeTool === 'river' || activeTool === 'road') commitSpline();
              }}
              className={clsx(
                'relative max-w-full max-h-full transition-transform duration-100',
                activeTool === 'pan' ? 'cursor-grab' : 'cursor-crosshair'
              )}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            >
              {isAtlasMode ? (
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[75vh] w-auto h-auto rounded-md shadow-panel border border-hairline block"
                />
              ) : (
                <img
                  src={activeMap?.imageUrl || activeMapImage || ''}
                  alt={t('wb.mapImageAlt')}
                  className="max-w-none rounded-md shadow-panel border border-hairline"
                />
              )}

              {/* Pending Spline Preview Overlay */}
              {pendingSpline.length > 0 && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  <polyline
                    points={pendingSpline.map((p) => `${p.x},${p.y}`).join(' ')}
                    fill="none"
                    stroke={activeTool === 'river' ? '#38bdf8' : '#d4af37'}
                    strokeWidth="0.6"
                    strokeDasharray={activeTool === 'road' ? '1.2 1' : undefined}
                  />
                </svg>
              )}

              {/* Render Pins */}
              {visiblePins.map((pin) => (
                <div
                  key={pin.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPin(pin);
                  }}
                  className="absolute -translate-x-1/2 -translate-y-full cursor-pointer group hover:scale-110 transition-transform"
                  style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                >
                  <div className="relative flex flex-col items-center">
                    <div className="px-1.5 py-0.5 rounded-sm bg-canvas/90 text-[10px] font-semibold text-primary border border-border-strong shadow-sm whitespace-nowrap mb-0.5">
                      {pin.title}
                    </div>
                    <MapPinIcon className="w-5 h-5 text-semantic-heal fill-semantic-heal/25" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Card variant="subtle" className="border-dashed max-w-lg w-full">
              <EmptyState
                icon={<Compass className="w-6 h-6 text-accent" />}
                title={t('wb.noMapUploaded')}
                description={t('wb.uploadMapPrompt')}
                action={
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() =>
                        createAtlasMap(t('wb.atlasMapDefaultName'), 'world', 'atlas')
                      }
                      icon={<MapIcon className="w-4 h-4" />}
                    >
                      <span>{t('wb.atlasCreateFirst')}</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      icon={<Upload className="w-4 h-4" />}
                    >
                      <span>{t('wb.selectMapImage')}</span>
                    </Button>
                  </div>
                }
              />
            </Card>
          )}
        </div>
      </div>

      {/* Selected Pin Card */}
      {selectedPin && (
        <Card
          variant="elevated"
          className="absolute right-4 bottom-4 z-[var(--z-toolbar,30)] w-80 p-3"
        >
          <div className="flex items-center justify-between border-b border-hairline pb-2 mb-2.5 gap-2">
            <div className="flex items-center gap-2 font-semibold text-xs text-primary min-w-0">
              <MapPinIcon className="w-4 h-4 text-semantic-heal shrink-0" />
              <span className="truncate">{selectedPin.title}</span>
            </div>
            <Button
              variant="icon"
              size="xs"
              onClick={() => {
                removeMapPin(selectedPin.id);
                setSelectedPin(null);
              }}
              className="text-semantic-damage hover:text-semantic-damage shrink-0"
              title={t('wb.deletePin')}
              aria-label={t('wb.deletePin')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="space-y-1.5 mb-3 text-xs">
            <label className="text-[11px] text-muted block">{t('wb.linkedNoteLabel')}</label>
            <Select
              value={selectedPin.noteId}
              options={noteOptions}
              onChange={(e) => {
                const note = notes[e.target.value];
                const updatedPin = {
                  ...selectedPin,
                  noteId: e.target.value,
                  title: note ? note.title : selectedPin.title,
                };
                setSelectedPin(updatedPin);
                addMapPin(updatedPin);
              }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Button
              variant="success"
              size="xs"
              onClick={() => {
                if (selectedPin.noteId) {
                  selectNote(selectedPin.noteId);
                  setViewMode('workspace');
                }
              }}
              disabled={!selectedPin.noteId}
              className="w-full whitespace-nowrap"
              icon={<ExternalLink className="w-3.5 h-3.5" />}
            >
              <span>{t('wb.openNote')}</span>
            </Button>
            <div className="flex items-center gap-1.5">
              <Button
                variant="primary"
                size="xs"
                onClick={async () => {
                  const newId = await createNote('', selectedPin.title, 'location');
                  const updated = { ...selectedPin, noteId: newId };
                  setSelectedPin(updated);
                  addMapPin(updated);
                }}
                icon={<Plus className="w-3.5 h-3.5" />}
                title={t('wb.atlasCreateLinkedNote')}
                className="flex-1 whitespace-nowrap"
              >
                <span>{t('wb.atlasNewNoteShort')}</span>
              </Button>
              <Button
                variant="secondary"
                size="xs"
                onClick={() => setSelectedPin(null)}
                className="whitespace-nowrap"
              >
                {t('wb.cancel')}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
