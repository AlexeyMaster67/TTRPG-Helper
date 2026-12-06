import { useState, useEffect, useMemo } from 'react';
import {
  Layer,
  Group as KonvaGroup,
  Circle as KonvaCircle,
  Rect as KonvaRect,
  Shape as KonvaShape,
} from 'react-konva';
import { LightSource, StandaloneToken, Wall, MapTool } from '../../../types/map';
import {
  computeVisibilityPolygon,
  feetToPixels,
  getFlickerFactor,
  hexToRgba,
  getTokenDarkvisionFeet,
  DND_LIGHT_PRESETS,
} from '../../../engine/lightingEngine';

interface LightingLayerProps {
  lights: LightSource[];
  isLightingEnabled: boolean;
  ambientDarkness: number;
  selectedLightId: string | null;
  activeLightPresetId: string;
  activeTool: MapTool;
  pointerPos: { x: number; y: number } | null;
  walls: Wall[];
  combatants: any[];
  mapTokens: StandaloneToken[];
  gridCellSize: number;
  imageWidth: number;
  imageHeight: number;
  isMasterView: boolean;
  onUpdateLight: (id: string, updates: Partial<LightSource>) => void;
  onSelectLight: (id: string | null) => void;
}

export function LightingLayer({
  lights,
  isLightingEnabled,
  ambientDarkness,
  selectedLightId,
  activeLightPresetId,
  activeTool,
  pointerPos,
  walls,
  combatants,
  mapTokens,
  gridCellSize,
  imageWidth,
  imageHeight,
  isMasterView,
  onUpdateLight,
  onSelectLight,
}: LightingLayerProps) {
  const [flickerTick, setFlickerTick] = useState(0);

  useEffect(() => {
    const hasFlicker = lights.some((l) => l.enabled && l.flicker);
    if (!hasFlicker) return;

    const interval = setInterval(() => {
      setFlickerTick(Date.now());
    }, 100);

    return () => clearInterval(interval);
  }, [lights]);

  const lightPolygons = useMemo(() => {
    if (!isLightingEnabled && ambientDarkness <= 0) return [];

    const result: Array<{
      light: LightSource;
      origin: { x: number; y: number };
      dimRadiusPx: number;
      brightRadiusPx: number;
      poly: Array<{ x: number; y: number }>;
    }> = [];

    const now = flickerTick || Date.now();

    for (let i = 0; i < lights.length; i++) {
      const light = lights[i];
      if (!light.enabled) continue;

      let flicker = 1.0;
      if (light.flicker) {
        flicker = getFlickerFactor(light.id, now);
      }

      const dimRadiusPx = feetToPixels(light.dimRadiusFeet, gridCellSize) * flicker;
      const brightRadiusPx = feetToPixels(light.brightRadiusFeet, gridCellSize) * flicker;
      const origin = { x: light.x, y: light.y };
      const poly = computeVisibilityPolygon(origin, dimRadiusPx, walls, 72);

      result.push({ light, origin, dimRadiusPx, brightRadiusPx, poly });
    }

    return result;
  }, [lights, isLightingEnabled, ambientDarkness, walls, gridCellSize, flickerTick]);

  const visionPolygons = useMemo(() => {
    if (!isLightingEnabled && ambientDarkness <= 0) return [];

    const result: Array<{
      tokenId: string;
      origin: { x: number; y: number };
      radiusPx: number;
      poly: Array<{ x: number; y: number }>;
    }> = [];

    for (let i = 0; i < combatants.length; i++) {
      const c = combatants[i];
      if (!isMasterView && !c.isPlayer) continue;

      const darkvisionFeet = getTokenDarkvisionFeet(c) || (isMasterView ? 0 : 5);
      if (darkvisionFeet <= 0) continue;

      const radiusPx = feetToPixels(darkvisionFeet, gridCellSize);
      const origin = { x: c.tokenX ?? 100, y: c.tokenY ?? 100 };
      const poly = computeVisibilityPolygon(origin, radiusPx, walls, 60);

      result.push({ tokenId: c.id, origin, radiusPx, poly });
    }

    for (let i = 0; i < mapTokens.length; i++) {
      const tok = mapTokens[i];
      if (!isMasterView && !tok.isVisibleToPlayers) continue;

      const darkvisionFeet = getTokenDarkvisionFeet(tok);
      if (darkvisionFeet <= 0) continue;

      const radiusPx = feetToPixels(darkvisionFeet, gridCellSize);
      const origin = { x: tok.x, y: tok.y };
      const poly = computeVisibilityPolygon(origin, radiusPx, walls, 60);

      result.push({ tokenId: tok.id, origin, radiusPx, poly });
    }

    return result;
  }, [combatants, mapTokens, isLightingEnabled, ambientDarkness, walls, gridCellSize, isMasterView]);

  return (
    <>
      {(isLightingEnabled || ambientDarkness > 0) && (
        <>
          <Layer
            opacity={isMasterView ? Math.min(ambientDarkness, 0.6) : ambientDarkness}
            listening={false}
          >
            <KonvaRect
              x={-5000}
              y={-5000}
              width={Math.max(15000, (imageWidth || 2000) + 10000)}
              height={Math.max(15000, (imageHeight || 2000) + 10000)}
              fill="#05070B"
              listening={false}
            />

            {lightPolygons.map(({ light, origin, dimRadiusPx, brightRadiusPx, poly }) => (
              <KonvaShape
                key={`light-mask-${light.id}`}
                globalCompositeOperation="destination-out"
                sceneFunc={(ctx) => {
                  if (!poly || poly.length < 3) return;
                  const nativeCtx = ctx._context;
                  nativeCtx.beginPath();
                  nativeCtx.moveTo(poly[0].x, poly[0].y);
                  for (let i = 1; i < poly.length; i++) {
                    nativeCtx.lineTo(poly[i].x, poly[i].y);
                  }
                  nativeCtx.closePath();

                  const grad = nativeCtx.createRadialGradient(
                    origin.x,
                    origin.y,
                    0,
                    origin.x,
                    origin.y,
                    dimRadiusPx
                  );
                  const brightRatio = Math.max(
                    0.05,
                    Math.min(0.95, brightRadiusPx / dimRadiusPx)
                  );
                  grad.addColorStop(0, `rgba(0, 0, 0, ${light.intensity})`);
                  grad.addColorStop(brightRatio, `rgba(0, 0, 0, ${light.intensity * 0.95})`);
                  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

                  nativeCtx.fillStyle = grad;
                  nativeCtx.fill();
                }}
                listening={false}
              />
            ))}

            {visionPolygons.map(({ tokenId, origin, radiusPx, poly }) => (
              <KonvaShape
                key={`vision-mask-${tokenId}`}
                globalCompositeOperation="destination-out"
                sceneFunc={(ctx) => {
                  if (!poly || poly.length < 3) return;
                  const nativeCtx = ctx._context;
                  nativeCtx.beginPath();
                  nativeCtx.moveTo(poly[0].x, poly[0].y);
                  for (let i = 1; i < poly.length; i++) {
                    nativeCtx.lineTo(poly[i].x, poly[i].y);
                  }
                  nativeCtx.closePath();

                  const grad = nativeCtx.createRadialGradient(
                    origin.x,
                    origin.y,
                    0,
                    origin.x,
                    origin.y,
                    radiusPx
                  );
                  grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
                  grad.addColorStop(0.7, 'rgba(0, 0, 0, 0.5)');
                  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

                  nativeCtx.fillStyle = grad;
                  nativeCtx.fill();
                }}
                listening={false}
              />
            ))}
          </Layer>

          <Layer opacity={isMasterView ? 0.65 : 0.85} listening={false}>
            {lightPolygons.map(({ light, origin, dimRadiusPx, brightRadiusPx, poly }) => (
              <KonvaShape
                key={`light-glow-${light.id}`}
                sceneFunc={(ctx) => {
                  if (!poly || poly.length < 3) return;
                  const nativeCtx = ctx._context;
                  nativeCtx.beginPath();
                  nativeCtx.moveTo(poly[0].x, poly[0].y);
                  for (let i = 1; i < poly.length; i++) {
                    nativeCtx.lineTo(poly[i].x, poly[i].y);
                  }
                  nativeCtx.closePath();

                  const grad = nativeCtx.createRadialGradient(
                    origin.x,
                    origin.y,
                    0,
                    origin.x,
                    origin.y,
                    dimRadiusPx
                  );
                  const brightRatio = Math.max(
                    0.05,
                    Math.min(0.95, brightRadiusPx / dimRadiusPx)
                  );
                  grad.addColorStop(0, hexToRgba(light.color, 0.35 * light.intensity));
                  grad.addColorStop(brightRatio, hexToRgba(light.color, 0.18 * light.intensity));
                  grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');

                  nativeCtx.fillStyle = grad;
                  nativeCtx.fill();
                }}
                listening={false}
              />
            ))}
          </Layer>
        </>
      )}

      {isMasterView && lights.length > 0 && (
        <Layer>
          {lights.map((light) => {
            const isSelected = selectedLightId === light.id;
            const dimRadiusPx = feetToPixels(light.dimRadiusFeet, gridCellSize);
            const brightRadiusPx = feetToPixels(light.brightRadiusFeet, gridCellSize);

            return (
              <KonvaGroup
                key={`light-gizmo-${light.id}`}
                x={light.x}
                y={light.y}
                draggable={activeTool === 'select'}
                onDragEnd={(e) => {
                  onUpdateLight(light.id, {
                    x: Math.round(e.target.x()),
                    y: Math.round(e.target.y()),
                  });
                }}
                onClick={(e) => {
                  e.cancelBubble = true;
                  onSelectLight(light.id);
                }}
              >
                {isSelected && (
                  <>
                    <KonvaCircle
                      radius={brightRadiusPx}
                      stroke="#F59E0B"
                      strokeWidth={1.5}
                      dash={[6, 4]}
                      listening={false}
                    />
                    <KonvaCircle
                      radius={dimRadiusPx}
                      stroke="#D97706"
                      strokeWidth={1}
                      dash={[8, 6]}
                      opacity={0.65}
                      listening={false}
                    />
                  </>
                )}

                <KonvaCircle
                  radius={isSelected ? 16 : 12}
                  fill={light.color}
                  opacity={light.enabled ? 0.35 : 0.1}
                />

                <KonvaCircle
                  radius={isSelected ? 10 : 8}
                  fill={light.enabled ? light.color : '#6B7280'}
                  stroke={isSelected ? '#FFFFFF' : '#1E293B'}
                  strokeWidth={isSelected ? 2 : 1.5}
                  shadowColor="#000000"
                  shadowBlur={4}
                  shadowOpacity={0.6}
                />

                {light.attachedTokenId && (
                  <KonvaCircle
                    x={6}
                    y={-6}
                    radius={3}
                    fill="#10B981"
                    stroke="#064E3B"
                    strokeWidth={1}
                  />
                )}
              </KonvaGroup>
            );
          })}
        </Layer>
      )}

      {isMasterView && activeTool === 'light' && pointerPos && (
        <Layer listening={false}>
          <KonvaCircle
            x={pointerPos.x}
            y={pointerPos.y}
            radius={feetToPixels(
              DND_LIGHT_PRESETS.find((p) => p.id === activeLightPresetId)?.brightRadiusFeet || 20,
              gridCellSize
            )}
            stroke="#F59E0B"
            strokeWidth={1.5}
            dash={[6, 4]}
            opacity={0.6}
            listening={false}
          />
          <KonvaCircle
            x={pointerPos.x}
            y={pointerPos.y}
            radius={feetToPixels(
              DND_LIGHT_PRESETS.find((p) => p.id === activeLightPresetId)?.dimRadiusFeet || 40,
              gridCellSize
            )}
            stroke="#D97706"
            strokeWidth={1}
            dash={[8, 6]}
            opacity={0.4}
            listening={false}
          />
          <KonvaCircle
            x={pointerPos.x}
            y={pointerPos.y}
            radius={10}
            fill="#FFA726"
            opacity={0.7}
            listening={false}
          />
        </Layer>
      )}
    </>
  );
}
