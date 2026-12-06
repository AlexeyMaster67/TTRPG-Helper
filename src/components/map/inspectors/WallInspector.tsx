import {
  AppWindow,
  DoorClosed,
  DoorOpen,
  EyeOff,
  Lock,
  ToyBrick,
  Trash2,
  X,
} from 'lucide-react';
import {
  DoorState,
  Wall,
  WallType,
  getDoorState,
  getWallType,
} from '../../../types/map';
import { useTranslation } from '../../../i18n';
import { Button, Card } from '../../ui';

interface WallInspectorProps {
  wall: Wall;
  scale: number;
  panX: number;
  panY: number;
  containerSize: { width: number; height: number };
  onUpdateWall: (id: string, updates: Partial<Wall>) => void;
  onSetDoorState: (id: string, state: DoorState) => void;
  onRemoveWall: (id: string) => void;
  onClose: () => void;
}

export function WallInspector({
  wall,
  scale,
  panX,
  panY,
  containerSize,
  onUpdateWall,
  onSetDoorState,
  onRemoveWall,
  onClose,
}: WallInspectorProps) {
  const { t } = useTranslation();
  const currentWallType = getWallType(wall);
  const currentDoorState = getDoorState(wall);
  const isDoorLike = currentWallType === 'door' || currentWallType === 'secret_door';

  const wallTypeItems: Array<{ type: WallType; label: string; icon: typeof ToyBrick }> = [
    { type: 'wall', label: t('map.wallLabel'), icon: ToyBrick },
    { type: 'door', label: t('map.doorLabel'), icon: DoorClosed },
    { type: 'secret_door', label: t('map.secretDoorLabel'), icon: EyeOff },
    { type: 'window', label: t('map.windowLabel'), icon: AppWindow },
  ];

  const doorStateItems: Array<{ state: DoorState; label: string; icon: typeof DoorOpen }> = [
    { state: 'open', label: t('map.doorOpen'), icon: DoorOpen },
    { state: 'closed', label: t('map.doorClosed'), icon: DoorClosed },
    { state: 'locked', label: t('map.doorLocked'), icon: Lock },
  ];

  return (
    <Card
      variant="elevated"
      className="absolute z-[var(--z-popover,40)] p-2 text-xs flex flex-wrap items-center gap-2"
      style={{
        left: Math.min(
          Math.max(16, ((wall.p1.x + wall.p2.x) / 2) * scale + panX),
          Math.max(16, containerSize.width - 360)
        ),
        top: Math.min(
          Math.max(16, ((wall.p1.y + wall.p2.y) / 2) * scale + panY - 55),
          Math.max(16, containerSize.height - 96)
        ),
      }}
    >
      <div className="flex items-center gap-1 bg-canvas p-0.5 rounded-md border border-hairline">
        {wallTypeItems.map(({ type, label, icon: Icon }) => (
          <Button
            key={type}
            variant="ghost"
            size="xs"
            active={currentWallType === type}
            icon={<Icon className="h-3 w-3" />}
            title={label}
            onClick={() => onUpdateWall(wall.id, { wallType: type })}
          >
            {label}
          </Button>
        ))}
      </div>

      {isDoorLike && (
        <div className="flex items-center gap-1 bg-canvas p-0.5 rounded-md border border-hairline">
          {doorStateItems.map(({ state, label, icon: Icon }) => (
            <Button
              key={state}
              variant={
                currentDoorState === state
                  ? state === 'open'
                    ? 'success'
                    : state === 'locked'
                    ? 'danger'
                    : 'secondary'
                  : 'ghost'
              }
              size="xs"
              active={currentDoorState === state}
              icon={<Icon className="h-3 w-3" />}
              title={label}
              onClick={() => onSetDoorState(wall.id, state)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      <Button
        variant="danger"
        size="xs"
        icon={<Trash2 className="h-3 w-3" />}
        title={t('map.deleteBarrier')}
        onClick={() => onRemoveWall(wall.id)}
      >
        {t('common.delete')}
      </Button>

      <Button
        variant="icon"
        size="xs"
        aria-label={t('common.close')}
        title={t('common.close')}
        onClick={onClose}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </Card>
  );
}
