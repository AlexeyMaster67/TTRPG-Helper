import {
  Layer,
  Group as KonvaGroup,
  Circle as KonvaCircle,
  Rect as KonvaRect,
  Text as KonvaText,
} from 'react-konva';
import { MapPin, MapTool } from '../../../types/map';
import { useTranslation } from '../../../i18n';

interface PinsLayerProps {
  pins: MapPin[];
  isMasterView: boolean;
  selectedPinId: string | null;
  activeTool: MapTool;
  onSelectPin: (id: string | null) => void;
  onUpdatePin: (id: string, updates: Partial<MapPin>) => void;
}

export function PinsLayer({
  pins,
  isMasterView,
  selectedPinId,
  activeTool,
  onSelectPin,
  onUpdatePin,
}: PinsLayerProps) {
  const { t } = useTranslation();

  return (
    <Layer>
      {pins
        .filter((pin) => isMasterView || !pin.isSecret)
        .map((pin) => {
          const isSelected = isMasterView && selectedPinId === pin.id;
          return (
            <KonvaGroup
              key={pin.id}
              x={pin.x}
              y={pin.y}
              draggable={isMasterView && activeTool === 'select'}
              onDragEnd={(e) => {
                onUpdatePin(pin.id, {
                  x: Math.round(e.target.x()),
                  y: Math.round(e.target.y()),
                });
              }}
              onClick={(e) => {
                if (!isMasterView) return;
                e.cancelBubble = true;
                onSelectPin(pin.id);
              }}
              onTap={(e) => {
                if (!isMasterView) return;
                e.cancelBubble = true;
                onSelectPin(pin.id);
              }}
            >
              {isSelected && (
                <KonvaCircle
                  radius={22}
                  fill="rgba(229, 184, 75, 0.25)"
                  stroke="#E5B84B"
                  strokeWidth={1.5}
                />
              )}
              <KonvaCircle
                radius={14}
                fill={
                  pin.color ||
                  (pin.interactionType === 'loot'
                    ? '#D97706'
                    : pin.interactionType === 'trap'
                    ? '#DC2626'
                    : pin.interactionType === 'handout'
                    ? '#0891B2'
                    : pin.isSecret
                    ? '#F59E0B'
                    : '#3B82F6')
                }
                stroke="#FFFFFF"
                strokeWidth={2}
                shadowColor="#000000"
                shadowBlur={6}
                shadowOpacity={0.6}
                opacity={pin.lootClaimed || pin.trapTriggered ? 0.65 : 1}
              />
              <KonvaText
                text={
                  pin.interactionType === 'loot'
                    ? 'L'
                    : pin.interactionType === 'trap'
                    ? '!'
                    : pin.interactionType === 'handout'
                    ? 'H'
                    : pin.isSecret
                    ? 'S'
                    : 'P'
                }
                fontSize={11}
                fontStyle="bold"
                fill="#FFFFFF"
                x={-4}
                y={-6}
                listening={false}
              />
              <KonvaGroup y={-26}>
                <KonvaRect
                  x={-55}
                  y={-8}
                  width={110}
                  height={18}
                  fill="rgba(17, 20, 27, 0.92)"
                  stroke={isSelected ? '#E5B84B' : 'rgba(255, 255, 255, 0.14)'}
                  strokeWidth={1}
                  cornerRadius={4}
                  listening={false}
                />
                <KonvaText
                  text={pin.title || t('map.pinDefaultLabel')}
                  fontSize={10}
                  fontFamily="sans-serif"
                  fontStyle="bold"
                  fill="#F3F4F6"
                  align="center"
                  width={110}
                  x={-55}
                  y={-4}
                  listening={false}
                />
              </KonvaGroup>
            </KonvaGroup>
          );
        })}
    </Layer>
  );
}
