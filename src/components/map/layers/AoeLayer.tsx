import {
  Layer,
  Group as KonvaGroup,
  Circle as KonvaCircle,
  Rect as KonvaRect,
  Text as KonvaText,
  Wedge as KonvaWedge,
} from 'react-konva';
import { AoeShape, AoeTemplate, PendingAoe } from '../../../types/map';
import { pluralizeRussian } from '../../../utils/textUtils';
import { useTranslation } from '../../../i18n';

interface AoeLayerProps {
  aoeTemplates: AoeTemplate[];
  aoeTargetMap: Record<string, string[]>;
  selectedAoeId: string | null;
  pendingAoe: PendingAoe | null | undefined;
  pointerPos: { x: number; y: number } | null;
  gridCellSize: number;
  isMasterView: boolean;
  onSelectAoe: (id: string | null) => void;
  onUpdateAoe: (id: string, updates: Partial<AoeTemplate>) => void;
  onRemoveAoe: (id: string) => void;
}

export function AoeLayer({
  aoeTemplates,
  aoeTargetMap,
  selectedAoeId,
  pendingAoe,
  pointerPos,
  gridCellSize,
  isMasterView,
  onSelectAoe,
  onUpdateAoe,
  onRemoveAoe,
}: AoeLayerProps) {
  const { t, language } = useTranslation();

  return (
    <>
      <Layer>
        {aoeTemplates.map((template) => {
          const isSelected = isMasterView && selectedAoeId === template.id;
          const radiusPx = (template.sizeFeet / 5) * gridCellSize;
          const cellSize = gridCellSize > 0 ? gridCellSize : 50;
          const rot = template.rotation || 0;
          const color = template.color || '#EF4444';
          const targets = aoeTargetMap[template.id] || [];
          const label = template.label || `${template.sizeFeet} ${t('map.feetUnit')}`;

          return (
            <KonvaGroup
              key={template.id}
              x={template.x}
              y={template.y}
              draggable={isMasterView}
              onClick={(e) => {
                if (!isMasterView) return;
                e.cancelBubble = true;
                onSelectAoe(template.id);
              }}
              onTap={(e) => {
                if (!isMasterView) return;
                e.cancelBubble = true;
                onSelectAoe(template.id);
              }}
              onWheel={(e) => {
                if (!isMasterView) return;
                e.evt.preventDefault();
                e.evt.stopPropagation();
                const delta = e.evt.deltaY > 0 ? 15 : -15;
                onUpdateAoe(template.id, {
                  rotation: ((template.rotation || 0) + delta + 360) % 360,
                });
              }}
              onDragEnd={(e) => {
                const snapCell = cellSize / 2;
                const snappedX = Math.round(e.target.x() / snapCell) * snapCell;
                const snappedY = Math.round(e.target.y() / snapCell) * snapCell;
                e.target.position({ x: snappedX, y: snappedY });
                onUpdateAoe(template.id, { x: snappedX, y: snappedY });
              }}
            >
              {template.shape === 'circle' && (
                <KonvaCircle
                  radius={radiusPx}
                  fill={color}
                  opacity={0.3}
                  stroke={color}
                  strokeWidth={isSelected ? 3 : 2}
                  dash={[6, 4]}
                />
              )}

              {template.shape === 'cone' && (
                <KonvaWedge
                  radius={radiusPx}
                  angle={53.13}
                  rotation={rot - 53.13 / 2}
                  fill={color}
                  opacity={0.3}
                  stroke={color}
                  strokeWidth={isSelected ? 3 : 2}
                  dash={[6, 4]}
                />
              )}

              {template.shape === 'line' && (
                <KonvaRect
                  x={0}
                  y={-cellSize / 2}
                  width={radiusPx}
                  height={cellSize}
                  rotation={rot}
                  fill={color}
                  opacity={0.3}
                  stroke={color}
                  strokeWidth={isSelected ? 3 : 2}
                  dash={[6, 4]}
                />
              )}

              {template.shape === 'cube' && (
                <KonvaRect
                  x={-radiusPx / 2}
                  y={-radiusPx / 2}
                  width={radiusPx}
                  height={radiusPx}
                  rotation={rot}
                  fill={color}
                  opacity={0.3}
                  stroke={color}
                  strokeWidth={isSelected ? 3 : 2}
                  dash={[6, 4]}
                />
              )}

              <KonvaCircle
                radius={isSelected ? 7 : 5}
                fill="#E5B84B"
                stroke="#000"
                strokeWidth={1}
              />

              <KonvaGroup y={-24}>
                <KonvaRect
                  x={-70}
                  y={-10}
                  width={140}
                  height={20}
                  fill="#11141B"
                  opacity={0.9}
                  cornerRadius={4}
                  stroke={isSelected ? '#E5B84B' : '#334155'}
                  strokeWidth={1}
                  listening={false}
                />
                <KonvaText
                  text={`${label} (${targets.length} ${
                    language === 'en'
                      ? targets.length === 1
                        ? t('map.targetSingular')
                        : t('map.targetMany')
                      : pluralizeRussian(
                          targets.length,
                          t('map.targetSingular'),
                          t('map.targetFew'),
                          t('map.targetMany')
                        )
                  })`}
                  fontSize={10}
                  fontFamily="sans-serif"
                  fontStyle="bold"
                  fill="#F3F4F6"
                  align="center"
                  width={140}
                  x={-70}
                  y={-5}
                  listening={false}
                />
              </KonvaGroup>

              {isSelected && (
                <KonvaGroup y={-48}>
                  <KonvaGroup
                    x={-22}
                    y={0}
                    onClick={(e) => {
                      e.cancelBubble = true;
                      onUpdateAoe(template.id, {
                        rotation: ((template.rotation || 0) + 45) % 360,
                      });
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true;
                      onUpdateAoe(template.id, {
                        rotation: ((template.rotation || 0) + 45) % 360,
                      });
                    }}
                  >
                    <KonvaCircle
                      radius={12}
                      fill="#171B24"
                      stroke="#E5B84B"
                      strokeWidth={1.5}
                      shadowColor="#000"
                      shadowBlur={4}
                      shadowOpacity={0.6}
                    />
                    <KonvaText
                      text="R"
                      fontSize={13}
                      fontFamily="sans-serif"
                      fontStyle="bold"
                      fill="#E5B84B"
                      offsetX={5}
                      offsetY={7}
                      listening={false}
                    />
                  </KonvaGroup>

                  <KonvaGroup
                    x={22}
                    y={0}
                    onClick={(e) => {
                      e.cancelBubble = true;
                      onRemoveAoe(template.id);
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true;
                      onRemoveAoe(template.id);
                    }}
                  >
                    <KonvaCircle
                      radius={12}
                      fill="#7F1D1D"
                      stroke="#E5484D"
                      strokeWidth={1.5}
                      shadowColor="#000"
                      shadowBlur={4}
                      shadowOpacity={0.6}
                    />
                    <KonvaText
                      text="X"
                      fontSize={12}
                      fontFamily="sans-serif"
                      fontStyle="bold"
                      fill="#FFFFFF"
                      offsetX={4}
                      offsetY={6}
                      listening={false}
                    />
                  </KonvaGroup>
                </KonvaGroup>
              )}
            </KonvaGroup>
          );
        })}
      </Layer>

      {pendingAoe && pointerPos && isMasterView && (
        <Layer listening={false}>
          {(() => {
            const radiusPx = (pendingAoe.sizeFeet / 5) * gridCellSize;
            const rot = pendingAoe.rotation || 0;
            const shape = (pendingAoe.shape ||
              (pendingAoe.type === 'sphere' ? 'circle' : pendingAoe.type) ||
              'circle') as AoeShape;
            const color = pendingAoe.color || '#EF4444';
            return (
              <KonvaGroup x={pointerPos.x} y={pointerPos.y} opacity={0.65}>
                {shape === 'circle' && (
                  <KonvaCircle
                    radius={radiusPx}
                    fill={color}
                    stroke={color}
                    strokeWidth={2}
                    dash={[6, 4]}
                  />
                )}
                {shape === 'cube' && (
                  <KonvaRect
                    x={-radiusPx / 2}
                    y={-radiusPx / 2}
                    width={radiusPx}
                    height={radiusPx}
                    rotation={rot}
                    fill={color}
                    stroke={color}
                    strokeWidth={2}
                    dash={[6, 4]}
                  />
                )}
                {shape === 'cone' && (
                  <KonvaWedge
                    radius={radiusPx}
                    angle={53.13}
                    rotation={rot - 53.13 / 2}
                    fill={color}
                    stroke={color}
                    strokeWidth={2}
                    dash={[6, 4]}
                  />
                )}
                {shape === 'line' && (
                  <KonvaRect
                    x={0}
                    y={-gridCellSize / 2}
                    width={radiusPx}
                    height={gridCellSize}
                    rotation={rot}
                    fill={color}
                    stroke={color}
                    strokeWidth={2}
                    dash={[6, 4]}
                  />
                )}
                <KonvaCircle radius={6} fill="#E5B84B" stroke="#000" strokeWidth={1} />
                <KonvaText
                  text={`${
                    pendingAoe.label || `${pendingAoe.sizeFeet} ${t('map.feetUnit')}`
                  } [${t('map.aoeGhostHint')}]`}
                  fontSize={11}
                  fontFamily="sans-serif"
                  fontStyle="bold"
                  fill="#FFFFFF"
                  x={-150}
                  y={-26}
                />
              </KonvaGroup>
            );
          })()}
        </Layer>
      )}
    </>
  );
}
