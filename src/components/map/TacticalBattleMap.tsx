import React, { useState, useRef, useMemo } from 'react';
import clsx from 'clsx';
import { Stage } from 'react-konva';
import {
  Crosshair,
  Grid,
  HelpCircle,
  Map as MapIcon,
  MapPin as MapPinIcon,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useMapStore } from '../../store/mapStore';
import { useCombatStore } from '../../store/combatStore';
import { useTranslation } from '../../i18n';
import { cleanRussianText } from '../../utils/textUtils';
import { Badge, Button, Card, EmptyState, Modal } from '../ui';

import { MapToolbar } from './MapToolbar';
import { SceneDirectorBar } from './SceneDirectorBar';
import { WeatherOverlay } from './WeatherOverlay';
import { TokenQuickActions } from './TokenQuickActions';

import { useBackgroundMedia } from './hooks/useKonvaImage';
import { useMapMediaUpload } from './hooks/useMapMediaUpload';
import { useMapKeyboardShortcuts } from './hooks/useMapKeyboardShortcuts';
import { useMapStageInteractions } from './hooks/useMapStageInteractions';

import { BackgroundGridLayer } from './layers/BackgroundGridLayer';
import { WallsLayer } from './layers/WallsLayer';
import { PinsLayer } from './layers/PinsLayer';
import { PropsLayer } from './layers/PropsLayer';
import { AoeLayer } from './layers/AoeLayer';
import { DrawingLayer } from './layers/DrawingLayer';
import { TokensLayer } from './layers/TokensLayer';
import { LightingLayer } from './layers/LightingLayer';
import { FogOfWarLayer } from './layers/FogOfWarLayer';
import { RulerLayer } from './layers/RulerLayer';

import { PinInspector } from './inspectors/PinInspector';
import { PropInspector } from './inspectors/PropInspector';
import { WallInspector } from './inspectors/WallInspector';
import { LightInspector } from './inspectors/LightInspector';

export {
  findWallSnapPoint,
  checkLineIntersection,
  snapToHexPointy,
  snapToHexFlat,
  getHexPoints,
} from '../../utils/mapGeometry';

export {
  getTokenScale,
  snapRulerPoint,
  calculateRulerMetrics,
  getCoveredCells,
} from './utils/rulerMath';

export { StandaloneTokenNode } from './layers/TokensLayer';

interface TacticalBattleMapProps {
  isMasterView?: boolean;
}

export function TacticalBattleMap({ isMasterView = true }: TacticalBattleMapProps) {
  const { t, language } = useTranslation();

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<any>(null);
  const emptyMapFileInputRef = useRef<HTMLInputElement>(null);

  const [isDismissEmptyPrompt, setIsDismissEmptyPrompt] = useState(false);
  const [showShortcutHints, setShowShortcutHints] = useState(false);
  const [hoveredInfo, setHoveredInfo] = useState<{
    combatant: any;
    screenX: number;
    screenY: number;
  } | null>(null);

  // Map Store selectors
  const imageUrl = useMapStore((s) => s.imageUrl);
  const imageWidth = useMapStore((s) => s.imageWidth);
  const imageHeight = useMapStore((s) => s.imageHeight);
  const scale = useMapStore((s) => s.scale);
  const panX = useMapStore((s) => s.panX);
  const panY = useMapStore((s) => s.panY);
  const gridCellSize = useMapStore((s) => s.gridCellSize);
  const isGridVisible = useMapStore((s) => s.isGridVisible);
  const gridType = useMapStore((s) => s.gridType);
  const isVideoMap = useMapStore((s) => s.isVideoMap);
  const backgroundTexture = useMapStore((s) => s.backgroundTexture);
  const setBackgroundTexture = useMapStore((s) => s.setBackgroundTexture);
  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const aoeTemplates = useMapStore((s) => s.aoeTemplates);
  const selectedAoeId = useMapStore((s) => s.selectedAoeId);
  const setSelectedAoeId = useMapStore((s) => s.setSelectedAoeId);
  const updateAoeTemplate = useMapStore((s) => s.updateAoeTemplate);
  const removeAoeTemplate = useMapStore((s) => s.removeAoeTemplate);
  const pendingAoe = useMapStore((s) => s.pendingAoe);
  const setPendingAoe = useMapStore((s) => s.setPendingAoe);
  const storeRuler = useMapStore((s) => s.ruler);
  const setPan = useMapStore((s) => s.setPan);
  const fitToViewport = useMapStore((s) => s.fitToViewport);
  const drawingLines = useMapStore((s) => s.drawingLines);
  const isWhiteBackground = useMapStore((s) => s.isWhiteBackground);
  const weatherEffect = useMapStore((s) => s.weatherEffect);
  const pins = useMapStore((s) => s.pins);
  const selectedPinId = useMapStore((s) => s.selectedPinId);
  const setSelectedPinId = useMapStore((s) => s.setSelectedPinId);
  const updatePin = useMapStore((s) => s.updatePin);
  const removePin = useMapStore((s) => s.removePin);
  const walls = useMapStore((s) => s.walls);
  const selectedWallId = useMapStore((s) => s.selectedWallId);
  const setSelectedWallId = useMapStore((s) => s.setSelectedWallId);
  const updateWall = useMapStore((s) => s.updateWall);
  const removeWall = useMapStore((s) => s.removeWall);
  const toggleDoor = useMapStore((s) => s.toggleDoor);
  const toggleLockDoor = useMapStore((s) => s.toggleLockDoor);
  const setDoorState = useMapStore((s) => s.setDoorState);
  const isFogEnabled = useMapStore((s) => s.isFogEnabled);
  const fogShapes = useMapStore((s) => s.fogShapes);
  const fogBrushSize = useMapStore((s) => s.fogBrushSize);
  const fogToolMode = useMapStore((s) => s.fogToolMode);
  const fogShapeType = useMapStore((s) => s.fogShapeType);
  const mapTokens = useMapStore((s) => s.mapTokens);
  const selectedMapTokenId = useMapStore((s) => s.selectedMapTokenId);
  const setSelectedMapTokenId = useMapStore((s) => s.setSelectedMapTokenId);
  const updateMapToken = useMapStore((s) => s.updateMapToken);
  const lights = useMapStore((s) => s.lights);
  const isLightingEnabled = useMapStore((s) => s.isLightingEnabled);
  const ambientDarkness = useMapStore((s) => s.ambientDarkness);
  const selectedLightId = useMapStore((s) => s.selectedLightId);
  const activeLightPresetId = useMapStore((s) => s.activeLightPresetId);
  const updateLight = useMapStore((s) => s.updateLight);
  const removeLight = useMapStore((s) => s.removeLight);
  const setSelectedLightId = useMapStore((s) => s.setSelectedLightId);
  const syncTokenAttachedLights = useMapStore((s) => s.syncTokenAttachedLights);
  const propsList = useMapStore((s) => s.props);
  const selectedPropId = useMapStore((s) => s.selectedPropId);
  const setSelectedPropId = useMapStore((s) => s.setSelectedPropId);
  const updateProp = useMapStore((s) => s.updateProp);
  const removeProp = useMapStore((s) => s.removeProp);

  // Combat Store selectors
  const combatants = useCombatStore((s) => s.combatants);
  const activeCombatantId = useCombatStore((s) => s.activeCombatantId);
  const inspectedCombatantId = useCombatStore((s) => s.inspectedCombatantId);
  const setInspectedCombatantId = useCombatStore((s) => s.setInspectedCombatantId);
  const updateCombatantPosition = useCombatStore((s) => s.updateCombatantPosition);
  const openTargetedAttack = useCombatStore((s) => s.openTargetedAttack);
  const currentTargetId = useCombatStore((s) => s.currentTargetId);
  const toggleCurrentTargetId = useCombatStore((s) => s.toggleCurrentTargetId);
  const isTargetingMode = useCombatStore((s) => s.isTargetingMode);
  const pendingAttackAction = useCombatStore((s) => s.pendingAttackAction);
  const pendingAttackerId = useCombatStore((s) => s.pendingAttackerId);
  const executeTargetedStrike = useCombatStore((s) => s.executeTargetedStrike);
  const cancelTargetingMode = useCombatStore((s) => s.cancelTargetingMode);

  // Selected entity lookups
  const selectedCombatant = useMemo(
    () => combatants.find((c) => c.id === inspectedCombatantId) || null,
    [combatants, inspectedCombatantId]
  );
  const selectedStandaloneToken = useMemo(
    () => mapTokens.find((tok) => tok.id === selectedMapTokenId) || null,
    [mapTokens, selectedMapTokenId]
  );
  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) || null,
    [pins, selectedPinId]
  );
  const selectedWall = useMemo(
    () => walls.find((w) => w.id === selectedWallId) || null,
    [walls, selectedWallId]
  );
  const selectedLight = useMemo(
    () => lights.find((l) => l.id === selectedLightId) || null,
    [lights, selectedLightId]
  );

  // Background media & upload lifecycle
  const { bgImage, textureImage, videoElement, videoLoaded } = useBackgroundMedia(
    imageUrl,
    isVideoMap,
    backgroundTexture
  );

  const {
    isDraggingFile,
    dragDropTarget,
    setDragDropTarget,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleUseAsMap,
    handleCreateToken,
    handleCreateStandaloneToken,
  } = useMapMediaUpload(stageRef);

  const isSpacePressedDummyRef = useRef(false);
  const stageState = useMapStageInteractions({
    isMasterView,
    containerRef,
    stageRef,
    isSpacePressedRef: isSpacePressedDummyRef,
  });

  const { isSpaceDown, isSpacePressedRef } = useMapKeyboardShortcuts({
    isMasterView,
    hoveredCombatant: hoveredInfo?.combatant || null,
    drawingWall: stageState.drawingWall,
    setDrawingWall: stageState.setDrawingWall,
    setSnapIndicator: stageState.setSnapIndicator,
    currentFogStroke: stageState.currentFogStroke,
    setCurrentFogStroke: stageState.setCurrentFogStroke,
    isFogDrawingRef: stageState.isFogDrawingRef,
    setRulerStart: stageState.setRulerStart,
    setRulerCurrent: stageState.setRulerCurrent,
  });
  isSpacePressedDummyRef.current = isSpacePressedRef.current;

  const handleEmptyMapFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleUseAsMap(file);
    }
    e.target.value = '';
  };

  const handleFit = () => {
    fitToViewport(stageState.containerSize.width, stageState.containerSize.height);
  };

  const canvasCursorClass = stageState.isMiddlePanning
    ? 'cursor-grabbing'
    : isTargetingMode
    ? 'cursor-crosshair'
    : pendingAoe
    ? 'cursor-cell'
    : activeTool === 'draw'
    ? 'cursor-crosshair'
    : activeTool === 'eraser'
    ? 'cursor-cell'
    : activeTool === 'pin' || activeTool === 'light'
    ? 'cursor-pointer'
    : activeTool === 'wall' ||
      activeTool === 'door' ||
      activeTool === 'secret_door' ||
      activeTool === 'window' ||
      activeTool === 'fog'
    ? 'cursor-crosshair'
    : !isMasterView || activeTool === 'pan' || isSpaceDown
    ? 'cursor-grab active:cursor-grabbing'
    : 'cursor-default';

  return (
    <div
      data-map-viewport
      className={clsx(
        'w-full h-full overflow-hidden select-none relative',
        isWhiteBackground ? 'bg-white' : 'bg-canvas'
      )}
    >
      {/* Floating Top Bar (Scene Director + Viewport/Grid) & 2-Level Bottom-Center Dock */}
      <div className="absolute inset-0 pointer-events-none z-[var(--z-toolbar,30)]">
        <MapToolbar
          onFitToViewport={handleFit}
          isMasterView={isMasterView}
          viewportSize={stageState.containerSize}
          topLeftSlot={isMasterView ? <SceneDirectorBar /> : undefined}
        />
      </div>

      {/* Main Canvas Container */}
      <div
        ref={containerRef}
        onPointerDownCapture={(event) => {
          if (event.button !== 1) return;
          event.preventDefault();
          event.stopPropagation();
          const state = useMapStore.getState();
          stageState.middlePanRef.current = {
            x: event.clientX,
            y: event.clientY,
            panX: state.panX,
            panY: state.panY,
          };
          stageState.setIsMiddlePanning(true);
        }}
        onMouseDownCapture={(event) => {
          if (event.button === 1) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
        onAuxClick={(event) => {
          if (event.button === 1) event.preventDefault();
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={clsx('w-full h-full absolute inset-0 overflow-hidden', canvasCursorClass)}
      >
        {/* Empty State Prompt when no map/surface is active */}
        {!imageUrl &&
          (!backgroundTexture || backgroundTexture === 'none') &&
          !isDismissEmptyPrompt &&
          !selectedCombatant &&
          !selectedStandaloneToken &&
          isMasterView && (
            <div className="absolute inset-0 z-[var(--z-sticky,20)] flex flex-col items-center justify-center p-6 pt-16 pb-20 pointer-events-none">
              <Card
                variant="elevated"
                className="max-w-md w-full p-5 pointer-events-auto relative flex flex-col items-center gap-3"
              >
                <div className="absolute top-3 right-3">
                  <Button
                    variant="icon"
                    size="xs"
                    onClick={() => setIsDismissEmptyPrompt(true)}
                    aria-label={t('map.closeBlankGridTip')}
                    title={t('map.closeBlankGridTip')}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <EmptyState
                  compact
                  icon={<Upload className="w-5 h-5 text-accent" />}
                  title={t('map.emptyTitle')}
                  description={t('map.emptyDesc')}
                  action={
                    <>
                      <Button
                        variant="primary"
                        size="sm"
                        icon={<Upload className="w-3.5 h-3.5" />}
                        onClick={() => emptyMapFileInputRef.current?.click()}
                      >
                        {t('map.loadFromDevice')}
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Grid className="w-3.5 h-3.5" />}
                        onClick={() => setIsDismissEmptyPrompt(true)}
                      >
                        {t('map.blankGrid')}
                      </Button>
                    </>
                  }
                />

                <div className="w-full pt-3 border-t border-hairline flex flex-col items-center gap-2">
                  <span className="text-[11px] font-medium text-muted">
                    {t('map.chooseSurface')}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
                    {(
                      [
                        { id: 'grass', label: t('map.surfaceGrass') },
                        { id: 'water', label: t('map.surfaceWater') },
                        { id: 'wood', label: t('map.surfaceWood') },
                        { id: 'stone', label: t('map.surfaceStone') },
                      ] as const
                    ).map((surface) => (
                      <Button
                        key={surface.id}
                        variant="secondary"
                        size="xs"
                        onClick={() => {
                          setBackgroundTexture(surface.id);
                          setIsDismissEmptyPrompt(true);
                        }}
                      >
                        {surface.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <span className="text-[11px] text-dim font-mono">
                  PNG, JPG, WEBP, MP4, WEBM
                </span>

                <input
                  type="file"
                  ref={emptyMapFileInputRef}
                  onChange={handleEmptyMapFileChange}
                  accept="image/*,video/mp4,video/webm"
                  className="hidden"
                />
              </Card>
            </div>
          )}

        <Stage
          ref={stageRef}
          width={Math.max(1, stageState.containerSize.width)}
          height={Math.max(1, stageState.containerSize.height)}
          scaleX={scale}
          scaleY={scale}
          x={panX}
          y={panY}
          draggable={!isMasterView || activeTool === 'pan' || isSpaceDown}
          onWheel={stageState.handleWheel}
          onMouseDown={stageState.handleMouseDown}
          onMouseMove={stageState.handleMouseMove}
          onMouseUp={stageState.handleMouseUp}
          onDblClick={() => {
            if (stageState.drawingWall) {
              stageState.setDrawingWall(null);
              stageState.setSnapIndicator(null);
            }
          }}
          onContextMenu={(e) => {
            e.evt.preventDefault();
            if (stageState.drawingWall) {
              stageState.setDrawingWall(null);
              stageState.setSnapIndicator(null);
            }
            if (pendingAoe) {
              setPendingAoe(null);
              setActiveTool('select');
            }
            if (isTargetingMode) {
              cancelTargetingMode();
            }
          }}
          onClick={(e) => {
            if (e.target === stageRef.current) {
              if (selectedAoeId) setSelectedAoeId(null);
              if (inspectedCombatantId) setInspectedCombatantId(null);
              if (selectedPinId) setSelectedPinId(null);
              if (selectedWallId) setSelectedWallId(null);
              if (selectedMapTokenId) setSelectedMapTokenId(null);
              if (selectedLightId) setSelectedLightId(null);
            }
          }}
          onDragEnd={(e) => {
            if (e.target === stageRef.current) {
              setPan(e.target.x(), e.target.y());
            }
          }}
        >
          <BackgroundGridLayer
            containerSize={stageState.containerSize}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            imageUrl={imageUrl}
            bgImage={bgImage}
            textureImage={textureImage}
            backgroundTexture={backgroundTexture}
            isVideoMap={isVideoMap}
            videoElement={videoElement}
            videoLoaded={videoLoaded}
            isWhiteBackground={isWhiteBackground}
            isGridVisible={isGridVisible}
            gridCellSize={gridCellSize}
            gridType={gridType}
          />

          <WallsLayer
            walls={walls}
            isMasterView={isMasterView}
            selectedWallId={selectedWallId}
            activeTool={activeTool}
            drawingWall={stageState.drawingWall}
            snapIndicator={stageState.snapIndicator}
            onSelectWall={setSelectedWallId}
            onToggleDoor={toggleDoor}
            onToggleLockDoor={toggleLockDoor}
          />

          <PinsLayer
            pins={pins}
            isMasterView={isMasterView}
            selectedPinId={selectedPinId}
            activeTool={activeTool}
            onSelectPin={setSelectedPinId}
            onUpdatePin={updatePin}
          />

          <PropsLayer
            propsList={propsList}
            isMasterView={isMasterView}
            activeTool={activeTool}
            selectedPropId={selectedPropId}
            onSelectProp={setSelectedPropId}
            onUpdateProp={updateProp}
          />

          <AoeLayer
            aoeTemplates={aoeTemplates}
            aoeTargetMap={stageState.aoeTargetMap}
            selectedAoeId={selectedAoeId}
            pendingAoe={pendingAoe}
            pointerPos={stageState.pointerPos}
            gridCellSize={gridCellSize}
            isMasterView={isMasterView}
            onSelectAoe={setSelectedAoeId}
            onUpdateAoe={updateAoeTemplate}
            onRemoveAoe={removeAoeTemplate}
          />

          <DrawingLayer drawingLines={drawingLines} />

          <TokensLayer
            mapTokens={mapTokens}
            combatants={combatants}
            gridCellSize={gridCellSize}
            gridType={gridType}
            walls={walls}
            isMasterView={isMasterView}
            activeTool={activeTool}
            selectedMapTokenId={selectedMapTokenId}
            inspectedCombatantId={inspectedCombatantId}
            activeCombatantId={activeCombatantId}
            currentTargetId={currentTargetId}
            isTargetingMode={isTargetingMode}
            pendingAttackerId={pendingAttackerId}
            pendingAttackAction={pendingAttackAction}
            onInspectStandaloneToken={(id) => {
              setSelectedMapTokenId(id);
              setInspectedCombatantId(null);
            }}
            onMoveStandaloneToken={(id, x, y) => updateMapToken(id, { x, y })}
            onInspectCombatant={(id) => {
              setInspectedCombatantId(id);
              setSelectedMapTokenId(null);
            }}
            onExecuteTargetedStrike={executeTargetedStrike}
            onAttackCombatant={openTargetedAttack}
            onTargetCombatant={toggleCurrentTargetId}
            onMoveCombatant={(id, x, y) => {
              updateCombatantPosition(id, x, y);
              syncTokenAttachedLights(id, x, y);
            }}
            onHoverCombatant={(combatant, pos) => {
              if (combatant && pos) {
                setHoveredInfo({ combatant, screenX: pos.x, screenY: pos.y });
              } else {
                setHoveredInfo(null);
              }
            }}
          />

          <LightingLayer
            lights={lights}
            isLightingEnabled={isLightingEnabled}
            ambientDarkness={ambientDarkness}
            selectedLightId={selectedLightId}
            activeLightPresetId={activeLightPresetId}
            activeTool={activeTool}
            pointerPos={stageState.pointerPos}
            walls={walls}
            combatants={combatants}
            mapTokens={mapTokens}
            gridCellSize={gridCellSize}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            isMasterView={isMasterView}
            onUpdateLight={updateLight}
            onSelectLight={setSelectedLightId}
          />

          <FogOfWarLayer
            isFogEnabled={isFogEnabled}
            fogShapes={fogShapes}
            currentFogStroke={stageState.currentFogStroke}
            fogBrushSize={fogBrushSize}
            fogToolMode={fogToolMode}
            fogShapeType={fogShapeType}
            activeTool={activeTool}
            pointerPos={stageState.pointerPos}
            imageWidth={imageWidth}
            imageHeight={imageHeight}
            isMasterView={isMasterView}
          />

          <RulerLayer
            isMasterView={isMasterView}
            gridCellSize={gridCellSize}
            rulerStart={stageState.rulerStart}
            rulerCurrent={stageState.rulerCurrent}
            rulerMetrics={stageState.rulerMetrics}
            storeRuler={storeRuler}
          />
        </Stage>

        {/* Weather Atmospheric Particle Overlay */}
        <WeatherOverlay
          weather={weatherEffect}
          width={stageState.containerSize.width}
          height={stageState.containerSize.height}
          isMaster={isMasterView}
        />

        {/* Token Quick Context Actions */}
        {isMasterView && selectedCombatant && (
          <TokenQuickActions
            combatant={selectedCombatant}
            scale={scale}
            panX={panX}
            panY={panY}
            gridCellSize={gridCellSize}
            containerWidth={stageState.containerSize.width}
            containerHeight={stageState.containerSize.height}
            onClose={() => setInspectedCombatantId(null)}
          />
        )}

        {isMasterView && selectedStandaloneToken && (
          <TokenQuickActions
            standaloneToken={selectedStandaloneToken}
            scale={scale}
            panX={panX}
            panY={panY}
            gridCellSize={gridCellSize}
            containerWidth={stageState.containerSize.width}
            containerHeight={stageState.containerSize.height}
            onClose={() => setSelectedMapTokenId(null)}
          />
        )}

        {/* Master View: Compact Token Hover Tooltip */}
        {isMasterView && hoveredInfo && (
          <Card
            variant="elevated"
            className="absolute pointer-events-none z-[var(--z-toolbar,30)] px-3 py-1.5 text-xs"
            style={{
              left: Math.min(hoveredInfo.screenX + 14, Math.max(16, stageState.containerSize.width - 170)),
              top: Math.max(10, Math.min(hoveredInfo.screenY - 14, Math.max(16, stageState.containerSize.height - 80))),
            }}
          >
            <div className="font-semibold text-primary text-xs truncate max-w-[180px]">
              {cleanRussianText(
                (language === 'en'
                  ? hoveredInfo.combatant.name || hoveredInfo.combatant.nameRu
                  : hoveredInfo.combatant.nameRu || hoveredInfo.combatant.name) ||
                  t('map.creatureFallback')
              )}
            </div>
            <div className="flex items-center gap-3 text-secondary text-[11px] mt-0.5 font-mono">
              <span>
                {t('map.acLabel')}{' '}
                <strong className="text-accent">{hoveredInfo.combatant.ac}</strong>
              </span>
              <span>
                {t('map.hpLabel')}{' '}
                <strong
                  className={
                    hoveredInfo.combatant.hp > hoveredInfo.combatant.maxHp / 2
                      ? 'text-semantic-heal'
                      : hoveredInfo.combatant.hp > hoveredInfo.combatant.maxHp * 0.2
                      ? 'text-semantic-warning'
                      : 'text-semantic-damage'
                  }
                >
                  {hoveredInfo.combatant.hp}/{hoveredInfo.combatant.maxHp}
                </strong>
              </span>
              {hoveredInfo.combatant.tempHp ? (
                <span className="text-semantic-save">
                  +{hoveredInfo.combatant.tempHp} {t('map.tempHpLabel')}
                </span>
              ) : null}
            </div>
          </Card>
        )}

        {/* Active Targeting Mode Banner */}
        {isTargetingMode && (
          <Card
            variant="elevated"
            className="absolute top-3 left-1/2 -translate-x-1/2 z-[var(--z-toolbar,30)] border-semantic-damage/40 px-3.5 py-1.5 flex items-center gap-3"
          >
            <Badge variant="damage" icon={<Crosshair className="h-3.5 w-3.5" />}>
              {t('map.targetingMode')}
            </Badge>
            <span className="text-secondary text-xs font-medium">
              {t('map.targetingHint')}
            </span>
            <Button variant="danger" size="xs" onClick={cancelTargetingMode}>
              {t('map.cancelEsc')}
            </Button>
          </Card>
        )}

        {/* Drag & Drop Overlay Indicator */}
        {isDraggingFile && (
          <div className="absolute inset-0 z-[var(--z-modal,60)] bg-accent-subtle border-2 border-dashed border-accent rounded-lg pointer-events-none flex items-center justify-center">
            <Card variant="elevated" className="px-5 py-3 flex items-center gap-3 border-border-accent">
              <Upload className="h-5 w-5 text-accent" />
              <span className="text-primary font-semibold text-sm">{t('map.dropMapHint')}</span>
            </Card>
          </div>
        )}

        {/* Drag & Drop Action Choice Modal */}
        <Modal
          isOpen={Boolean(dragDropTarget)}
          onClose={() => setDragDropTarget(null)}
          size="sm"
          title={t('map.assetImport')}
          subtitle={dragDropTarget?.file.name}
          icon={<Upload className="h-4 w-4" />}
          footer={
            <Button variant="ghost" size="sm" onClick={() => setDragDropTarget(null)}>
              {t('common.cancel')}
            </Button>
          }
        >
          {dragDropTarget && (
            <div className="space-y-2">
              <Button
                variant="primary"
                size="md"
                className="w-full justify-start"
                icon={<MapIcon className="h-4 w-4" />}
                onClick={() => handleUseAsMap(dragDropTarget.file)}
              >
                {t('map.setAsMapBg')}
              </Button>
              <Button
                variant="secondary"
                size="md"
                className="w-full justify-start"
                icon={<Users className="h-4 w-4" />}
                onClick={() =>
                  handleCreateToken(dragDropTarget.file, dragDropTarget.dropX, dragDropTarget.dropY)
                }
              >
                {t('map.createCombatantToken')}
              </Button>
              <Button
                variant="secondary"
                size="md"
                className="w-full justify-start"
                icon={<MapPinIcon className="h-4 w-4" />}
                onClick={() =>
                  handleCreateStandaloneToken(
                    dragDropTarget.file,
                    dragDropTarget.dropX,
                    dragDropTarget.dropY
                  )
                }
              >
                {t('map.createStandaloneToken')}
              </Button>
            </div>
          )}
        </Modal>

        {/* Extracted Inspectors */}
        {isMasterView && selectedPin && (
          <PinInspector
            pin={selectedPin}
            scale={scale}
            panX={panX}
            panY={panY}
            containerSize={stageState.containerSize}
            onUpdate={updatePin}
            onRemove={removePin}
            onClose={() => setSelectedPinId(null)}
          />
        )}

        {isMasterView && selectedPropId && propsList.find((p) => p.id === selectedPropId) && (
          <PropInspector
            prop={propsList.find((p) => p.id === selectedPropId)!}
            scale={scale}
            panX={panX}
            panY={panY}
            containerSize={stageState.containerSize}
            onUpdate={updateProp}
            onRemove={removeProp}
            onClose={() => setSelectedPropId(null)}
          />
        )}

        {isMasterView && selectedWall && (
          <WallInspector
            wall={selectedWall}
            scale={scale}
            panX={panX}
            panY={panY}
            containerSize={stageState.containerSize}
            onUpdateWall={updateWall}
            onSetDoorState={setDoorState}
            onRemoveWall={removeWall}
            onClose={() => setSelectedWallId(null)}
          />
        )}

        {isMasterView && selectedLight && (
          <LightInspector
            light={selectedLight}
            scale={scale}
            panX={panX}
            panY={panY}
            containerSize={stageState.containerSize}
            onUpdateLight={updateLight}
            onRemoveLight={removeLight}
            onClose={() => setSelectedLightId(null)}
          />
        )}

        {/* Toggleable Shortcut Hint Bar */}
        <div className="absolute bottom-3 right-3 z-[var(--z-toolbar,30)] flex items-end flex-col gap-1.5 pointer-events-none">
          {showShortcutHints && (
            <Card
              variant="elevated"
              className="pointer-events-auto overflow-x-auto whitespace-nowrap px-2.5 py-1.5 text-[11px] text-muted font-mono flex items-center gap-2 max-w-[calc(100vw-2rem)]"
            >
              <span>
                {t('map.shortcutWheel')}{' '}
                <strong className="text-primary">{t('map.shortcutZoom')}</strong>
              </span>
              <span aria-hidden="true" className="h-3 w-px shrink-0 bg-hairline" />
              <span>
                {t('map.shortcutShift')}{' '}
                <strong className="text-primary">{t('map.shortcutRuler')}</strong>
              </span>
              <span aria-hidden="true" className="h-3 w-px shrink-0 bg-hairline" />
              <span>
                {t('map.shortcutRmbT')}{' '}
                <strong className="text-accent">{t('map.shortcutTarget')}</strong>
              </span>
              <span aria-hidden="true" className="h-3 w-px shrink-0 bg-hairline" />
              <span>
                {t('map.shortcutClick')}{' '}
                <strong className="text-accent">{t('map.shortcutInfoAttack')}</strong>
              </span>
              <span aria-hidden="true" className="h-3 w-px shrink-0 bg-hairline" />
              <span>
                {t('map.shortcutWheelAoe')}{' '}
                <strong className="text-semantic-magic">{t('map.shortcutRotate')}</strong>
              </span>
              <span aria-hidden="true" className="h-3 w-px shrink-0 bg-hairline" />
              <span>
                {t('map.shortcutDE')}{' '}
                <strong className="text-accent">{t('map.shortcutDrawEraser')}</strong>
              </span>
              <span aria-hidden="true" className="h-3 w-px shrink-0 bg-hairline" />
              <span>
                {t('map.shortcutCtrlZ')}{' '}
                <strong className="text-primary">{t('map.shortcutUndo')}</strong>
              </span>
            </Card>
          )}
          <Button
            variant="icon"
            size="xs"
            active={showShortcutHints}
            aria-label="?"
            aria-expanded={showShortcutHints}
            className="pointer-events-auto bg-elevated/90 border border-hairline"
            onClick={() => setShowShortcutHints((v) => !v)}
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
