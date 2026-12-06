import { Flame, Link as LinkIcon, Trash2, Unlink as UnlinkIcon, X } from 'lucide-react';
import { LightSource } from '../../../types/map';
import { DND_LIGHT_PRESETS } from '../../../engine/lightingEngine';
import { useTranslation } from '../../../i18n';
import { Badge, Button, Card, Switch } from '../../ui';

interface LightInspectorProps {
  light: LightSource;
  scale: number;
  panX: number;
  panY: number;
  containerSize: { width: number; height: number };
  onUpdateLight: (id: string, updates: Partial<LightSource>) => void;
  onRemoveLight: (id: string) => void;
  onClose: () => void;
}

export function LightInspector({
  light,
  scale,
  panX,
  panY,
  containerSize,
  onUpdateLight,
  onRemoveLight,
  onClose,
}: LightInspectorProps) {
  const { t, language } = useTranslation();
  const unitLabel = t('map.feetUnit');

  return (
    <Card
      variant="elevated"
      className="absolute z-[var(--z-popover,40)] p-3 text-xs space-y-2.5 w-72"
      style={{
        left: Math.min(Math.max(16, light.x * scale + panX - 144), Math.max(16, containerSize.width - 300)),
        top: Math.min(Math.max(16, light.y * scale + panY + 25), Math.max(16, containerSize.height - 260)),
      }}
    >
      <div className="flex items-center justify-between border-b border-hairline pb-2">
        <div className="flex items-center gap-1.5 text-accent font-heading font-semibold text-sm">
          <Flame className="h-4 w-4" />
          <span>{t('map.lightSource')}</span>
        </div>
        <Button
          variant="icon"
          size="xs"
          aria-label={t('common.close')}
          title={t('common.close')}
          onClick={onClose}
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex flex-wrap gap-1">
        {DND_LIGHT_PRESETS.map((preset) => {
          const isCurrent =
            light.brightRadiusFeet === preset.brightRadiusFeet &&
            light.dimRadiusFeet === preset.dimRadiusFeet &&
            light.color === preset.color;
          return (
            <Button
              key={preset.id}
              variant="secondary"
              size="xs"
              active={isCurrent}
              onClick={() =>
                onUpdateLight(light.id, {
                  brightRadiusFeet: preset.brightRadiusFeet,
                  dimRadiusFeet: preset.dimRadiusFeet,
                  color: preset.color,
                  intensity: preset.intensity,
                  flicker: preset.flicker,
                })
              }
            >
              {language === 'en' ? preset.nameEn || preset.name : preset.name}
            </Button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-surface p-2 rounded-sm border border-hairline">
          <span className="text-muted block text-[10px] uppercase tracking-wider">
            {t('map.brightLight')}
          </span>
          <span className="font-mono font-semibold text-accent">
            {light.brightRadiusFeet} {unitLabel}
          </span>
        </div>
        <div className="bg-surface p-2 rounded-sm border border-hairline">
          <span className="text-muted block text-[10px] uppercase tracking-wider">
            {t('map.dimLight')}
          </span>
          <span className="font-mono font-semibold text-secondary">
            {light.dimRadiusFeet} {unitLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1">
        <Switch
          size="sm"
          checked={light.enabled}
          onChange={(checked) => onUpdateLight(light.id, { enabled: checked })}
          label={t('map.lightEnabled')}
        />
        <Switch
          size="sm"
          checked={light.flicker}
          onChange={(checked) => onUpdateLight(light.id, { flicker: checked })}
          label={t('map.lightFlicker')}
        />
      </div>

      {light.attachedTokenId && (
        <div className="flex items-center justify-between gap-2 bg-surface border border-hairline px-2 py-1.5 rounded-sm">
          <Badge variant="heal" icon={<LinkIcon className="h-3 w-3" />}>
            {t('map.attachedToToken')}
          </Badge>
          <Button
            variant="icon"
            size="xs"
            aria-label={t('map.unlinkToken')}
            title={t('map.unlinkToken')}
            onClick={() => onUpdateLight(light.id, { attachedTokenId: null })}
          >
            <UnlinkIcon className="h-3 w-3" />
          </Button>
        </div>
      )}

      <div className="pt-2 flex items-center justify-between border-t border-hairline">
        <Button
          variant="danger"
          size="xs"
          icon={<Trash2 className="h-3 w-3" />}
          onClick={() => onRemoveLight(light.id)}
        >
          {t('common.delete')}
        </Button>
        <Button variant="primary" size="xs" onClick={onClose}>
          {t('common.done')}
        </Button>
      </div>
    </Card>
  );
}
