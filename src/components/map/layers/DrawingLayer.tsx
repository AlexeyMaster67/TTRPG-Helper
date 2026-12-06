import { Layer, Line as KonvaLine } from 'react-konva';
import { DrawingLine } from '../../../types/map';

interface DrawingLayerProps {
  drawingLines: DrawingLine[];
}

export function DrawingLayer({ drawingLines }: DrawingLayerProps) {
  return (
    <Layer>
      {drawingLines.map((line) => {
        const pts =
          line.points.length === 2
            ? [line.points[0], line.points[1], line.points[0] + 0.5, line.points[1] + 0.5]
            : line.points;

        return (
          <KonvaLine
            key={line.id}
            points={pts}
            stroke={line.color}
            strokeWidth={line.strokeWidth}
            tension={0.5}
            lineCap="round"
            lineJoin="round"
            opacity={line.tool === 'marker' ? 0.6 : 1.0}
            globalCompositeOperation={line.tool === 'eraser' ? 'destination-out' : 'source-over'}
            listening={false}
          />
        );
      })}
    </Layer>
  );
}
