import { useState, useRef, useEffect } from 'react';
import { useMapStore } from '../../../store/mapStore';
import { useCombatStore } from '../../../store/combatStore';
import { FogShape } from '../../../types/map';

interface UseMapKeyboardShortcutsParams {
  isMasterView: boolean;
  hoveredCombatant: any | null;
  drawingWall: { p1: { x: number; y: number }; p2: { x: number; y: number } } | null;
  setDrawingWall: (val: { p1: { x: number; y: number }; p2: { x: number; y: number } } | null) => void;
  setSnapIndicator: (val: { x: number; y: number } | null) => void;
  currentFogStroke: FogShape | null;
  setCurrentFogStroke: (val: FogShape | null) => void;
  isFogDrawingRef: React.MutableRefObject<boolean>;
  setRulerStart: (val: { x: number; y: number; isCorner?: boolean } | null) => void;
  setRulerCurrent: (val: { x: number; y: number; isCorner?: boolean } | null) => void;
}

/**
 * Handles Space-hold panning and all map-level keyboard shortcuts:
 * Ctrl+Z undo, V/H/R/D/E/T/Esc/Delete, including `R` to rotate selectedAoE via updateAoeTemplate.
 */
export function useMapKeyboardShortcuts({
  isMasterView,
  hoveredCombatant,
  drawingWall,
  setDrawingWall,
  setSnapIndicator,
  currentFogStroke,
  setCurrentFogStroke,
  isFogDrawingRef,
  setRulerStart,
  setRulerCurrent,
}: UseMapKeyboardShortcutsParams) {
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const isSpacePressedRef = useRef(false);

  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const aoeTemplates = useMapStore((s) => s.aoeTemplates);
  const selectedAoeId = useMapStore((s) => s.selectedAoeId);
  const setSelectedAoeId = useMapStore((s) => s.setSelectedAoeId);
  const updateAoeTemplate = useMapStore((s) => s.updateAoeTemplate);
  const removeAoeTemplate = useMapStore((s) => s.removeAoeTemplate);
  const pendingAoe = useMapStore((s) => s.pendingAoe);
  const setPendingAoe = useMapStore((s) => s.setPendingAoe);
  const rotatePendingAoe = useMapStore((s) => s.rotatePendingAoe);
  const selectedPinId = useMapStore((s) => s.selectedPinId);
  const setSelectedPinId = useMapStore((s) => s.setSelectedPinId);
  const removePin = useMapStore((s) => s.removePin);
  const selectedWallId = useMapStore((s) => s.selectedWallId);
  const setSelectedWallId = useMapStore((s) => s.setSelectedWallId);
  const removeWall = useMapStore((s) => s.removeWall);
  const selectedMapTokenId = useMapStore((s) => s.selectedMapTokenId);
  const setSelectedMapTokenId = useMapStore((s) => s.setSelectedMapTokenId);
  const removeMapToken = useMapStore((s) => s.removeMapToken);
  const selectedLightId = useMapStore((s) => s.selectedLightId);
  const setSelectedLightId = useMapStore((s) => s.setSelectedLightId);
  const removeLight = useMapStore((s) => s.removeLight);
  const setRuler = useMapStore((s) => s.setRuler);
  const undoLastDrawing = useMapStore((s) => s.undoLastDrawing);
  const undoLastFog = useMapStore((s) => s.undoLastFog);

  const inspectedCombatantId = useCombatStore((s) => s.inspectedCombatantId);
  const toggleCurrentTargetId = useCombatStore((s) => s.toggleCurrentTargetId);
  const isTargetingMode = useCombatStore((s) => s.isTargetingMode);
  const cancelTargetingMode = useCombatStore((s) => s.cancelTargetingMode);

  // Spacebar hold panning
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (
        e.code === 'Space' &&
        !e.repeat &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        tag !== 'SELECT' &&
        !target?.isContentEditable
      ) {
        isSpacePressedRef.current = true;
        setIsSpaceDown(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        isSpacePressedRef.current = false;
        setIsSpaceDown(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main map hotkeys
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toUpperCase();
      if (
        target &&
        (tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      // Undo drawing or fog: Ctrl+Z or Cmd+Z
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ')) {
        e.preventDefault();
        if (activeTool === 'fog') {
          undoLastFog();
        } else {
          undoLastDrawing();
        }
        return;
      }

      // Do not intercept browser shortcuts like Ctrl+R
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.key === 'h' || e.key === 'H' || e.code === 'KeyH') {
        if (isMasterView) {
          setActiveTool(activeTool === 'pan' ? 'select' : 'pan');
        }
      } else if (e.key === 'v' || e.key === 'V' || e.code === 'KeyV') {
        if (isMasterView) {
          setActiveTool('select');
        }
      } else if (e.key === 'r' || e.key === 'R' || e.code === 'KeyR' || e.key === 'к' || e.key === 'К') {
        const delta = e.shiftKey ? -15 : 15;
        if (selectedAoeId && isMasterView) {
          const selectedAoe = aoeTemplates.find((tpl) => tpl.id === selectedAoeId);
          if (selectedAoe) {
            const nextRotation = (((selectedAoe.rotation || 0) + delta) % 360 + 360) % 360;
            updateAoeTemplate(selectedAoeId, { rotation: nextRotation });
          }
        } else if (pendingAoe && isMasterView) {
          rotatePendingAoe(delta);
        } else {
          setActiveTool(activeTool === 'ruler' ? 'select' : 'ruler');
        }
      } else if (e.key === 'd' || e.key === 'D' || e.code === 'KeyD') {
        if (isMasterView) {
          setActiveTool(activeTool === 'draw' ? 'select' : 'draw');
        }
      } else if (e.key === 'e' || e.key === 'E' || e.code === 'KeyE') {
        if (isMasterView) {
          setActiveTool(activeTool === 'eraser' ? 'select' : 'eraser');
        }
      } else if (e.key === 't' || e.key === 'T' || e.code === 'KeyT') {
        if (hoveredCombatant) {
          toggleCurrentTargetId(hoveredCombatant.id);
        } else if (inspectedCombatantId) {
          toggleCurrentTargetId(inspectedCombatantId);
        }
      } else if (e.key === 'Escape' || e.code === 'Escape') {
        if (selectedAoeId) setSelectedAoeId(null);
        if (selectedPinId) setSelectedPinId(null);
        if (selectedWallId) setSelectedWallId(null);
        if (drawingWall) {
          setDrawingWall(null);
          setSnapIndicator(null);
          return;
        }
        if (pendingAoe) {
          setPendingAoe(null);
          setActiveTool('select');
        }
        if (isTargetingMode) {
          cancelTargetingMode();
        }
        if (
          activeTool === 'draw' ||
          activeTool === 'eraser' ||
          activeTool === 'pin' ||
          activeTool === 'wall' ||
          activeTool === 'door' ||
          activeTool === 'secret_door' ||
          activeTool === 'window' ||
          activeTool === 'fog' ||
          activeTool === 'light'
        ) {
          setActiveTool('select');
        }
        if (currentFogStroke) {
          setCurrentFogStroke(null);
          isFogDrawingRef.current = false;
        }
        if (selectedMapTokenId) setSelectedMapTokenId(null);
        if (selectedLightId) setSelectedLightId(null);
        if (activeTool === 'ruler') {
          setActiveTool('select');
          setRuler(null);
          setRulerStart(null);
          setRulerCurrent(null);
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && isMasterView) {
        if (selectedAoeId) {
          removeAoeTemplate(selectedAoeId);
        } else if (selectedPinId) {
          removePin(selectedPinId);
        } else if (selectedWallId) {
          removeWall(selectedWallId);
        } else if (selectedMapTokenId) {
          removeMapToken(selectedMapTokenId);
        } else if (selectedLightId) {
          removeLight(selectedLightId);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeTool,
    setActiveTool,
    hoveredCombatant,
    inspectedCombatantId,
    toggleCurrentTargetId,
    pendingAoe,
    setPendingAoe,
    rotatePendingAoe,
    aoeTemplates,
    selectedAoeId,
    setSelectedAoeId,
    updateAoeTemplate,
    removeAoeTemplate,
    selectedPinId,
    setSelectedPinId,
    removePin,
    selectedWallId,
    setSelectedWallId,
    removeWall,
    selectedMapTokenId,
    setSelectedMapTokenId,
    removeMapToken,
    selectedLightId,
    setSelectedLightId,
    removeLight,
    currentFogStroke,
    setCurrentFogStroke,
    isFogDrawingRef,
    drawingWall,
    setDrawingWall,
    setSnapIndicator,
    isTargetingMode,
    cancelTargetingMode,
    setRuler,
    setRulerStart,
    setRulerCurrent,
    undoLastDrawing,
    undoLastFog,
    isMasterView,
  ]);

  return { isSpaceDown, isSpacePressedRef };
}
