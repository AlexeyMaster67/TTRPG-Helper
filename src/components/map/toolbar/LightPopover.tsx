import { useState } from 'react';
import { ChevronDown, Flame, Sun, Trash2 } from 'lucide-react';
import { useMapStore } from '../../../store/mapStore';
import { useTranslation } from '../../../i18n';
import {
  AMBIENT_LIGHT_CONFIG,
  AmbientLightMode,
  DND_LIGHT_PRESETS,
} from '../../../engine/lightingEngine';
import { Badge, Button, Popover, Switch, Tooltip } from '../../ui';

interface LightPopoverProps {
  getViewportCenter: () => { x: number; y: number };
}

export function LightPopover({ getViewportCenter }: LightPopoverProps) {
  const { t, language } = useTranslation();

  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const lights = useMapStore((s) => s.lights);
  const isLightingEnabled = useMapStore((s) => s.isLightingEnabled);
  const ambientLightMode = useMapStore((s) => s.ambientLightMode);
  const activeLightPresetId = useMapStore((s) => s.activeLightPresetId);
  const setActiveLightPresetId = useMapStore((s) => s.setActiveLightPresetId);
  const setLightingEnabled = useMapStore((s) => s.setLightingEnabled);
  const toggleLighting = useMapStore((s) => s.toggleLighting);
  const setAmbientLightMode = useMapStore((s) => s.setAmbientLightMode);
  const clearLights = useMapStore((s) => s.clearLights);
  const addLight = useMapStore((s) => s.addLight);

  const [isOpen, setIsOpen] = useState(false);
  const labelText = t('map.lightToolLabel');

  return (
    <div className="flex items-center gap-0.5">
      <Tooltip content={t('map.lightToolTip')}>
        <Button
          variant="icon"
          size="sm"
          active={activeTool === 'light'}
          onClick={() => setActiveTool(activeTool === 'light' ? 'select' : 'light')}
          aria-label={labelText}
          className="relative"
        >
          <Flame className={`h-3.5 w-3.5 ${isLightingEnabled ? 'text-accent' : ''}`} />
          <span className="sr-only">{labelText}</span>
          {lights.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 font-mono text-[9px] text-accent leading-none">
              {lights.length}
            </span>
          )}
        </Button>
      </Tooltip>

      <Popover
        open={isOpen}
        onOpenChange={setIsOpen}
        placement="top"
        align="center"
        panelClassName="w-[330px] max-w-[92vw] p-3 space-y-3"
        trigger={
          <Tooltip content={t('map.lightSettingsTip')}>
            <Button
              variant="icon"
              size="xs"
              active={isOpen}
              aria-label={t('map.lightSettingsAria')}
            >
              <ChevronDown className={`h-3 w-3 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </Button>
          </Tooltip>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-hairline pb-2">
            <span className="text-xs font-heading font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5" />
              {t('map.lightDynamicTitle')}
            </span>
            <Switch
              size="sm"
              checked={isLightingEnabled}
              onChange={setLightingEnabled}
              label={isLightingEnabled ? t('map.stateOn') : t('map.stateOff')}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-muted uppercase font-semibold tracking-wider block">
              {t('map.lightGlobalTitle')}
            </span>
            <div className="grid grid-cols-2 gap-1">
              {(Object.keys(AMBIENT_LIGHT_CONFIG) as AmbientLightMode[]).map((mode) => {
                const conf = AMBIENT_LIGHT_CONFIG[mode];
                const isCurrent = ambientLightMode === mode;
                return (
                  <Button
                    key={mode}
                    variant="secondary"
                    size="xs"
                    active={isCurrent}
                    className="h-auto py-1.5 px-2 justify-start text-left flex-col items-start gap-0.5"
                    onClick={() => setAmbientLightMode(mode)}
                  >
                    <span className="font-semibold text-xs truncate w-full">
                      {language === 'en' ? conf.nameEn || conf.name : conf.name}
                    </span>
                    <span className="text-[10px] text-muted truncate w-full font-normal">
                      {language === 'en' ? conf.descriptionEn || conf.description : conf.description}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-hairline">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted uppercase font-semibold tracking-wider">
                {t('map.lightPresetsTitle')}
              </span>
              <Badge variant="neutral">{t('map.lightClickActive')}</Badge>
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto pr-0.5">
              {DND_LIGHT_PRESETS.map((preset) => {
                const isActive = activeLightPresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className={`flex items-center justify-between gap-1.5 p-1.5 rounded-md border ${
                      isActive
                        ? 'bg-accent-subtle border-border-accent'
                        : 'bg-surface border-hairline'
                    }`}
                  >
                    <Button
                      variant="ghost"
                      size="xs"
                      className="flex-1 justify-start text-left min-w-0 h-auto py-0.5 px-1"
                      onClick={() => {
                        setActiveLightPresetId(preset.id);
                        setActiveTool('light');
                      }}
                    >
                      <span
                        className="w-3 h-3 rounded-full flex-shrink-0 border border-hairline"
                        style={{ backgroundColor: preset.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-primary truncate">
                          {language === 'en' ? preset.nameEn || preset.name : preset.name}
                        </div>
                        <div className="text-[10px] text-muted truncate">
                          {language === 'en'
                            ? preset.descriptionEn || preset.description
                            : preset.description}
                        </div>
                      </div>
                    </Button>
                    <Button
                      variant="secondary"
                      size="xs"
                      onClick={() => {
                        const { x, y } = getViewportCenter();
                        addLight({
                          id: crypto.randomUUID(),
                          x,
                          y,
                          brightRadiusFeet: preset.brightRadiusFeet,
                          dimRadiusFeet: preset.dimRadiusFeet,
                          color: preset.color,
                          intensity: preset.intensity,
                          flicker: preset.flicker,
                          enabled: true,
                        });
                        if (!isLightingEnabled) {
                          setLightingEnabled(true);
                        }
                      }}
                    >
                      {t('map.lightToCenter')}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {lights.length > 0 && (
            <div className="pt-2 border-t border-hairline flex items-center justify-between">
              <span className="text-[11px] text-muted">
                {t('map.lightTotalCount')} {lights.length}
              </span>
              <Button
                variant="danger"
                size="xs"
                icon={<Trash2 className="h-3 w-3" />}
                onClick={clearLights}
              >
                {t('map.lightClearAll')}
              </Button>
            </div>
          )}
        </div>
      </Popover>

      <Tooltip
        content={isLightingEnabled ? t('map.lightMasterDisableTip') : t('map.lightMasterEnableTip')}
      >
        <Button
          variant="icon"
          size="xs"
          active={isLightingEnabled}
          onClick={toggleLighting}
          aria-label={t('map.lightMasterToggleAria')}
        >
          <Sun className={`h-3.5 w-3.5 ${isLightingEnabled ? 'text-accent' : ''}`} />
        </Button>
      </Tooltip>
    </div>
  );
}
