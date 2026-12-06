import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { useDice3dStore } from '../../store/dice3dStore';
import { useTranslation } from '../../i18n';
import { DicePhysicsWorld } from '../../engine/dice3d/dicePhysicsWorld';
import { DiceType } from '../../engine/dice3d/types';
import { audioService } from '../../services/audioService';
import {
  Dices,
  EyeOff,
  Maximize2,
  Minimize2,
  X,
  Sparkles,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface Dice3dOverlayProps {
  isPlayerDisplay?: boolean;
}

interface SettleDisplayInfo {
  title: string;
  total: number;
  diceResults: Array<{
    sides: number;
    value: number;
    isDiscarded?: boolean;
    isHighlighted?: boolean;
  }>;
  isSecret?: boolean;
  isNat20?: boolean;
  isNat1?: boolean;
}

export function isWebGLSupported(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function getDiceTypeFromSides(sides: number): DiceType {
  switch (sides) {
    case 4:
      return 'd4';
    case 6:
      return 'd6';
    case 8:
      return 'd8';
    case 10:
      return 'd10';
    case 12:
      return 'd12';
    case 20:
      return 'd20';
    case 100:
      return 'd100';
    default:
      return 'd20';
  }
}

export const Dice3dOverlay: React.FC<Dice3dOverlayProps> = ({ isPlayerDisplay = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeBatch = useDice3dStore((s) => s.activeBatch);
  const is3dEnabled = useDice3dStore((s) => s.is3dEnabled);
  const globalDisplayMode = useDice3dStore((s) => s.displayMode);
  const toggleDisplayMode = useDice3dStore((s) => s.toggleDisplayMode);
  const clearActiveBatch = useDice3dStore((s) => s.clearActiveBatch);
  const shouldSkipAnimation = useDice3dStore((s) => s.shouldSkipAnimation);

  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [settledInfo, setSettledInfo] = useState<SettleDisplayInfo | null>(null);

  // References for Three.js & Cannon
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const physicsWorldRef = useRef<DicePhysicsWorld | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const fadeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Effective display mode: Player Display is always fullscreen, DM uses store setting
  const effectiveDisplayMode = isPlayerDisplay
    ? 'fullscreen'
    : activeBatch?.displayMode || globalDisplayMode;

  const handleResize = useCallback(() => {
    if (!rendererRef.current || !cameraRef.current) return;
    const isTray = effectiveDisplayMode === 'tray';
    const width = isTray ? 420 : window.innerWidth;
    const height = isTray ? 250 : window.innerHeight;

    rendererRef.current.setSize(width, height, false);
    cameraRef.current.aspect = width / height;
    cameraRef.current.updateProjectionMatrix();

    if (physicsWorldRef.current) {
      if (isTray) {
        physicsWorldRef.current.reconfigureTray({ width: 18, depth: 13, height: 16 });
        cameraRef.current.position.set(0, 19, 14);
      } else {
        physicsWorldRef.current.reconfigureTray({ width: 26, depth: 18, height: 20 });
        cameraRef.current.position.set(0, 24, 18);
      }
      cameraRef.current.lookAt(0, 0, 0);
    }
  }, [effectiveDisplayMode]);

  // Initializer function for Three.js and Cannon physics
  const initThree = useCallback(() => {
    if (!isWebGLSupported()) return;
    const canvas = canvasRef.current;
    if (!canvas || rendererRef.current) return;

    try {
      const renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
      camera.position.set(0, 20, 15);
      camera.lookAt(0, 0, 0);
      cameraRef.current = camera;

      // Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
      scene.add(ambientLight);

      const dirLight1 = new THREE.DirectionalLight(0xfff5e6, 2.4);
      dirLight1.position.set(12, 28, 14);
      dirLight1.castShadow = true;
      dirLight1.shadow.mapSize.width = 1024;
      dirLight1.shadow.mapSize.height = 1024;
      scene.add(dirLight1);

      const dirLight2 = new THREE.DirectionalLight(0xb0d4ff, 1.2);
      dirLight2.position.set(-14, 20, -10);
      scene.add(dirLight2);

      const physics = new DicePhysicsWorld(scene);
      physicsWorldRef.current = physics;

      handleResize();
    } catch (e) {
      console.error('Failed to initialize 3D Dice Three.js renderer:', e);
    }
  }, [handleResize]);

  // Initialize Three.js scene on component mount
  useEffect(() => {
    initThree();
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (physicsWorldRef.current) physicsWorldRef.current.destroy();
      if (rendererRef.current) rendererRef.current.dispose();
      rendererRef.current = null;
      physicsWorldRef.current = null;
    };
  }, [initThree, handleResize]);

  // Update layout when display mode toggles
  useEffect(() => {
    handleResize();
  }, [effectiveDisplayMode, handleResize]);

  // Handle skip action
  useEffect(() => {
    if (shouldSkipAnimation && physicsWorldRef.current) {
      physicsWorldRef.current.forceSettle();
    }
  }, [shouldSkipAnimation]);

  const handleClose = useCallback(() => {
    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }
    if (animFrameIdRef.current) {
      cancelAnimationFrame(animFrameIdRef.current);
      animFrameIdRef.current = null;
    }
    setIsVisible(false);
    setSettledInfo(null);
    if (physicsWorldRef.current) physicsWorldRef.current.clear();
    clearActiveBatch();
  }, [clearActiveBatch]);

  // Handle incoming batch
  useEffect(() => {
    if (!activeBatch || !is3dEnabled) return;

    if (isPlayerDisplay && activeBatch.isSecret) {
      return;
    }

    if (!isWebGLSupported()) {
      return;
    }

    // Lazy init if not yet created
    if (!physicsWorldRef.current || !sceneRef.current) {
      initThree();
    }

    if (!physicsWorldRef.current || !sceneRef.current) {
      return;
    }

    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }

    setSettledInfo(null);
    setIsVisible(true);
    handleResize();

    const physics = physicsWorldRef.current;
    physics.clear();

    // Sound effect
    audioService.playDiceRoll();

    // Spawn dice
    const diceList = activeBatch.dice;
    diceList.forEach((d, idx) => {
      const type = getDiceTypeFromSides(d.sides);
      physics.spawnDie(
        d.id,
        type,
        d.targetValue,
        activeBatch.theme || 'obsidian',
        idx,
        diceList.length,
        d.isDiscarded,
        d.isHighlighted
      );
    });

    lastTimeRef.current = performance.now();
    let settledHandled = false;

    const animate = (currentTime: number) => {
      const dt = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;

      physics.step(dt);

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      if (physics.isAllSettled()) {
        if (!settledHandled) {
          settledHandled = true;
          const results = physics.getResults();

          let hasNat20 = false;
          let hasNat1 = false;

          const diceResults = results.map((r, i) => {
            const sides = diceList[i]?.sides || 20;
            const isDiscarded = diceList[i]?.isDiscarded || r.isDiscarded;
            const isHighlighted = diceList[i]?.isHighlighted || r.isHighlighted;

            if (sides === 20 && !isDiscarded) {
              if (r.value === 20) hasNat20 = true;
              if (r.value === 1) hasNat1 = true;
            }

            return {
              sides,
              value: r.value,
              isDiscarded,
              isHighlighted,
            };
          });

          const activeCountValues = diceResults
            .filter((d) => !d.isDiscarded)
            .reduce((acc, curr) => acc + curr.value, 0);

          const calculatedTotal =
            activeBatch.total !== undefined ? activeBatch.total : activeCountValues;

          setSettledInfo({
            title: activeBatch.title || t('dice.rollResultTitle'),
            total: calculatedTotal,
            diceResults,
            isSecret: activeBatch.isSecret,
            isNat20: hasNat20,
            isNat1: hasNat1,
          });

          // Auto-fade dismiss after 3.8s
          fadeTimeoutRef.current = setTimeout(() => {
            handleClose();
          }, 3800);
        }
      }

      animFrameIdRef.current = requestAnimationFrame(animate);
    };

    if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
    animFrameIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
    };
  }, [activeBatch, is3dEnabled, isPlayerDisplay, handleResize, initThree, handleClose]);

  const handleContainerClick = () => {
    if (!settledInfo) {
      // If dice are still rolling, instant settle!
      if (physicsWorldRef.current) physicsWorldRef.current.forceSettle();
    } else {
      // If already settled, close immediately!
      handleClose();
    }
  };

  const isTray = effectiveDisplayMode === 'tray';

  return (
    <div
      ref={containerRef}
      onClick={handleContainerClick}
      title={t('dice.clickToSettleOrClose')}
      className={`fixed z-50 select-none transition-all duration-200 ${
        !isVisible
          ? 'pointer-events-none opacity-0 invisible scale-95'
          : 'pointer-events-auto opacity-100 visible scale-100'
      } ${
        isTray
          ? 'bottom-5 right-5 w-[420px] h-[300px] rounded-xl border border-border-accent bg-surface-translucent backdrop-blur-md shadow-modal flex flex-col overflow-hidden cursor-pointer'
          : 'inset-0 bg-[var(--bg-overlay)] backdrop-blur-[2px] flex flex-col items-center justify-start overflow-hidden cursor-pointer'
      }`}
    >
      {/* 3D WebGL Canvas Layer - Always mounted to preserve WebGL context */}
      <div
        className={
          isTray
            ? 'relative flex-1 w-full overflow-hidden order-2 bg-canvas'
            : 'absolute inset-0 w-full h-full'
        }
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />
      </div>

      {/* TRAY DOCK MODE UI */}
      {isTray && (
        <>
          <div
            onClick={(e) => e.stopPropagation()}
            className="order-1 h-9 px-3 border-b border-hairline bg-elevated flex items-center justify-between gap-2 flex-shrink-0 z-10"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Dices className="h-4 w-4 text-accent flex-shrink-0" />
              <span className="text-xs font-heading font-semibold text-primary truncate">
                {activeBatch?.title || t('dice.diceTray')}
              </span>
            </div>

            <div className="flex items-center gap-1 flex-shrink-0">
              {activeBatch?.isSecret && (
                <Badge variant="damage" size="sm" icon={<EyeOff className="h-2.5 w-2.5" />} className="uppercase">
                  {t('dice.secretShort')}
                </Badge>
              )}
              <Button
                variant="icon"
                size="xs"
                onClick={toggleDisplayMode}
                title={t('dice.expandFullscreen')}
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="icon"
                size="xs"
                onClick={handleClose}
                title={t('common.close')}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {settledInfo && (
            <div className="order-3 px-3 py-2 border-t border-hairline bg-surface-translucent flex items-center justify-between gap-2 flex-shrink-0 z-10 animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <span className="text-2xl font-bold font-mono tabular-nums text-accent">
                  {settledInfo.total}
                </span>
                {settledInfo.isNat20 && (
                  <Badge variant="heal" size="sm" icon={<Sparkles className="h-3 w-3" />} className="uppercase">
                    {t('dice.critHitShort')}
                  </Badge>
                )}
                {settledInfo.isNat1 && (
                  <Badge variant="damage" size="sm" className="uppercase">
                    {t('dice.fumble1Short')}
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap gap-1 max-w-[220px] justify-end">
                {settledInfo.diceResults.map((dr, idx) => (
                  <span
                    key={idx}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-mono tabular-nums font-semibold border ${
                      dr.isDiscarded
                        ? 'bg-elevated border-hairline text-dim line-through opacity-50'
                        : dr.isHighlighted
                        ? 'bg-active border-border-accent text-accent'
                        : 'bg-elevated border-hairline text-primary'
                    }`}
                  >
                    <span className="text-[9px] text-muted">d{dr.sides}:</span>
                    <span>{dr.value}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* FULLSCREEN CINEMATIC MODE UI */}
      {!isTray && (
        <div className="relative z-10 w-full flex flex-col items-center">
          <div
            onClick={(e) => e.stopPropagation()}
            className="mt-3 flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-translucent border border-hairline backdrop-blur-md shadow-panel"
          >
            <Dices className="h-4 w-4 text-accent" />
            <span className="text-xs font-semibold text-primary">
              {activeBatch?.title || t('dice.roll3dTitle')}
            </span>
            {activeBatch?.isSecret && (
              <Badge variant="damage" size="sm" icon={<EyeOff className="h-2.5 w-2.5" />} className="uppercase">
                {t('dice.secretShort')}
              </Badge>
            )}
            {!isPlayerDisplay && (
              <Button
                variant="icon"
                size="xs"
                onClick={toggleDisplayMode}
                title={t('dice.minimizeTray')}
                className="ml-1"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </Button>
            )}
            <Button
              variant="icon"
              size="xs"
              onClick={handleClose}
              title={t('common.close')}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>

          {settledInfo && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-6 pointer-events-auto max-w-md w-full mx-4 rounded-xl border border-border-accent bg-surface-solid p-4 shadow-modal text-center animate-in zoom-in-95 duration-200"
            >
              <div className="flex items-center justify-between border-b border-hairline pb-2 mb-2 gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Dices className="h-5 w-5 text-accent flex-shrink-0" />
                  <h3 className="text-xs sm:text-sm font-semibold font-heading tracking-wide text-primary truncate">
                    {settledInfo.title}
                  </h3>
                </div>
                {settledInfo.isSecret && (
                  <Badge variant="damage" size="sm" icon={<EyeOff className="h-3 w-3" />} className="uppercase tracking-wider flex-shrink-0">
                    {t('dice.secretShort')}
                  </Badge>
                )}
              </div>

              <div className="flex items-center justify-center gap-4 my-2">
                <div className="text-5xl font-bold font-mono tabular-nums text-accent">
                  {settledInfo.total}
                </div>

                {settledInfo.diceResults.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 max-w-[220px] justify-start">
                    {settledInfo.diceResults.map((dr, idx) => (
                      <span
                        key={idx}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-mono tabular-nums font-semibold border ${
                          dr.isDiscarded
                            ? 'bg-elevated border-hairline text-dim line-through opacity-50'
                            : dr.isHighlighted
                            ? 'bg-active border-border-accent text-accent'
                            : 'bg-elevated border-hairline text-primary'
                        }`}
                      >
                        <span className="text-muted text-[10px]">d{dr.sides}:</span>
                        <span>{dr.value}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {settledInfo.isNat20 && (
                <div className="mt-2 text-xs font-semibold text-semantic-heal flex items-center justify-center gap-1">
                  <Sparkles className="h-4 w-4" /> {t('dice.critHitShortBanner')}
                </div>
              )}
              {settledInfo.isNat1 && (
                <div className="mt-2 text-xs font-semibold text-semantic-damage flex items-center justify-center gap-1">
                  {t('dice.critMissShortBanner')}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
