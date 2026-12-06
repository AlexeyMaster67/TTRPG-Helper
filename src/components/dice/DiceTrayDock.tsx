import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useDice3dStore } from '../../store/dice3dStore';
import { useTranslation } from '../../i18n';
import { DicePhysicsWorld } from '../../engine/dice3d/dicePhysicsWorld';
import { DiceType } from '../../engine/dice3d/types';
import { audioService } from '../../services/audioService';
import { Dices, Maximize2, X, EyeOff, Sparkles, AlertTriangle } from 'lucide-react';
import { isWebGLSupported } from './Dice3dOverlay';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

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

export const DiceTrayDock: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeBatch = useDice3dStore((s) => s.activeBatch);
  const is3dEnabled = useDice3dStore((s) => s.is3dEnabled);
  const displayMode = useDice3dStore((s) => s.displayMode);
  const setDisplayMode = useDice3dStore((s) => s.setDisplayMode);
  const clearActiveBatch = useDice3dStore((s) => s.clearActiveBatch);

  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [isSettled, setIsSettled] = useState(false);
  const [settledInfo, setSettledInfo] = useState<SettleDisplayInfo | null>(null);

  // References for Three.js & Cannon
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const physicsWorldRef = useRef<DicePhysicsWorld | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const fadeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTimeRef = useRef<number>(0);

  // Initialize Three.js scene tuned for compact tray dock
  useEffect(() => {
    if (!isWebGLSupported()) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;
    } catch {
      return;
    }

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Tactical Tray Dimensions: width: 16, depth: 11, height: 14
    const camera = new THREE.PerspectiveCamera(44, 420 / 240, 0.1, 100);
    camera.position.set(0, 18, 13);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Ambient + Rim Lighting for Tray
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xfff3db, 2.4);
    dirLight1.position.set(8, 22, 10);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 1024;
    dirLight1.shadow.mapSize.height = 1024;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa5c9ff, 1.1);
    dirLight2.position.set(-10, 16, -8);
    scene.add(dirLight2);

    const physics = new DicePhysicsWorld(scene, { width: 16, depth: 11, height: 14 });
    physicsWorldRef.current = physics;

    const handleResize = () => {
      if (!rendererRef.current || !cameraRef.current || !containerRef.current) return;
      const rect = canvas.getBoundingClientRect();
      const width = rect.width || 420;
      const height = rect.height || 240;
      rendererRef.current.setSize(width, height, false);
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
    };

    handleResize();

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
      if (physicsWorldRef.current) physicsWorldRef.current.destroy();
      if (rendererRef.current) rendererRef.current.dispose();
    };
  }, []);

  // Handle new incoming batch for Tray mode
  useEffect(() => {
    if (!activeBatch || !is3dEnabled || displayMode !== 'tray') {
      setIsVisible(false);
      return;
    }

    if (!isWebGLSupported() || !physicsWorldRef.current || !sceneRef.current) {
      return;
    }

    // Clear any previous fade timeout
    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }

    setSettledInfo(null);
    setIsSettled(false);
    setIsVisible(true);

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
        activeBatch.theme || 'classic',
        idx,
        diceList.length,
        {
          isDiscarded: d.isDiscarded,
          isHighlighted: d.isHighlighted,
        }
      );
    });

    // Start animation loop
    lastTimeRef.current = performance.now();
    let settledProcessed = false;

    const handleSettledState = () => {
      if (settledProcessed) return;
      settledProcessed = true;
      setIsSettled(true);

      const results = physics.getResults();
      let hasNat20 = false;
      let hasNat1 = false;

      const diceResults = results.map((r, i) => {
        const item = diceList[i];
        const is20 = item?.sides === 20;
        if (is20 && r.value === 20 && !item?.isDiscarded) hasNat20 = true;
        if (is20 && r.value === 1 && !item?.isDiscarded) hasNat1 = true;

        return {
          sides: item?.sides || 20,
          value: r.value,
          isDiscarded: item?.isDiscarded,
          isHighlighted: item?.isHighlighted,
        };
      });

      // Sound triggers for Crits
      if (hasNat20) {
        audioService.playCriticalHit();
      } else if (hasNat1) {
        audioService.playSadHorn();
      }

      // Calculate total: prioritize non-discarded dice if advantage/disadvantage
      let calculatedTotal = activeBatch.total;
      if (calculatedTotal === undefined) {
        const keptDice = diceResults.filter((d) => !d.isDiscarded);
        const sourceList = keptDice.length > 0 ? keptDice : diceResults;
        calculatedTotal = sourceList.reduce((acc, curr) => acc + curr.value, 0);
      }

      setSettledInfo({
        title: activeBatch.title || t('dice.defaultRollTitle'),
        total: calculatedTotal,
        diceResults,
        isSecret: activeBatch.isSecret,
        isNat20: hasNat20,
        isNat1: hasNat1,
      });

      // Auto dismiss after 3.5 seconds
      fadeTimeoutRef.current = setTimeout(() => {
        handleDismiss();
      }, 3500);
    };

    const animate = (currentTime: number) => {
      const dt = (currentTime - lastTimeRef.current) / 1000;
      lastTimeRef.current = currentTime;

      physics.step(dt);

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }

      if (physics.isAllSettled()) {
        handleSettledState();
      }

      animFrameIdRef.current = requestAnimationFrame(animate);
    };

    if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
    animFrameIdRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameIdRef.current) cancelAnimationFrame(animFrameIdRef.current);
    };
  }, [activeBatch, is3dEnabled, displayMode]);

  const handleDismiss = () => {
    if (fadeTimeoutRef.current) {
      clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }
    setIsVisible(false);
    setSettledInfo(null);
    setIsSettled(false);
    if (physicsWorldRef.current) {
      physicsWorldRef.current.clear();
    }
    clearActiveBatch();
  };

  const handleTrayClick = () => {
    // If dice are still rolling, instant skip to settle!
    if (!isSettled && physicsWorldRef.current) {
      physicsWorldRef.current.forceSettle();
    } else {
      // If already settled, click immediately closes tray
      handleDismiss();
    }
  };

  const handleSwitchToFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDisplayMode('fullscreen');
  };

  if (!is3dEnabled || !isVisible || displayMode !== 'tray') {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 z-50 w-[420px] max-w-[calc(100vw-2rem)] h-[300px] rounded-xl border border-border-accent bg-surface-translucent shadow-modal backdrop-blur-xl flex flex-col overflow-hidden select-none animate-in slide-in-from-bottom-6 fade-in duration-200"
    >
      {/* Tray Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-elevated border-b border-hairline text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Dices className="h-4 w-4 text-accent flex-shrink-0" />
          <span className="font-heading font-semibold text-primary truncate">
            {settledInfo?.title || activeBatch?.title || t('dice.diceTray')}
          </span>
        </div>

        {/* Status badges */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {activeBatch?.rollMode === 'advantage' && (
            <Badge variant="heal" size="sm" className="uppercase tracking-wider">
              {t('dice.advantage')}
            </Badge>
          )}
          {activeBatch?.rollMode === 'disadvantage' && (
            <Badge variant="damage" size="sm" className="uppercase tracking-wider">
              {t('dice.disadvantage')}
            </Badge>
          )}
          {activeBatch?.isSecret && (
            <Badge variant="damage" size="sm" icon={<EyeOff className="h-3 w-3" />} className="uppercase tracking-wider">
              {t('dice.secretShort')}
            </Badge>
          )}

          <Button
            variant="icon"
            size="xs"
            onClick={handleSwitchToFullscreen}
            title={t('dice.expandFullscreen')}
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="icon"
            size="xs"
            onClick={handleDismiss}
            title={t('dice.closeSkip')}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* 3D WebGL Canvas Tray Arena */}
      <div
        onClick={handleTrayClick}
        className="relative flex-1 w-full bg-canvas cursor-pointer group overflow-hidden"
        title={!isSettled ? t('dice.clickToSettle') : t('dice.clickToClose')}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

        {/* Subtle click prompt hint */}
        {!isSettled && (
          <div className="absolute top-2 right-2 text-[11px] text-muted bg-surface-translucent border border-hairline px-2 py-0.5 rounded-md pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
            {t('dice.clickSkipHint')}
          </div>
        )}

        {/* Nat 20 / Nat 1 Overlay Banner */}
        {settledInfo?.isNat20 && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-solid border border-semantic-heal/50 text-semantic-heal text-xs font-semibold shadow-panel pointer-events-none">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t('dice.critHitBanner')}</span>
          </div>
        )}

        {settledInfo?.isNat1 && (
          <div className="absolute top-2 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-solid border border-semantic-damage/50 text-semantic-damage text-xs font-semibold shadow-panel pointer-events-none">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{t('dice.critMissBanner')}</span>
          </div>
        )}

        {/* Bottom Settled Strip */}
        {settledInfo && (
          <div className="absolute bottom-0 inset-x-0 z-20 bg-surface-translucent backdrop-blur-md px-4 py-2.5 flex items-center justify-between border-t border-hairline animate-in slide-in-from-bottom-2 fade-in duration-200">
            <div className="flex items-baseline gap-2">
              <span className="text-xs uppercase text-muted font-semibold tracking-wider">{t('dice.totalColon')}</span>
              <span className="text-2xl font-bold font-mono tabular-nums text-accent">
                {settledInfo.total}
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto max-w-[240px] py-1">
              {settledInfo.diceResults.map((dr, idx) => (
                <span
                  key={idx}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono tabular-nums font-semibold border transition-colors ${
                    dr.isDiscarded
                      ? 'line-through opacity-40 bg-elevated border-hairline text-dim'
                      : dr.isHighlighted
                      ? 'bg-active border-border-accent text-accent'
                      : 'bg-elevated border-hairline text-primary'
                  }`}
                >
                  <span className="text-[10px] text-muted">d{dr.sides}:</span>
                  <span>{dr.value}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
