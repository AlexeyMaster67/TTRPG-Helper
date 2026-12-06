import {
  Layer,
  Group as KonvaGroup,
  Line as KonvaLine,
  Circle as KonvaCircle,
  Rect as KonvaRect,
  Text as KonvaText,
} from 'react-konva';
import { Wall, MapTool, getWallType, getDoorState } from '../../../types/map';

interface WallsLayerProps {
  walls: Wall[];
  isMasterView: boolean;
  selectedWallId: string | null;
  activeTool: MapTool;
  drawingWall: { p1: { x: number; y: number }; p2: { x: number; y: number } } | null;
  snapIndicator: { x: number; y: number } | null;
  onSelectWall: (id: string | null) => void;
  onToggleDoor: (id: string) => void;
  onToggleLockDoor: (id: string) => void;
}

export function WallsLayer({
  walls,
  isMasterView,
  selectedWallId,
  activeTool,
  drawingWall,
  snapIndicator,
  onSelectWall,
  onToggleDoor,
  onToggleLockDoor,
}: WallsLayerProps) {
  return (
    <Layer>
      {walls.map((wall) => {
        const isSelected = isMasterView && selectedWallId === wall.id;
        const rawType = getWallType(wall);
        const doorState = getDoorState(wall);
        const effectiveType =
          !isMasterView && rawType === 'secret_door' && doorState !== 'open' ? 'wall' : rawType;

        const dx = wall.p2.x - wall.p1.x;
        const dy = wall.p2.y - wall.p1.y;
        const len = Math.hypot(dx, dy) || 1;
        const midX = (wall.p1.x + wall.p2.x) / 2;
        const midY = (wall.p1.y + wall.p2.y) / 2;
        const nx = -dy / len;
        const ny = dx / len;
        const angleRad = Math.atan2(dy, dx);
        const angleDeg = (angleRad * 180) / Math.PI;
        const isDoorLike = effectiveType === 'door' || effectiveType === 'secret_door';

        return (
          <KonvaGroup
            key={wall.id}
            onClick={(e) => {
              if (!isMasterView) return;
              e.cancelBubble = true;
              if (isDoorLike) {
                if (e.evt.shiftKey) {
                  onToggleLockDoor(wall.id);
                } else {
                  onToggleDoor(wall.id);
                }
              } else {
                onSelectWall(wall.id);
              }
            }}
            onTap={(e) => {
              if (!isMasterView) return;
              e.cancelBubble = true;
              if (isDoorLike) {
                onToggleDoor(wall.id);
              } else {
                onSelectWall(wall.id);
              }
            }}
          >
            {isSelected && (
              <KonvaLine
                points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                stroke="#F5B920"
                strokeWidth={12}
                opacity={0.4}
                lineCap="round"
              />
            )}

            {effectiveType === 'wall' && (
              <>
                <KonvaLine
                  points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                  stroke="#0F172A"
                  strokeWidth={8}
                  lineCap="round"
                  hitStrokeWidth={18}
                />
                <KonvaLine
                  points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                  stroke="#64748B"
                  strokeWidth={5}
                  lineCap="round"
                />
              </>
            )}

            {effectiveType === 'window' && (
              <>
                <KonvaLine
                  points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                  stroke="#38BDF8"
                  strokeWidth={4}
                  opacity={0.8}
                  lineCap="round"
                  hitStrokeWidth={16}
                />
                <KonvaLine
                  points={[midX - nx * 7, midY - ny * 7, midX + nx * 7, midY + ny * 7]}
                  stroke="#BAE6FD"
                  strokeWidth={2}
                />
                {len >= 55 && (
                  <>
                    <KonvaLine
                      points={[
                        wall.p1.x + dx * 0.33 - nx * 6,
                        wall.p1.y + dy * 0.33 - ny * 6,
                        wall.p1.x + dx * 0.33 + nx * 6,
                        wall.p1.y + dy * 0.33 + ny * 6,
                      ]}
                      stroke="#BAE6FD"
                      strokeWidth={2}
                    />
                    <KonvaLine
                      points={[
                        wall.p1.x + dx * 0.67 - nx * 6,
                        wall.p1.y + dy * 0.67 - ny * 6,
                        wall.p1.x + dx * 0.67 + nx * 6,
                        wall.p1.y + dy * 0.67 + ny * 6,
                      ]}
                      stroke="#BAE6FD"
                      strokeWidth={2}
                    />
                  </>
                )}
              </>
            )}

            {effectiveType === 'door' && (
              <>
                {doorState === 'open' ? (
                  <>
                    <KonvaLine
                      points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                      stroke="#10B981"
                      strokeWidth={3}
                      dash={[6, 4]}
                      lineCap="round"
                      hitStrokeWidth={18}
                    />
                    <KonvaLine
                      points={[
                        wall.p1.x,
                        wall.p1.y,
                        wall.p1.x + Math.cos(angleRad - Math.PI / 3) * Math.min(len * 0.7, 28),
                        wall.p1.y + Math.sin(angleRad - Math.PI / 3) * Math.min(len * 0.7, 28),
                      ]}
                      stroke="#10B981"
                      strokeWidth={4}
                      lineCap="round"
                    />
                    <KonvaCircle
                      x={midX}
                      y={midY}
                      radius={6}
                      fill="#064E3B"
                      stroke="#10B981"
                      strokeWidth={1.5}
                    />
                    <KonvaCircle x={midX} y={midY} radius={2} fill="#34D399" />
                  </>
                ) : doorState === 'locked' ? (
                  <>
                    <KonvaLine
                      points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                      stroke="#EF4444"
                      strokeWidth={5}
                      lineCap="round"
                      hitStrokeWidth={18}
                    />
                    <KonvaGroup x={midX} y={midY} rotation={angleDeg}>
                      <KonvaRect
                        x={-12}
                        y={-6}
                        width={24}
                        height={12}
                        fill="#7F1D1D"
                        stroke="#EF4444"
                        strokeWidth={1.5}
                        cornerRadius={2}
                      />
                      <KonvaRect
                        x={-4}
                        y={-2}
                        width={8}
                        height={6}
                        fill="#FCA5A5"
                        cornerRadius={1}
                      />
                      <KonvaLine
                        points={[-2.5, -2, -2.5, -4.5, 2.5, -4.5, 2.5, -2]}
                        stroke="#FCA5A5"
                        strokeWidth={1.5}
                      />
                    </KonvaGroup>
                  </>
                ) : (
                  <>
                    <KonvaLine
                      points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                      stroke="#B45309"
                      strokeWidth={5}
                      lineCap="round"
                      hitStrokeWidth={18}
                    />
                    <KonvaGroup x={midX} y={midY} rotation={angleDeg}>
                      <KonvaRect
                        x={-12}
                        y={-5}
                        width={24}
                        height={10}
                        fill="#78350F"
                        stroke="#D97706"
                        strokeWidth={1.5}
                        cornerRadius={2}
                      />
                      <KonvaCircle
                        x={3}
                        y={0}
                        radius={2}
                        fill="#FCD34D"
                        stroke="#78350F"
                        strokeWidth={0.5}
                      />
                    </KonvaGroup>
                  </>
                )}
              </>
            )}

            {effectiveType === 'secret_door' && (
              <>
                <KonvaLine
                  points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                  stroke="#A855F7"
                  strokeWidth={5}
                  dash={[6, 4]}
                  lineCap="round"
                  hitStrokeWidth={18}
                />
                {doorState === 'open' && (
                  <KonvaLine
                    points={[
                      wall.p1.x,
                      wall.p1.y,
                      wall.p1.x + Math.cos(angleRad - Math.PI / 3) * Math.min(len * 0.7, 28),
                      wall.p1.y + Math.sin(angleRad - Math.PI / 3) * Math.min(len * 0.7, 28),
                    ]}
                    stroke="#C084FC"
                    strokeWidth={4}
                    lineCap="round"
                  />
                )}
                <KonvaGroup x={midX} y={midY}>
                  <KonvaCircle
                    radius={10}
                    fill="#581C87"
                    stroke="#C084FC"
                    strokeWidth={1.5}
                  />
                  <KonvaText
                    text="S"
                    fontSize={11}
                    fontStyle="bold"
                    fill="#F3E8FF"
                    x={-4}
                    y={-6}
                    listening={false}
                  />
                </KonvaGroup>
              </>
            )}

            {effectiveType === 'ethereal' && (
              <KonvaLine
                points={[wall.p1.x, wall.p1.y, wall.p2.x, wall.p2.y]}
                stroke="#818CF8"
                strokeWidth={4}
                dash={[4, 6]}
                opacity={0.65}
                lineCap="round"
                hitStrokeWidth={16}
              />
            )}
          </KonvaGroup>
        );
      })}

      {drawingWall && (
        <KonvaGroup>
          <KonvaLine
            points={[drawingWall.p1.x, drawingWall.p1.y, drawingWall.p2.x, drawingWall.p2.y]}
            stroke={
              activeTool === 'door'
                ? '#F59E0B'
                : activeTool === 'secret_door'
                ? '#A855F7'
                : activeTool === 'window'
                ? '#38BDF8'
                : '#60A5FA'
            }
            strokeWidth={4}
            dash={[6, 4]}
            lineCap="round"
          />
          <KonvaCircle x={drawingWall.p1.x} y={drawingWall.p1.y} radius={4} fill="#F59E0B" />
          <KonvaCircle x={drawingWall.p2.x} y={drawingWall.p2.y} radius={4} fill="#38BDF8" />
        </KonvaGroup>
      )}

      {snapIndicator && isMasterView && (
        <KonvaCircle
          x={snapIndicator.x}
          y={snapIndicator.y}
          radius={7}
          stroke="#F59E0B"
          strokeWidth={2}
          dash={[3, 2]}
          listening={false}
        />
      )}
    </Layer>
  );
}
