import React, { useState, useEffect, useRef } from 'react';
import Konva from 'konva';
import {
  Layer,
  Group as KonvaGroup,
  Image as KonvaImage,
  Circle as KonvaCircle,
  Rect as KonvaRect,
  Text as KonvaText,
  Line as KonvaLine,
} from 'react-konva';
import {
  GridType,
  Wall,
  StandaloneToken,
  MapTool,
  isWallBlockingMovement,
} from '../../../types/map';
import { useCombatStore } from '../../../store/combatStore';
import { getLocalizedName, useTranslation } from '../../../i18n';
import {
  calculateAuraPixelRadius,
  getEffectiveAuras,
} from '../../../engine/effectStackEngine';
import { resolveTokenUrl } from '../../../services/tokenResolver';
import {
  checkLineIntersection,
  snapToHexPointy,
  snapToHexFlat,
} from '../../../utils/mapGeometry';
import { getTokenScale } from '../utils/rulerMath';
import { useKonvaImage } from '../hooks/useKonvaImage';

const CombatantTokenNode = React.memo(function CombatantTokenNode({
  c,
  gridCellSize,
  gridType = 'square',
  walls = [],
  isMasterView,
  activeTool,
  isTarget,
  isSelected,
  isActiveTurn,
  onInspect,
  onAttack,
  onTarget,
  onPositionChange,
  onHover,
}: {
  c: any;
  gridCellSize: number;
  gridType?: GridType;
  walls?: Wall[];
  isMasterView: boolean;
  activeTool: string;
  isTarget: boolean;
  isSelected: boolean;
  isActiveTurn: boolean;
  onInspect: () => void;
  onAttack: () => void;
  onTarget: () => void;
  onPositionChange: (x: number, y: number) => void;
  onHover: (combatant: any | null, pos?: { x: number; y: number }) => void;
}) {
  const { t, language } = useTranslation();
  const groupRef = useRef<any>(null);
  const haloGroupRef = useRef<any>(null);
  const beaconGroupRef = useRef<any>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const x = c.tokenX ?? 100;
  const y = c.tokenY ?? 100;
  const scaleMod = getTokenScale(c);
  const tokenRadius = (gridCellSize / 2) * scaleMod;

  useEffect(() => {
    if (!isMasterView && groupRef.current) {
      groupRef.current.to({
        x,
        y,
        duration: 0.15,
        easing: Konva.Easings.EaseOut,
      });
    }
  }, [x, y, isMasterView]);

  useEffect(() => {
    if (!isSelected && !isActiveTurn) return;

    const node = haloGroupRef.current || beaconGroupRef.current;
    const layer = node?.getLayer();
    if (!layer) return;

    const anim = new Konva.Animation((frame) => {
      if (!frame) return;
      const time = frame.time;

      if (haloGroupRef.current) {
        const pulse = Math.sin(time * 0.005);
        const s = 1 + 0.06 * pulse;
        haloGroupRef.current.scale({ x: s, y: s });
        haloGroupRef.current.opacity(0.75 + 0.25 * pulse);
      }

      if (beaconGroupRef.current) {
        beaconGroupRef.current.rotation((time * 0.06) % 360);
      }
    }, layer);

    anim.start();
    return () => {
      anim.stop();
    };
  }, [isSelected, isActiveTurn]);

  const combatantEffects = useCombatStore((s) => s.activeEffects[c.id]) || [];
  const effectAuras = getEffectiveAuras(combatantEffects);
  const directAura = (c as any).aura?.enabled
    ? [
        {
          radiusFeet: (c as any).aura.radiusFeet || 10,
          color: (c as any).aura.color || '#3B82F6',
          opacity: (c as any).aura.opacity ?? 0.22,
          pulsing: (c as any).aura.pulsing,
          effectName: t('map.tokenAuraDefaultName'),
        },
      ]
    : [];
  const auras = [...effectAuras, ...directAura];

  const tokenUrl = resolveTokenUrl(c.name, c.nameRu, c.tokenUrl || c.avatarUrl);
  const tokenImg = useKonvaImage(tokenUrl);
  const initials = (getLocalizedName(c, language) || '??').slice(0, 2).toUpperCase();

  if (!isMasterView && c.tokenVisibleToPlayers === false) {
    return null;
  }

  return (
    <KonvaGroup
      ref={groupRef}
      x={x}
      y={y}
      opacity={c.tokenVisibleToPlayers === false ? 0.55 : 1}
      draggable={isMasterView && activeTool === 'select'}
      listening={isMasterView}
      onDragStart={() => {
        setIsDragging(true);
      }}
      onDragEnd={(e) => {
        setIsDragging(false);
        const cellSize = gridCellSize > 0 ? gridCellSize : 50;
        let snappedX: number;
        let snappedY: number;

        if (gridType === 'hex-pointy') {
          const snapped = snapToHexPointy(e.target.x(), e.target.y(), cellSize);
          snappedX = snapped.x;
          snappedY = snapped.y;
        } else if (gridType === 'hex-flat') {
          const snapped = snapToHexFlat(e.target.x(), e.target.y(), cellSize);
          snappedX = snapped.x;
          snappedY = snapped.y;
        } else {
          const isEven = Math.round(scaleMod) % 2 === 0;
          snappedX = isEven
            ? Math.round(e.target.x() / cellSize) * cellSize
            : Math.floor(e.target.x() / cellSize) * cellSize + cellSize / 2;
          snappedY = isEven
            ? Math.round(e.target.y() / cellSize) * cellSize
            : Math.floor(e.target.y() / cellSize) * cellSize + cellSize / 2;
        }

        if (walls && walls.length > 0) {
          const oldX = c.tokenX ?? 100;
          const oldY = c.tokenY ?? 100;
          const hasCollision = walls.some((wall) => {
            if (!isWallBlockingMovement(wall)) return false;
            return checkLineIntersection(
              { x: oldX, y: oldY },
              { x: snappedX, y: snappedY },
              wall.p1,
              wall.p2
            );
          });

          if (hasCollision) {
            e.target.position({ x: oldX, y: oldY });
            return;
          }
        }

        e.target.position({ x: snappedX, y: snappedY });
        onPositionChange(snappedX, snappedY);
      }}
      onClick={() => {
        if (activeTool === 'draw' || activeTool === 'eraser') return;
        onInspect();
      }}
      onDblClick={() => {
        if (activeTool === 'draw' || activeTool === 'eraser') return;
        onAttack();
      }}
      onContextMenu={(e) => {
        e.evt.preventDefault();
        if (activeTool === 'draw' || activeTool === 'eraser') return;
        onTarget();
      }}
      onMouseEnter={(e) => {
        setIsHovered(true);
        if (!isMasterView) return;
        const stage = e.target.getStage();
        const pos = stage?.getPointerPosition() || { x, y };
        onHover(c, pos);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        if (!isMasterView) return;
        onHover(null);
      }}
    >
      {auras.map((aura, aIdx) => {
        const auraPx = calculateAuraPixelRadius(aura.radiusFeet, gridCellSize);
        if (auraPx <= 0) return null;
        return (
          <KonvaGroup key={`c-aura-${aIdx}`} listening={false}>
            <KonvaCircle
              radius={auraPx}
              fill={aura.color}
              opacity={aura.opacity ?? 0.22}
              listening={false}
            />
            <KonvaCircle
              radius={auraPx}
              stroke={aura.color}
              strokeWidth={2}
              dash={[8, 5]}
              opacity={Math.min(1, (aura.opacity ?? 0.22) + 0.45)}
              shadowColor={aura.color}
              shadowBlur={6}
              listening={false}
            />
            <KonvaCircle
              radius={Math.max(4, auraPx - 3)}
              stroke={aura.color}
              strokeWidth={1}
              opacity={Math.min(1, (aura.opacity ?? 0.22) + 0.2)}
              listening={false}
            />
          </KonvaGroup>
        );
      })}

      {(isHovered || isDragging) && scaleMod >= 2 && (
        <KonvaGroup listening={false}>
          <KonvaRect
            x={-tokenRadius}
            y={-tokenRadius}
            width={tokenRadius * 2}
            height={tokenRadius * 2}
            fill={c.isPlayer ? 'rgba(16, 185, 129, 0.22)' : 'rgba(224, 26, 34, 0.22)'}
            stroke={c.isPlayer ? '#10B981' : '#E01A22'}
            strokeWidth={2}
            dash={[6, 4]}
            cornerRadius={4}
            listening={false}
          />
          {Array.from({ length: Math.round(scaleMod) - 1 }).map((_, idx) => {
            const lineOffset = -tokenRadius + (idx + 1) * gridCellSize;
            return (
              <KonvaGroup key={`footprint-line-${idx}`} listening={false}>
                <KonvaLine
                  points={[lineOffset, -tokenRadius, lineOffset, tokenRadius]}
                  stroke={c.isPlayer ? 'rgba(16, 185, 129, 0.5)' : 'rgba(224, 26, 34, 0.5)'}
                  strokeWidth={1.5}
                  dash={[4, 3]}
                  listening={false}
                />
                <KonvaLine
                  points={[-tokenRadius, lineOffset, tokenRadius, lineOffset]}
                  stroke={c.isPlayer ? 'rgba(16, 185, 129, 0.5)' : 'rgba(224, 26, 34, 0.5)'}
                  strokeWidth={1.5}
                  dash={[4, 3]}
                  listening={false}
                />
              </KonvaGroup>
            );
          })}
          <KonvaRect
            x={-tokenRadius + 4}
            y={-tokenRadius + 4}
            width={52}
            height={16}
            fill="rgba(0, 0, 0, 0.8)"
            stroke={c.isPlayer ? 'rgba(16, 185, 129, 0.7)' : 'rgba(224, 26, 34, 0.7)'}
            strokeWidth={1}
            cornerRadius={2}
            listening={false}
          />
          <KonvaText
            text={`${Math.round(scaleMod)}×${Math.round(scaleMod)} (${Math.round(scaleMod) ** 2} ${t('map.squaresShort')})`}
            x={-tokenRadius + 6}
            y={-tokenRadius + 7}
            fontSize={9}
            fontFamily="monospace"
            fontStyle="bold"
            fill={c.isPlayer ? '#A7F3D0' : '#FECACA'}
            listening={false}
          />
        </KonvaGroup>
      )}

      {isActiveTurn && (
        <KonvaGroup listening={false}>
          <KonvaCircle
            radius={tokenRadius + 6}
            fill="rgba(245, 158, 11, 0.22)"
            stroke="rgba(217, 119, 6, 0.5)"
            strokeWidth={1}
            listening={false}
          />
          <KonvaGroup ref={beaconGroupRef} listening={false}>
            <KonvaCircle
              radius={tokenRadius + 7}
              stroke="#F59E0B"
              strokeWidth={2.5}
              dash={[10, 6]}
              shadowColor="#F59E0B"
              shadowBlur={8}
              listening={false}
            />
            <KonvaLine
              points={[0, -(tokenRadius + 14), 0, -(tokenRadius + 7)]}
              stroke="#FCD34D"
              strokeWidth={3}
              lineCap="round"
              listening={false}
            />
            <KonvaLine
              points={[tokenRadius + 7, 0, tokenRadius + 14, 0]}
              stroke="#FCD34D"
              strokeWidth={3}
              lineCap="round"
              listening={false}
            />
            <KonvaLine
              points={[0, tokenRadius + 7, 0, tokenRadius + 14]}
              stroke="#FCD34D"
              strokeWidth={3}
              lineCap="round"
              listening={false}
            />
            <KonvaLine
              points={[-(tokenRadius + 14), 0, -(tokenRadius + 7), 0]}
              stroke="#FCD34D"
              strokeWidth={3}
              lineCap="round"
              listening={false}
            />
          </KonvaGroup>
        </KonvaGroup>
      )}

      {isSelected && (
        <KonvaGroup ref={haloGroupRef} listening={false}>
          <KonvaCircle
            radius={tokenRadius + 6}
            stroke="#06B6D4"
            strokeWidth={2.5}
            shadowColor="#06B6D4"
            shadowBlur={10}
            shadowOpacity={0.8}
            listening={false}
          />
          <KonvaCircle
            radius={tokenRadius + 3}
            stroke="#F59E0B"
            strokeWidth={1.5}
            dash={[5, 4]}
            shadowColor="#F59E0B"
            shadowBlur={4}
            listening={false}
          />
          <KonvaCircle
            radius={tokenRadius + 5}
            fill="rgba(6, 182, 212, 0.12)"
            listening={false}
          />
        </KonvaGroup>
      )}

      {isTarget && (
        <KonvaCircle
          radius={tokenRadius + 2}
          stroke="#E01A22"
          strokeWidth={1.5}
          dash={[4, 4]}
          listening={false}
        />
      )}

      {tokenImg ? (
        <KonvaGroup
          clipFunc={(ctx: any) => {
            ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2, false);
          }}
        >
          <KonvaImage
            image={tokenImg}
            x={-tokenRadius}
            y={-tokenRadius}
            width={tokenRadius * 2}
            height={tokenRadius * 2}
          />
        </KonvaGroup>
      ) : (
        <>
          <KonvaCircle
            radius={tokenRadius}
            fill={c.color || (c.isPlayer ? '#10B981' : '#E01A22')}
          />
          <KonvaText
            text={initials}
            fontSize={Math.max(10, tokenRadius * 0.75)}
            fontStyle="bold"
            fontFamily="monospace"
            fill="#FFFFFF"
            x={-tokenRadius * 0.55}
            y={-tokenRadius * 0.45}
            listening={false}
          />
        </>
      )}

      {(() => {
        const barY = tokenRadius + 6;
        const barWidth = Math.max(34, tokenRadius * 1.6);
        const barHeight = 4.5;
        const maxHp = Math.max(1, c.maxHp || 10);
        const hp = Math.max(0, c.hp ?? maxHp);
        const hpPercent = Math.max(0, Math.min(1, hp / maxHp));
        const hpColor = hpPercent > 0.5 ? '#10B981' : hpPercent > 0.2 ? '#EAB308' : '#EF4444';

        return (
          <KonvaGroup listening={false}>
            <KonvaRect
              x={-barWidth / 2}
              y={barY}
              width={barWidth}
              height={barHeight}
              fill="rgba(10, 14, 22, 0.88)"
              stroke="rgba(255, 255, 255, 0.25)"
              strokeWidth={0.8}
              cornerRadius={2}
              shadowColor="#000000"
              shadowBlur={2}
              shadowOpacity={0.6}
            />
            {hpPercent > 0 && (
              <KonvaRect
                x={-barWidth / 2}
                y={barY}
                width={barWidth * hpPercent}
                height={barHeight}
                fill={hpColor}
                cornerRadius={2}
              />
            )}
            {c.tempHp > 0 && (
              <KonvaRect
                x={-barWidth / 2 + barWidth * hpPercent}
                y={barY}
                width={Math.min(barWidth * (1 - hpPercent), (c.tempHp / maxHp) * barWidth)}
                height={barHeight}
                fill="#06B6D4"
                cornerRadius={2}
              />
            )}
          </KonvaGroup>
        );
      })()}

      {isMasterView && c.tokenVisibleToPlayers === false && (
        <KonvaText
          text="H"
          fontSize={10}
          fontStyle="bold"
          fill="#38BDF8"
          x={tokenRadius - 10}
          y={-tokenRadius - 2}
          listening={false}
        />
      )}

      {isMasterView && c.isDead && (
        <KonvaText
          text="X"
          fontSize={13}
          fontStyle="bold"
          fill="#EF4444"
          x={-5}
          y={-7}
          listening={false}
        />
      )}
    </KonvaGroup>
  );
});

export function StandaloneTokenNode({
  token,
  gridCellSize,
  gridType = 'square',
  walls = [],
  isMasterView,
  activeTool,
  isSelected,
  onInspect,
  onPositionChange,
  onHover,
}: {
  token: StandaloneToken;
  gridCellSize: number;
  gridType?: GridType;
  walls?: Wall[];
  isMasterView: boolean;
  activeTool: string;
  isSelected: boolean;
  onInspect: () => void;
  onPositionChange: (x: number, y: number) => void;
  onHover: (token: StandaloneToken | null, pos?: { x: number; y: number }) => void;
}) {
  const { language } = useTranslation();
  const groupRef = useRef<any>(null);
  const haloGroupRef = useRef<any>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const x = token.x ?? 100;
  const y = token.y ?? 100;
  const scaleMod = getTokenScale(token);
  const tokenRadius = (gridCellSize / 2) * scaleMod;

  useEffect(() => {
    if (!isMasterView && groupRef.current) {
      groupRef.current.to({
        x,
        y,
        duration: 0.15,
        easing: Konva.Easings.EaseOut,
      });
    }
  }, [x, y, isMasterView]);

  useEffect(() => {
    if (!isSelected) return;
    const node = haloGroupRef.current;
    const layer = node?.getLayer();
    if (!layer) return;

    const anim = new Konva.Animation((frame) => {
      if (!frame) return;
      const time = frame.time;
      if (haloGroupRef.current) {
        const pulse = Math.sin(time * 0.005);
        const s = 1 + 0.06 * pulse;
        haloGroupRef.current.scale({ x: s, y: s });
        haloGroupRef.current.opacity(0.75 + 0.25 * pulse);
      }
    }, layer);

    anim.start();
    return () => {
      anim.stop();
    };
  }, [isSelected]);

  const tokenUrl = resolveTokenUrl(token.name, token.nameRu, token.tokenUrl || token.avatarUrl);
  const tokenImg = useKonvaImage(tokenUrl);
  const initials = (getLocalizedName(token, language) || '??').slice(0, 2).toUpperCase();

  if (!isMasterView && !token.isVisibleToPlayers) {
    return null;
  }

  return (
    <KonvaGroup
      ref={groupRef}
      x={x}
      y={y}
      opacity={!token.isVisibleToPlayers ? 0.55 : 1}
      draggable={isMasterView && activeTool === 'select'}
      onDragStart={() => setIsDragging(true)}
      onDragEnd={(e) => {
        setIsDragging(false);
        const cellSize = gridCellSize > 0 ? gridCellSize : 50;
        let snappedX: number;
        let snappedY: number;

        if (gridType === 'hex-pointy') {
          const snapped = snapToHexPointy(e.target.x(), e.target.y(), cellSize);
          snappedX = snapped.x;
          snappedY = snapped.y;
        } else if (gridType === 'hex-flat') {
          const snapped = snapToHexFlat(e.target.x(), e.target.y(), cellSize);
          snappedX = snapped.x;
          snappedY = snapped.y;
        } else {
          const isEven = Math.round(scaleMod) % 2 === 0;
          snappedX = isEven
            ? Math.round(e.target.x() / cellSize) * cellSize
            : Math.floor(e.target.x() / cellSize) * cellSize + cellSize / 2;
          snappedY = isEven
            ? Math.round(e.target.y() / cellSize) * cellSize
            : Math.floor(e.target.y() / cellSize) * cellSize + cellSize / 2;
        }

        if (walls && walls.length > 0) {
          const oldX = token.x ?? 100;
          const oldY = token.y ?? 100;
          const hasCollision = walls.some((wall) => {
            if (!isWallBlockingMovement(wall)) return false;
            return checkLineIntersection(
              { x: oldX, y: oldY },
              { x: snappedX, y: snappedY },
              wall.p1,
              wall.p2
            );
          });

          if (hasCollision) {
            e.target.position({ x: oldX, y: oldY });
            return;
          }
        }

        e.target.position({ x: snappedX, y: snappedY });
        onPositionChange(snappedX, snappedY);
      }}
      onClick={() => {
        if (activeTool === 'draw' || activeTool === 'eraser' || activeTool === 'fog') return;
        onInspect();
      }}
      onTap={() => {
        if (activeTool === 'draw' || activeTool === 'eraser' || activeTool === 'fog') return;
        onInspect();
      }}
      onMouseEnter={(e) => {
        setIsHovered(true);
        if (!isMasterView) return;
        const stage = e.target.getStage();
        const pos = stage?.getPointerPosition() || { x, y };
        onHover(token, pos);
      }}
      onMouseLeave={() => {
        setIsHovered(false);
        if (!isMasterView) return;
        onHover(null);
      }}
    >
      {token.aura?.enabled &&
        token.aura.radiusFeet > 0 &&
        (() => {
          const auraPx = calculateAuraPixelRadius(token.aura.radiusFeet, gridCellSize);
          if (auraPx <= 0) return null;
          const color = token.aura.color || '#3B82F6';
          const opacity = token.aura.opacity ?? 0.22;
          return (
            <KonvaGroup listening={false}>
              <KonvaCircle radius={auraPx} fill={color} opacity={opacity} listening={false} />
              <KonvaCircle
                radius={auraPx}
                stroke={color}
                strokeWidth={2}
                dash={[8, 5]}
                opacity={Math.min(1, opacity + 0.45)}
                shadowColor={color}
                shadowBlur={6}
                listening={false}
              />
              <KonvaCircle
                radius={Math.max(4, auraPx - 3)}
                stroke={color}
                strokeWidth={1}
                opacity={Math.min(1, opacity + 0.2)}
                listening={false}
              />
            </KonvaGroup>
          );
        })()}

      {(isHovered || isDragging) && scaleMod >= 2 && (
        <KonvaGroup listening={false}>
          <KonvaRect
            x={-tokenRadius}
            y={-tokenRadius}
            width={tokenRadius * 2}
            height={tokenRadius * 2}
            fill="rgba(59, 130, 246, 0.22)"
            stroke="#3B82F6"
            strokeWidth={2}
            dash={[6, 4]}
            cornerRadius={4}
            listening={false}
          />
        </KonvaGroup>
      )}

      {isSelected && (
        <KonvaGroup ref={haloGroupRef} listening={false}>
          <KonvaCircle
            radius={tokenRadius + 6}
            stroke="#3B82F6"
            strokeWidth={2.5}
            shadowColor="#3B82F6"
            shadowBlur={10}
            shadowOpacity={0.8}
            listening={false}
          />
          <KonvaCircle
            radius={tokenRadius + 3}
            stroke="#60A5FA"
            strokeWidth={1.5}
            dash={[5, 4]}
            shadowColor="#60A5FA"
            shadowBlur={4}
            listening={false}
          />
          <KonvaCircle
            radius={tokenRadius + 5}
            fill="rgba(59, 130, 246, 0.15)"
            listening={false}
          />
        </KonvaGroup>
      )}

      {tokenImg ? (
        <KonvaGroup
          clipFunc={(ctx: any) => {
            ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2, false);
          }}
        >
          <KonvaImage
            image={tokenImg}
            x={-tokenRadius}
            y={-tokenRadius}
            width={tokenRadius * 2}
            height={tokenRadius * 2}
          />
        </KonvaGroup>
      ) : (
        <>
          <KonvaCircle radius={tokenRadius} fill={token.color || '#3B82F6'} />
          <KonvaText
            text={initials}
            fontSize={Math.max(10, tokenRadius * 0.75)}
            fontStyle="bold"
            fontFamily="monospace"
            fill="#FFFFFF"
            x={-tokenRadius * 0.55}
            y={-tokenRadius * 0.45}
            listening={false}
          />
        </>
      )}

      {token.hp !== undefined &&
        token.maxHp !== undefined &&
        (() => {
          const barY = tokenRadius + 6;
          const barWidth = Math.max(34, tokenRadius * 1.6);
          const barHeight = 4.5;
          const maxHp = Math.max(1, token.maxHp);
          const hp = Math.max(0, token.hp);
          const hpPercent = Math.max(0, Math.min(1, hp / maxHp));
          const hpColor = hpPercent > 0.5 ? '#10B981' : hpPercent > 0.2 ? '#EAB308' : '#EF4444';

          return (
            <KonvaGroup listening={false}>
              <KonvaRect
                x={-barWidth / 2}
                y={barY}
                width={barWidth}
                height={barHeight}
                fill="rgba(10, 14, 22, 0.88)"
                stroke="rgba(255, 255, 255, 0.25)"
                strokeWidth={0.8}
                cornerRadius={2}
              />
              {hpPercent > 0 && (
                <KonvaRect
                  x={-barWidth / 2}
                  y={barY}
                  width={barWidth * hpPercent}
                  height={barHeight}
                  fill={hpColor}
                  cornerRadius={2}
                />
              )}
            </KonvaGroup>
          );
        })()}

      {isMasterView && !token.isVisibleToPlayers && (
        <KonvaText
          text="H"
          fontSize={10}
          fontStyle="bold"
          fill="#38BDF8"
          x={tokenRadius - 10}
          y={-tokenRadius - 2}
          listening={false}
        />
      )}
    </KonvaGroup>
  );
}

interface TokensLayerProps {
  mapTokens: StandaloneToken[];
  combatants: any[];
  gridCellSize: number;
  gridType: GridType;
  walls: Wall[];
  isMasterView: boolean;
  activeTool: MapTool;
  selectedMapTokenId: string | null;
  inspectedCombatantId: string | null;
  activeCombatantId: string | null;
  currentTargetId: string | null;
  isTargetingMode: boolean;
  pendingAttackerId: string | null;
  pendingAttackAction: any;
  onInspectStandaloneToken: (id: string) => void;
  onMoveStandaloneToken: (id: string, x: number, y: number) => void;
  onInspectCombatant: (id: string) => void;
  onExecuteTargetedStrike: (attackerId: string, targetId: string, action: any) => void;
  onAttackCombatant: (id: string) => void;
  onTargetCombatant: (id: string) => void;
  onMoveCombatant: (id: string, x: number, y: number) => void;
  onHoverCombatant: (combatant: any | null, pos?: { x: number; y: number }) => void;
}

export function TokensLayer({
  mapTokens,
  combatants,
  gridCellSize,
  gridType,
  walls,
  isMasterView,
  activeTool,
  selectedMapTokenId,
  inspectedCombatantId,
  activeCombatantId,
  currentTargetId,
  isTargetingMode,
  pendingAttackerId,
  pendingAttackAction,
  onInspectStandaloneToken,
  onMoveStandaloneToken,
  onInspectCombatant,
  onExecuteTargetedStrike,
  onAttackCombatant,
  onTargetCombatant,
  onMoveCombatant,
  onHoverCombatant,
}: TokensLayerProps) {
  return (
    <Layer>
      {mapTokens.map((token) => (
        <StandaloneTokenNode
          key={token.id}
          token={token}
          gridCellSize={gridCellSize}
          gridType={gridType}
          walls={walls}
          isMasterView={isMasterView}
          activeTool={activeTool}
          isSelected={token.id === selectedMapTokenId}
          onInspect={() => onInspectStandaloneToken(token.id)}
          onPositionChange={(snappedX, snappedY) => onMoveStandaloneToken(token.id, snappedX, snappedY)}
          onHover={() => {}}
        />
      ))}

      {combatants.map((c) => {
        const isTarget = c.id === currentTargetId;
        return (
          <CombatantTokenNode
            key={c.id}
            c={c}
            gridCellSize={gridCellSize}
            gridType={gridType}
            walls={walls}
            isMasterView={isMasterView}
            activeTool={activeTool}
            isTarget={isTarget}
            isSelected={c.id === inspectedCombatantId}
            isActiveTurn={c.id === activeCombatantId}
            onInspect={() => {
              if (isTargetingMode && pendingAttackerId && pendingAttackAction) {
                onExecuteTargetedStrike(pendingAttackerId, c.id, pendingAttackAction);
                return;
              }
              onInspectCombatant(c.id);
            }}
            onAttack={() => onAttackCombatant(c.id)}
            onTarget={() => onTargetCombatant(c.id)}
            onPositionChange={(snappedX, snappedY) => onMoveCombatant(c.id, snappedX, snappedY)}
            onHover={(combatant, pos) => {
              if (!isMasterView) return;
              onHoverCombatant(combatant, pos);
            }}
          />
        );
      })}
    </Layer>
  );
}
