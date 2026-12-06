import { Circle as KonvaCircle, Group as KonvaGroup, Layer, Line as KonvaLine, Rect as KonvaRect } from 'react-konva';
import { TACTICAL_PROP_MAP } from '../../../data/tacticalProps';
import { MapProp, MapTool } from '../../../types/map';

interface PropsLayerProps {
  propsList: MapProp[];
  isMasterView: boolean;
  activeTool: MapTool;
  selectedPropId: string | null;
  onSelectProp: (id: string | null) => void;
  onUpdateProp: (id: string, updates: Partial<MapProp>) => void;
}

export function PropsLayer({
  propsList,
  isMasterView,
  activeTool,
  selectedPropId,
  onSelectProp,
  onUpdateProp,
}: PropsLayerProps) {
  if (!propsList || propsList.length === 0) return null;

  const canInteract = isMasterView && (activeTool === 'select' || activeTool === 'prop');

  return (
    <Layer listening={canInteract}>
      {propsList.map((prop) => {
        const def = TACTICAL_PROP_MAP[prop.propId];
        if (!def) return null;
        const isSelected = isMasterView && selectedPropId === prop.id;

        return (
          <KonvaGroup
            key={prop.id}
            x={prop.x}
            y={prop.y}
            rotation={prop.rotation}
            scaleX={prop.scale * def.defaultScale}
            scaleY={prop.scale * def.defaultScale}
            draggable={canInteract}
            onDragEnd={(e) => {
              onUpdateProp(prop.id, {
                x: Math.round(e.target.x()),
                y: Math.round(e.target.y()),
              });
            }}
            onClick={(e) => {
              if (!canInteract) return;
              e.cancelBubble = true;
              onSelectProp(prop.id);
            }}
            onTap={(e) => {
              if (!canInteract) return;
              e.cancelBubble = true;
              onSelectProp(prop.id);
            }}
          >
            {isSelected && (
              <KonvaRect
                x={-def.sizePx / 2 - 4}
                y={-def.sizePx / 2 - 4}
                width={def.sizePx + 8}
                height={def.sizePx + 8}
                stroke="#E5B84B"
                strokeWidth={1.5}
                dash={[4, 3]}
                cornerRadius={4}
                listening={false}
              />
            )}
            {def.shapes.map((shape, idx) => {
              if (shape.kind === 'rect') {
                return (
                  <KonvaRect
                    key={idx}
                    x={shape.x}
                    y={shape.y}
                    width={shape.width}
                    height={shape.height}
                    cornerRadius={shape.cornerRadius ?? 0}
                    fill={shape.fill}
                    stroke={shape.stroke}
                    strokeWidth={shape.strokeWidth ?? 1.5}
                  />
                );
              }
              if (shape.kind === 'circle') {
                return (
                  <KonvaCircle
                    key={idx}
                    x={shape.x}
                    y={shape.y}
                    radius={shape.radius}
                    fill={shape.fill}
                    stroke={shape.stroke}
                    strokeWidth={shape.strokeWidth ?? 1.5}
                  />
                );
              }
              return (
                <KonvaLine
                  key={idx}
                  points={shape.points}
                  stroke={shape.stroke}
                  strokeWidth={shape.strokeWidth ?? 1.5}
                  lineCap="round"
                />
              );
            })}
          </KonvaGroup>
        );
      })}
    </Layer>
  );
}
