import { RotateCcw, RotateCw, Trash2, X } from 'lucide-react';
import { TACTICAL_PROP_MAP } from '../../../data/tacticalProps';
import { useTranslation } from '../../../i18n';
import { MapProp } from '../../../types/map';
import { Button, Card } from '../../ui';

interface PropInspectorProps {
  prop: MapProp;
  scale: number;
  panX: number;
  panY: number;
  containerSize: { width: number; height: number };
  onUpdate: (id: string, updates: Partial<MapProp>) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
}

export function PropInspector({
  prop,
  scale,
  panX,
  panY,
  containerSize,
  onUpdate,
  onRemove,
  onClose,
}: PropInspectorProps) {
  const { t } = useTranslation();
  const def = TACTICAL_PROP_MAP[prop.propId];

  return (
    <Card
      variant="elevated"
      className="absolute z-[var(--z-popover,40)] p-3 w-64 text-xs"
      style={{
        left: Math.min(Math.max(16, prop.x * scale + panX + 24), Math.max(16, containerSize.width - 280)),
        top: Math.min(Math.max(16, prop.y * scale + panY - 40), Math.max(16, containerSize.height - 220)),
      }}
    >
      <div className="flex items-center justify-between border-b border-hairline pb-2 mb-2.5">
        <span className="font-heading font-semibold text-accent text-xs truncate">
          {def ? t(def.labelKey as any) : prop.propId}
        </span>
        <Button
          variant="icon"
          size="xs"
          onClick={onClose}
          aria-label={t('common.close')}
          title={t('common.close')}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="space-y-2.5">
        <div>
          <div className="flex justify-between text-[11px] text-muted mb-1">
            <span>{t('map.propRotation')}</span>
            <span className="tabular-nums">{prop.rotation}°</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="xs"
              className="flex-1"
              icon={<RotateCcw className="w-3 h-3" />}
              onClick={() => onUpdate(prop.id, { rotation: (prop.rotation - 45 + 360) % 360 })}
            >
              -45°
            </Button>
            <Button
              variant="secondary"
              size="xs"
              className="flex-1"
              icon={<RotateCw className="w-3 h-3" />}
              onClick={() => onUpdate(prop.id, { rotation: (prop.rotation + 45) % 360 })}
            >
              +45°
            </Button>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-muted mb-1">
            <span>{t('map.propScale')}</span>
            <span className="tabular-nums">{prop.scale.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.5}
            step={0.1}
            value={prop.scale}
            onChange={(e) => onUpdate(prop.id, { scale: Number(e.target.value) })}
            className="w-full accent-accent"
          />
        </div>

        <div className="pt-2 border-t border-hairline flex justify-between">
          <Button
            variant="danger"
            size="xs"
            icon={<Trash2 className="w-3 h-3" />}
            onClick={() => onRemove(prop.id)}
          >
            {t('common.delete')}
          </Button>
          <Button variant="primary" size="xs" onClick={onClose}>
            {t('common.done')}
          </Button>
        </div>
      </div>
    </Card>
  );
}
