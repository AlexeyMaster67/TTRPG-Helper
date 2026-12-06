import {
  Layer,
  Rect as KonvaRect,
  Line as KonvaLine,
  Circle as KonvaCircle,
} from 'react-konva';
import { FogShape, MapTool } from '../../../types/map';

interface FogOfWarLayerProps {
  isFogEnabled: boolean;
  fogShapes: FogShape[];
  currentFogStroke: FogShape | null;
  fogBrushSize: number;
  fogToolMode: 'reveal' | 'conceal';
  fogShapeType: 'brush' | 'rect';
  activeTool: MapTool;
  pointerPos: { x: number; y: number } | null;
  imageWidth: number;
  imageHeight: number;
  isMasterView: boolean;
}

export function FogOfWarLayer({
  isFogEnabled,
  fogShapes,
  currentFogStroke,
  fogBrushSize,
  fogToolMode,
  fogShapeType,
  activeTool,
  pointerPos,
  imageWidth,
  imageHeight,
  isMasterView,
}: FogOfWarLayerProps) {
  return (
    <>
      {isFogEnabled && (
        <Layer opacity={isMasterView ? 0.55 : 1.0} listening={false}>
          <KonvaRect
            x={-5000}
            y={-5000}
            width={Math.max(15000, (imageWidth || 2000) + 10000)}
            height={Math.max(15000, (imageHeight || 2000) + 10000)}
            fill="#05070B"
            listening={false}
          />

          {fogShapes.map((shape) => {
            const isReveal = shape.mode === 'reveal';
            const compOp = isReveal ? 'destination-out' : 'source-over';

            if (shape.type === 'brush' && shape.points && shape.points.length >= 2) {
              const pts =
                shape.points.length === 2
                  ? [shape.points[0], shape.points[1], shape.points[0] + 0.5, shape.points[1] + 0.5]
                  : shape.points;
              return (
                <KonvaLine
                  key={shape.id}
                  points={pts}
                  stroke={isReveal ? '#000000' : '#05070B'}
                  strokeWidth={shape.strokeWidth || 40}
                  tension={0.4}
                  lineCap="round"
                  lineJoin="round"
                  globalCompositeOperation={compOp}
                  listening={false}
                />
              );
            }

            if (shape.type === 'rect') {
              return (
                <KonvaRect
                  key={shape.id}
                  x={shape.x}
                  y={shape.y}
                  width={shape.width}
                  height={shape.height}
                  fill={isReveal ? '#000000' : '#05070B'}
                  globalCompositeOperation={compOp}
                  listening={false}
                />
              );
            }

            return null;
          })}

          {isMasterView && currentFogStroke && (
            <>
              {currentFogStroke.type === 'brush' &&
                currentFogStroke.points &&
                currentFogStroke.points.length >= 2 && (
                  <KonvaLine
                    points={
                      currentFogStroke.points.length === 2
                        ? [
                            currentFogStroke.points[0],
                            currentFogStroke.points[1],
                            currentFogStroke.points[0] + 0.5,
                            currentFogStroke.points[1] + 0.5,
                          ]
                        : currentFogStroke.points
                    }
                    stroke={currentFogStroke.mode === 'reveal' ? '#000000' : '#05070B'}
                    strokeWidth={currentFogStroke.strokeWidth || fogBrushSize}
                    tension={0.4}
                    lineCap="round"
                    lineJoin="round"
                    globalCompositeOperation={
                      currentFogStroke.mode === 'reveal' ? 'destination-out' : 'source-over'
                    }
                    listening={false}
                  />
                )}
              {currentFogStroke.type === 'rect' && (
                <KonvaRect
                  x={
                    currentFogStroke.width && currentFogStroke.width < 0
                      ? (currentFogStroke.x ?? 0) + currentFogStroke.width
                      : currentFogStroke.x ?? 0
                  }
                  y={
                    currentFogStroke.height && currentFogStroke.height < 0
                      ? (currentFogStroke.y ?? 0) + currentFogStroke.height
                      : currentFogStroke.y ?? 0
                  }
                  width={Math.abs(currentFogStroke.width || 0)}
                  height={Math.abs(currentFogStroke.height || 0)}
                  fill={currentFogStroke.mode === 'reveal' ? '#000000' : '#05070B'}
                  globalCompositeOperation={
                    currentFogStroke.mode === 'reveal' ? 'destination-out' : 'source-over'
                  }
                  listening={false}
                />
              )}
            </>
          )}
        </Layer>
      )}

      {isMasterView && activeTool === 'fog' && pointerPos && (
        <Layer listening={false}>
          {fogShapeType === 'brush' ? (
            <KonvaCircle
              x={pointerPos.x}
              y={pointerPos.y}
              radius={fogBrushSize / 2}
              stroke={fogToolMode === 'reveal' ? '#38BDF8' : '#A855F7'}
              strokeWidth={2}
              dash={[6, 4]}
              fill={
                fogToolMode === 'reveal'
                  ? 'rgba(56, 189, 248, 0.15)'
                  : 'rgba(168, 85, 247, 0.15)'
              }
              listening={false}
            />
          ) : (
            <KonvaRect
              x={pointerPos.x - 16}
              y={pointerPos.y - 16}
              width={32}
              height={32}
              stroke={fogToolMode === 'reveal' ? '#38BDF8' : '#A855F7'}
              strokeWidth={2}
              dash={[4, 4]}
              fill={
                fogToolMode === 'reveal'
                  ? 'rgba(56, 189, 248, 0.15)'
                  : 'rgba(168, 85, 247, 0.15)'
              }
              listening={false}
            />
          )}
        </Layer>
      )}
    </>
  );
}
