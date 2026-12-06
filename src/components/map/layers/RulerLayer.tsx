import {
  Layer,
  Group as KonvaGroup,
  Rect as KonvaRect,
  Line as KonvaLine,
  Circle as KonvaCircle,
  Text as KonvaText,
} from 'react-konva';
import { RulerMeasurement } from '../../../types/map';
import { getCoveredCells } from '../utils/rulerMath';
import { useTranslation } from '../../../i18n';

interface RulerLayerProps {
  isMasterView: boolean;
  gridCellSize: number;
  rulerStart: { x: number; y: number; isCorner?: boolean } | null;
  rulerCurrent: { x: number; y: number; isCorner?: boolean } | null;
  rulerMetrics: {
    feet: number;
    cells: number;
    midX: number;
    midY: number;
    isCornerToCorner: boolean;
  } | null;
  storeRuler: RulerMeasurement | null;
}

export function RulerLayer({
  isMasterView,
  gridCellSize,
  rulerStart,
  rulerCurrent,
  rulerMetrics,
  storeRuler,
}: RulerLayerProps) {
  const { t } = useTranslation();
  const cellSize = gridCellSize > 0 ? gridCellSize : 50;

  const displayRuler =
    isMasterView && rulerStart && rulerCurrent && rulerMetrics
      ? {
          startX: rulerStart.x,
          startY: rulerStart.y,
          currentX: rulerCurrent.x,
          currentY: rulerCurrent.y,
          midX: rulerMetrics.midX,
          midY: rulerMetrics.midY,
          feet: rulerMetrics.feet,
          cells: rulerMetrics.cells,
          isCornerToCorner: rulerMetrics.isCornerToCorner,
        }
      : storeRuler && storeRuler.active
      ? {
          startX: storeRuler.startX,
          startY: storeRuler.startY,
          currentX: storeRuler.currentX,
          currentY: storeRuler.currentY,
          midX: (storeRuler.startX + storeRuler.currentX) / 2,
          midY: (storeRuler.startY + storeRuler.currentY) / 2,
          feet: storeRuler.distanceFeet,
          cells: storeRuler.distanceCells,
          isCornerToCorner:
            Math.abs(storeRuler.startX % cellSize) < 1 &&
            Math.abs(storeRuler.currentX % cellSize) < 1,
        }
      : null;

  if (!displayRuler) return null;

  const badgeText = `${displayRuler.feet} ${t('map.feetUnit')} (${displayRuler.cells} ${t('map.cellsShort')})`;
  const badgeWidth = Math.max(140, Math.round(badgeText.length * 8.5) + 24);
  const badgeHeight = 26;

  const coveredCells = getCoveredCells(
    displayRuler.startX,
    displayRuler.startY,
    displayRuler.currentX,
    displayRuler.currentY,
    cellSize,
    Boolean(displayRuler.isCornerToCorner)
  );

  return (
    <Layer listening={false}>
      {coveredCells.map(({ col, row }) => (
        <KonvaRect
          key={`ruler-cell-${col}-${row}`}
          x={col * cellSize}
          y={row * cellSize}
          width={cellSize}
          height={cellSize}
          fill="rgba(229, 184, 75, 0.12)"
          stroke="rgba(229, 184, 75, 0.45)"
          strokeWidth={1}
          dash={[4, 2]}
          listening={false}
        />
      ))}

      <KonvaLine
        points={[
          displayRuler.startX,
          displayRuler.startY,
          displayRuler.currentX,
          displayRuler.currentY,
        ]}
        stroke="#E5B84B"
        strokeWidth={3}
        dash={[6, 4]}
      />

      <KonvaCircle
        x={displayRuler.startX}
        y={displayRuler.startY}
        radius={5}
        fill="#E5B84B"
        stroke="#000"
        strokeWidth={1}
      />
      <KonvaCircle
        x={displayRuler.currentX}
        y={displayRuler.currentY}
        radius={5}
        fill="#E5B84B"
        stroke="#000"
        strokeWidth={1}
      />

      <KonvaGroup x={displayRuler.midX - badgeWidth / 2} y={displayRuler.midY - 32}>
        <KonvaRect
          width={badgeWidth}
          height={badgeHeight}
          fill="#11141B"
          stroke="#E5B84B"
          strokeWidth={1.5}
          cornerRadius={4}
          shadowColor="#000000"
          shadowBlur={8}
          shadowOpacity={0.8}
        />
        <KonvaText
          text={badgeText}
          fontSize={12}
          fontFamily="monospace"
          fontStyle="bold"
          fill="#F3F4F6"
          width={badgeWidth}
          align="center"
          y={6}
        />
      </KonvaGroup>
    </Layer>
  );
}
