import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useMapStore } from '../../../store/mapStore';
import { useCombatStore } from '../../../store/combatStore';
import {
  AoeShape,
  DrawingLine,
  WallType,
  FogShape,
  isWallBlockingMovement,
  isWallBlockingVision,
} from '../../../types/map';
import { createLightFromPreset } from '../../../engine/lightingEngine';
import { findWallSnapPoint } from '../../../utils/mapGeometry';
import { snapRulerPoint, calculateRulerMetrics, getTokenScale } from '../utils/rulerMath';
import { useTranslation } from '../../../i18n';

interface UseMapStageInteractionsParams {
  isMasterView: boolean;
  containerRef: React.RefObject<HTMLDivElement>;
  stageRef: React.RefObject<any>;
  isSpacePressedRef: React.MutableRefObject<boolean>;
}

/**
 * Encapsulates pointer interactions, stage zoom/pan, drawing, fog strokes,
 * wall chaining, ruler metrics, and AoE target detection.
 */
export function useMapStageInteractions({
  isMasterView,
  containerRef,
  stageRef,
  isSpacePressedRef,
}: UseMapStageInteractionsParams) {
  const { t } = useTranslation();

  const [containerSize, setContainerSize] = useState({ width: 1200, height: 750 });
  const [pointerPos, setPointerPos] = useState<{ x: number; y: number } | null>(null);
  const [isMiddlePanning, setIsMiddlePanning] = useState(false);

  const middlePanRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const isMousePanningRef = useRef(false);
  const panStartPosRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const isDrawingRef = useRef(false);
  const isFogDrawingRef = useRef(false);
  const currentFogStrokeRef = useRef<FogShape | null>(null);

  const [currentFogStroke, setCurrentFogStroke] = useState<FogShape | null>(null);
  const [drawingWall, setDrawingWall] = useState<{
    p1: { x: number; y: number };
    p2: { x: number; y: number };
  } | null>(null);
  const [snapIndicator, setSnapIndicator] = useState<{ x: number; y: number } | null>(null);

  const [isMeasuring, setIsMeasuring] = useState(false);
  const [rulerStart, setRulerStart] = useState<{ x: number; y: number; isCorner?: boolean } | null>(null);
  const [rulerCurrent, setRulerCurrent] = useState<{ x: number; y: number; isCorner?: boolean } | null>(null);

  const panX = useMapStore((s) => s.panX);
  const panY = useMapStore((s) => s.panY);
  const gridCellSize = useMapStore((s) => s.gridCellSize);
  const isGridVisible = useMapStore((s) => s.isGridVisible);
  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const aoeTemplates = useMapStore((s) => s.aoeTemplates);
  const setSelectedAoeId = useMapStore((s) => s.setSelectedAoeId);
  const addAoeTemplate = useMapStore((s) => s.addAoeTemplate);
  const pendingAoe = useMapStore((s) => s.pendingAoe);
  const setPendingAoe = useMapStore((s) => s.setPendingAoe);
  const rotatePendingAoe = useMapStore((s) => s.rotatePendingAoe);
  const setRuler = useMapStore((s) => s.setRuler);
  const setScale = useMapStore((s) => s.setScale);
  const setPan = useMapStore((s) => s.setPan);
  const currentBrushColor = useMapStore((s) => s.currentBrushColor);
  const currentBrushWidth = useMapStore((s) => s.currentBrushWidth);
  const addDrawingLine = useMapStore((s) => s.addDrawingLine);
  const updateCurrentDrawingLine = useMapStore((s) => s.updateCurrentDrawingLine);
  const addPin = useMapStore((s) => s.addPin);
  const setSelectedPinId = useMapStore((s) => s.setSelectedPinId);
  const activePropType = useMapStore((s) => s.activePropType);
  const addProp = useMapStore((s) => s.addProp);
  const setSelectedPropId = useMapStore((s) => s.setSelectedPropId);
  const walls = useMapStore((s) => s.walls);
  const addWall = useMapStore((s) => s.addWall);
  const broadcastMapState = useMapStore((s) => s.broadcastMapState);
  const fogBrushSize = useMapStore((s) => s.fogBrushSize);
  const fogToolMode = useMapStore((s) => s.fogToolMode);
  const fogShapeType = useMapStore((s) => s.fogShapeType);
  const addFogShape = useMapStore((s) => s.addFogShape);
  const activeLightPresetId = useMapStore((s) => s.activeLightPresetId);
  const addLight = useMapStore((s) => s.addLight);
  const setSelectedLightId = useMapStore((s) => s.setSelectedLightId);

  const combatants = useCombatStore((s) => s.combatants);

  // ResizeObserver for container dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const initW = Math.floor(rect.width);
    const initH = Math.floor(rect.height);
    if (initW > 0 && initH > 0) {
      setContainerSize({ width: initW, height: initH });
    }
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 0 && h > 0) {
          setContainerSize({ width: w, height: h });
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [containerRef]);

  // Middle mouse button global panning listeners
  useEffect(() => {
    const move = (event: PointerEvent) => {
      const start = middlePanRef.current;
      if (!start) return;
      if (!(event.buttons & 4)) {
        middlePanRef.current = null;
        setIsMiddlePanning(false);
        return;
      }
      event.preventDefault();
      setPan(start.panX + event.clientX - start.x, start.panY + event.clientY - start.y);
    };
    const release = (event?: PointerEvent) => {
      if (event && event.button !== 1 && event.type !== 'pointercancel') return;
      middlePanRef.current = null;
      setIsMiddlePanning(false);
    };
    const blur = () => release();
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      window.removeEventListener('blur', blur);
      middlePanRef.current = null;
    };
  }, [setPan]);

  const commitCurrentFogStroke = useCallback(() => {
    if (!isFogDrawingRef.current || !currentFogStrokeRef.current) return;
    isFogDrawingRef.current = false;
    const finalShape = { ...currentFogStrokeRef.current };
    if (finalShape.type === 'rect') {
      let { x = 0, y = 0, width = 0, height = 0 } = finalShape;
      if (width < 0) {
        x = x + width;
        width = Math.abs(width);
      }
      if (height < 0) {
        y = y + height;
        height = Math.abs(height);
      }
      finalShape.x = Math.round(x);
      finalShape.y = Math.round(y);
      finalShape.width = Math.round(width);
      finalShape.height = Math.round(height);
      if (finalShape.width > 5 || finalShape.height > 5) {
        addFogShape(finalShape);
      }
    } else if (finalShape.points && finalShape.points.length >= 2) {
      addFogShape(finalShape);
    }
    currentFogStrokeRef.current = null;
    setCurrentFogStroke(null);
  }, [addFogShape]);

  // Global mouseup listener for drawing/fog stroke completion
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDrawingRef.current) {
        isDrawingRef.current = false;
        broadcastMapState();
      }
      if (isFogDrawingRef.current) {
        commitCurrentFogStroke();
      }
    };
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [broadcastMapState, commitCurrentFogStroke]);

  const getStageRelativePos = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const pointer = stage.getPointerPosition();
    if (!pointer) return { x: 0, y: 0 };
    return {
      x: (pointer.x - stage.x()) / stage.scaleX(),
      y: (pointer.y - stage.y()) / stage.scaleY(),
    };
  }, [stageRef]);

  const handleWheel = useCallback(
    (e: any) => {
      e.evt.preventDefault();

      if (pendingAoe && isMasterView) {
        const delta = e.evt.deltaY > 0 ? 15 : -15;
        rotatePendingAoe(delta);
        return;
      }

      const stage = stageRef.current;
      if (!stage) return;

      const oldScale = stage.scaleX();
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const mousePointTo = {
        x: (pointer.x - stage.x()) / oldScale,
        y: (pointer.y - stage.y()) / oldScale,
      };

      const factor = e.evt.deltaY > 0 ? 0.88 : 1.14;
      const newScale = Math.max(0.2, Math.min(4.0, oldScale * factor));

      setScale(newScale);
      setPan(
        pointer.x - mousePointTo.x * newScale,
        pointer.y - mousePointTo.y * newScale
      );
    },
    [pendingAoe, isMasterView, rotatePendingAoe, stageRef, setScale, setPan]
  );

  const handleMouseDown = useCallback(
    (e: any) => {
      if (middlePanRef.current || e.evt.button === 1) return;
      if (e.evt.button === 1 || e.evt.button === 2 || isSpacePressedRef.current) {
        isMousePanningRef.current = true;
        panStartPosRef.current = {
          x: e.evt.clientX,
          y: e.evt.clientY,
          panX,
          panY,
        };
        return;
      }

      if (pendingAoe && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        const sShape = (pendingAoe.shape ||
          (pendingAoe.type === 'sphere' ? 'circle' : pendingAoe.type) ||
          'circle') as AoeShape;
        const id = addAoeTemplate({
          shape: sShape,
          sizeFeet: pendingAoe.sizeFeet,
          x: Math.round(pos.x),
          y: Math.round(pos.y),
          rotation: pendingAoe.rotation || 0,
          color: pendingAoe.color || '#EF4444',
          label: pendingAoe.label,
        });
        setSelectedAoeId(id);
        setPendingAoe(null);
        setActiveTool('select');
        return;
      }

      if (activeTool === 'pin' && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        const newPinId = addPin({
          x: Math.round(pos.x),
          y: Math.round(pos.y),
          title: t('map.pinDefaultTitle'),
          description: '',
          isSecret: true,
          color: '#f59e0b',
        });
        setSelectedPinId(newPinId);
        setActiveTool('select');
        return;
      }

      if (activeTool === 'prop' && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        const cellSize = gridCellSize > 0 ? gridCellSize : 50;
        const isAlt = e.evt.altKey;
        const x = isAlt ? Math.round(pos.x) : Math.round(pos.x / (cellSize / 2)) * (cellSize / 2);
        const y = isAlt ? Math.round(pos.y) : Math.round(pos.y / (cellSize / 2)) * (cellSize / 2);
        const newPropId = addProp({
          propId: activePropType || 'table',
          x,
          y,
          rotation: 0,
          scale: 1,
        });
        setSelectedPropId(newPropId);
        return;
      }

      if (activeTool === 'light' && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        const cellSize = gridCellSize > 0 ? gridCellSize : 50;
        const isAlt = e.evt.altKey;
        const x = isAlt ? Math.round(pos.x) : Math.round(pos.x / (cellSize / 2)) * (cellSize / 2);
        const y = isAlt ? Math.round(pos.y) : Math.round(pos.y / (cellSize / 2)) * (cellSize / 2);

        const newLight = createLightFromPreset(activeLightPresetId || 'torch', x, y);
        const newId = addLight(newLight);
        setSelectedLightId(newId);
        return;
      }

      const isBarrierTool =
        activeTool === 'wall' ||
        activeTool === 'door' ||
        activeTool === 'secret_door' ||
        activeTool === 'window';
      if (isBarrierTool && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        const snap = findWallSnapPoint(
          pos.x,
          pos.y,
          walls,
          gridCellSize,
          isGridVisible,
          15,
          Boolean(e.evt.altKey)
        );
        const currentPt = { x: snap.x, y: snap.y };

        if (!drawingWall) {
          setDrawingWall({ p1: currentPt, p2: currentPt });
        } else {
          const dist = Math.hypot(currentPt.x - drawingWall.p1.x, currentPt.y - drawingWall.p1.y);
          if (dist >= 10) {
            const wallType: WallType =
              activeTool === 'door'
                ? 'door'
                : activeTool === 'secret_door'
                ? 'secret_door'
                : activeTool === 'window'
                ? 'window'
                : 'wall';
            const isDoor = wallType === 'door' || wallType === 'secret_door';
            addWall({
              p1: drawingWall.p1,
              p2: currentPt,
              wallType,
              doorState: isDoor ? 'closed' : undefined,
              blocksMovement: isWallBlockingMovement({ wallType, doorState: 'closed' } as any),
              blocksVision: isWallBlockingVision({ wallType, doorState: 'closed' } as any),
              isDoor,
              isOpen: false,
            });
            setDrawingWall({ p1: currentPt, p2: currentPt });
          }
        }
        return;
      }

      if (activeTool === 'fog' && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        isFogDrawingRef.current = true;
        const initialStroke: FogShape = {
          id: crypto.randomUUID(),
          type: fogShapeType,
          mode: fogToolMode,
          x: Math.round(pos.x),
          y: Math.round(pos.y),
          width: 0,
          height: 0,
          points: [Math.round(pos.x), Math.round(pos.y)],
          strokeWidth: fogBrushSize,
        };
        currentFogStrokeRef.current = initialStroke;
        setCurrentFogStroke(initialStroke);
        return;
      }

      if ((activeTool === 'draw' || activeTool === 'eraser') && isMasterView && e.evt.button === 0) {
        const pos = getStageRelativePos();
        isDrawingRef.current = true;
        const strokeWidth =
          activeTool === 'eraser' ? Math.max(16, currentBrushWidth * 2) : currentBrushWidth;
        const tool =
          activeTool === 'eraser'
            ? 'eraser'
            : currentBrushWidth >= 24
            ? 'marker'
            : currentBrushWidth >= 12
            ? 'brush'
            : 'pen';

        const newLine: DrawingLine = {
          id: crypto.randomUUID(),
          points: [Math.round(pos.x), Math.round(pos.y)],
          color: activeTool === 'eraser' ? '#000000' : currentBrushColor,
          strokeWidth,
          tool,
        };
        addDrawingLine(newLine);
        return;
      }

      const isShift = e.evt.shiftKey;
      const isRulerTool = activeTool === 'ruler';

      if (isShift || isRulerTool) {
        const rawPos = getStageRelativePos();
        const cellSize = gridCellSize > 0 ? gridCellSize : 50;
        const isAlt = e.evt.altKey;
        const snappedPos = isAlt
          ? { x: Math.round(rawPos.x), y: Math.round(rawPos.y), isCorner: false }
          : snapRulerPoint(rawPos.x, rawPos.y, cellSize);

        setIsMeasuring(true);
        setRulerStart(snappedPos);
        setRulerCurrent(snappedPos);

        const metrics = calculateRulerMetrics(snappedPos, snappedPos, cellSize);

        if (isMasterView) {
          setRuler({
            active: true,
            startX: snappedPos.x,
            startY: snappedPos.y,
            currentX: snappedPos.x,
            currentY: snappedPos.y,
            distanceFeet: metrics.feet,
            distanceCells: metrics.cells,
          });
        }
      }
    },
    [
      isSpacePressedRef,
      panX,
      panY,
      pendingAoe,
      isMasterView,
      getStageRelativePos,
      addAoeTemplate,
      setSelectedAoeId,
      setPendingAoe,
      setActiveTool,
      activeTool,
      addPin,
      t,
      setSelectedPinId,
      gridCellSize,
      activeLightPresetId,
      addLight,
      setSelectedLightId,
      walls,
      isGridVisible,
      drawingWall,
      addWall,
      fogShapeType,
      fogToolMode,
      fogBrushSize,
      currentBrushWidth,
      currentBrushColor,
      addDrawingLine,
      setRuler,
    ]
  );

  const handleMouseMove = useCallback(
    (e?: any) => {
      if (middlePanRef.current) return;
      const pos = getStageRelativePos();
      setPointerPos(pos);

      if (isFogDrawingRef.current && activeTool === 'fog' && isMasterView) {
        const roundedX = Math.round(pos.x);
        const roundedY = Math.round(pos.y);
        const prev = currentFogStrokeRef.current;
        if (prev) {
          let updated: FogShape;
          if (prev.type === 'brush') {
            const len = prev.points?.length || 0;
            if (len < 2 || prev.points![len - 2] !== roundedX || prev.points![len - 1] !== roundedY) {
              updated = {
                ...prev,
                points: (prev.points || []).concat([roundedX, roundedY]),
              };
            } else {
              return;
            }
          } else {
            updated = {
              ...prev,
              width: roundedX - (prev.x ?? 0),
              height: roundedY - (prev.y ?? 0),
            };
          }
          currentFogStrokeRef.current = updated;
          setCurrentFogStroke(updated);
        }
        return;
      }

      const isBarrierTool =
        activeTool === 'wall' ||
        activeTool === 'door' ||
        activeTool === 'secret_door' ||
        activeTool === 'window';
      if (isBarrierTool && isMasterView) {
        const snap = findWallSnapPoint(
          pos.x,
          pos.y,
          walls,
          gridCellSize,
          isGridVisible,
          15,
          Boolean(e?.evt?.altKey)
        );
        setSnapIndicator(snap.isSnapped ? { x: snap.x, y: snap.y } : null);
        if (drawingWall) {
          setDrawingWall((prev) => (prev ? { ...prev, p2: { x: snap.x, y: snap.y } } : null));
          return;
        }
      } else if (snapIndicator) {
        setSnapIndicator(null);
      }

      if (isDrawingRef.current && (activeTool === 'draw' || activeTool === 'eraser') && isMasterView) {
        const lines = useMapStore.getState().drawingLines;
        if (lines.length > 0) {
          const lastLine = lines[lines.length - 1];
          const roundedX = Math.round(pos.x);
          const roundedY = Math.round(pos.y);
          const len = lastLine.points.length;
          if (len < 2 || lastLine.points[len - 2] !== roundedX || lastLine.points[len - 1] !== roundedY) {
            updateCurrentDrawingLine(lastLine.points.concat([roundedX, roundedY]));
          }
        }
        return;
      }

      if (isMeasuring && rulerStart) {
        const cellSize = gridCellSize > 0 ? gridCellSize : 50;
        const isAlt = Boolean(e?.evt?.altKey);
        const snappedPos = isAlt
          ? { x: Math.round(pos.x), y: Math.round(pos.y), isCorner: false }
          : snapRulerPoint(pos.x, pos.y, cellSize);

        setRulerCurrent(snappedPos);

        if (isMasterView) {
          const metrics = calculateRulerMetrics(rulerStart, snappedPos, cellSize);
          setRuler({
            active: true,
            startX: rulerStart.x,
            startY: rulerStart.y,
            currentX: snappedPos.x,
            currentY: snappedPos.y,
            distanceFeet: metrics.feet,
            distanceCells: metrics.cells,
          });
        }
      }
    },
    [
      getStageRelativePos,
      activeTool,
      isMasterView,
      walls,
      gridCellSize,
      isGridVisible,
      drawingWall,
      snapIndicator,
      updateCurrentDrawingLine,
      isMeasuring,
      rulerStart,
      setRuler,
    ]
  );

  const handleMouseUp = useCallback(
    (event?: any) => {
      if (middlePanRef.current || event?.evt?.button === 1) return;
      if (isMousePanningRef.current) {
        isMousePanningRef.current = false;
      }
      if (isFogDrawingRef.current && isMasterView) {
        commitCurrentFogStroke();
      }
      if (drawingWall && isMasterView) {
        const dx = drawingWall.p2.x - drawingWall.p1.x;
        const dy = drawingWall.p2.y - drawingWall.p1.y;
        if (Math.hypot(dx, dy) >= 15) {
          const wallType: WallType =
            activeTool === 'door'
              ? 'door'
              : activeTool === 'secret_door'
              ? 'secret_door'
              : activeTool === 'window'
              ? 'window'
              : 'wall';
          const isDoor = wallType === 'door' || wallType === 'secret_door';
          addWall({
            p1: drawingWall.p1,
            p2: drawingWall.p2,
            wallType,
            doorState: isDoor ? 'closed' : undefined,
            blocksMovement: isWallBlockingMovement({ wallType, doorState: 'closed' } as any),
            blocksVision: isWallBlockingVision({ wallType, doorState: 'closed' } as any),
            isDoor,
            isOpen: false,
          });
          setDrawingWall({ p1: drawingWall.p2, p2: drawingWall.p2 });
        }
      }
      if (isDrawingRef.current) {
        isDrawingRef.current = false;
        broadcastMapState();
      }
      if (isMeasuring) {
        setIsMeasuring(false);
        if (activeTool !== 'ruler') {
          setRulerStart(null);
          setRulerCurrent(null);
          if (isMasterView) {
            setRuler(null);
          }
        }
      }
    },
    [
      isMasterView,
      commitCurrentFogStroke,
      drawingWall,
      activeTool,
      addWall,
      broadcastMapState,
      isMeasuring,
      setRuler,
    ]
  );

  const rulerMetrics = useMemo(() => {
    if (!rulerStart || !rulerCurrent) return null;
    const cellSize = gridCellSize > 0 ? gridCellSize : 50;
    return calculateRulerMetrics(rulerStart, rulerCurrent, cellSize);
  }, [rulerStart, rulerCurrent, gridCellSize]);

  const aoeTargetMap = useMemo(() => {
    const result: Record<string, string[]> = {};
    const cellSize = gridCellSize > 0 ? gridCellSize : 50;

    for (const template of aoeTemplates) {
      const radiusPx = (template.sizeFeet / 5) * cellSize;
      const targetsInZone: string[] = [];
      const rotRad = ((template.rotation || 0) * Math.PI) / 180;
      const rotDeg = (template.rotation || 0) % 360;

      for (const c of combatants) {
        const tx = c.tokenX ?? 100;
        const ty = c.tokenY ?? 100;
        const dx = tx - template.x;
        const dy = ty - template.y;
        const dist = Math.hypot(dx, dy);

        const scaleMod = getTokenScale(c);
        const tokenRadius = (cellSize / 2) * scaleMod;

        if (template.shape === 'circle') {
          if (dist <= radiusPx + tokenRadius * 0.4) {
            targetsInZone.push(c.id);
          }
        } else if (template.shape === 'cube') {
          const localX = dx * Math.cos(-rotRad) - dy * Math.sin(-rotRad);
          const localY = dx * Math.sin(-rotRad) + dy * Math.cos(-rotRad);
          const half = radiusPx / 2;
          if (
            Math.abs(localX) <= half + tokenRadius * 0.4 &&
            Math.abs(localY) <= half + tokenRadius * 0.4
          ) {
            targetsInZone.push(c.id);
          }
        } else if (template.shape === 'line') {
          const localX = dx * Math.cos(-rotRad) - dy * Math.sin(-rotRad);
          const localY = dx * Math.sin(-rotRad) + dy * Math.cos(-rotRad);
          if (
            localX >= -tokenRadius * 0.4 &&
            localX <= radiusPx + tokenRadius * 0.4 &&
            Math.abs(localY) <= cellSize / 2 + tokenRadius * 0.4
          ) {
            targetsInZone.push(c.id);
          }
        } else if (template.shape === 'cone') {
          if (dist <= radiusPx + tokenRadius * 0.4) {
            const angleDeg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
            let diff = Math.abs(angleDeg - ((rotDeg + 360) % 360));
            if (diff > 180) diff = 360 - diff;
            const tokenAngleSlack = (tokenRadius / Math.max(dist, 1)) * (180 / Math.PI) * 0.4;
            if (diff <= 26.565 + tokenAngleSlack) {
              targetsInZone.push(c.id);
            }
          }
        }
      }
      result[template.id] = targetsInZone;
    }
    return result;
  }, [aoeTemplates, combatants, gridCellSize]);

  return {
    containerSize,
    pointerPos,
    isMiddlePanning,
    middlePanRef,
    setIsMiddlePanning,
    currentFogStroke,
    setCurrentFogStroke,
    isFogDrawingRef,
    drawingWall,
    setDrawingWall,
    snapIndicator,
    setSnapIndicator,
    rulerStart,
    setRulerStart,
    rulerCurrent,
    setRulerCurrent,
    rulerMetrics,
    aoeTargetMap,
    handleWheel,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  };
}
