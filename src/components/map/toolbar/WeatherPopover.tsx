import { useState } from 'react';
import { Check, ChevronDown, Sparkles } from 'lucide-react';
import { WeatherEffect } from '../../../types/map';
import { useMapStore } from '../../../store/mapStore';
import { useTranslation } from '../../../i18n';
import { Badge, Button, Popover, Tooltip } from '../../ui';

export const WEATHER_OPTIONS: {
  id: WeatherEffect;
  label: string;
  labelEn: string;
  icon: string;
  name: string;
}[] = [
  { id: 'none', label: 'Ясно', labelEn: 'Clear', icon: '', name: 'Ясно' },
  { id: 'rain', label: 'Дождь', labelEn: 'Rain', icon: '', name: 'Дождь' },
  { id: 'snow', label: 'Снегопад', labelEn: 'Snow', icon: '', name: 'Снегопад' },
  { id: 'fog', label: 'Туман', labelEn: 'Fog', icon: '', name: 'Туман' },
  { id: 'embers', label: 'Угли и искры', labelEn: 'Embers & Sparks', icon: '', name: 'Угли и искры' },
];

const WEATHER_KEY_MAP = {
  none: 'map.weatherClear',
  rain: 'map.weatherRain',
  snow: 'map.weatherSnow',
  fog: 'map.weatherFog',
  embers: 'map.weatherEmbers',
} as const;

export function WeatherPopover() {
  const { t } = useTranslation();

  const weatherEffect = useMapStore((s) => s.weatherEffect);
  const setWeatherEffect = useMapStore((s) => s.setWeatherEffect);

  const [isOpen, setIsOpen] = useState(false);

  const activeLabel = t(WEATHER_KEY_MAP[weatherEffect] || 'map.weatherClear');

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
      placement="bottom"
      align="right"
      panelClassName="w-52 p-2 space-y-1"
      trigger={
        <Tooltip content={t('map.weatherTooltip')}>
          <Button
            variant="ghost"
            size="xs"
            active={weatherEffect !== 'none' || isOpen}
            icon={<Sparkles className="h-3.5 w-3.5 text-accent" />}
          >
            <span className="hidden sm:inline">{activeLabel}</span>
            <ChevronDown
              className={`h-3 w-3 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </Button>
        </Tooltip>
      }
    >
      <div className="space-y-1 text-xs">
        <div className="flex items-center justify-between px-1.5 pb-1.5 border-b border-hairline">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            {t('map.weatherTitle')}
          </span>
          <Badge variant="neutral">60 FPS</Badge>
        </div>
        {WEATHER_OPTIONS.map((opt) => {
          const selected = weatherEffect === opt.id;
          return (
            <Button
              key={opt.id}
              variant={selected ? 'secondary' : 'ghost'}
              size="xs"
              active={selected}
              className="w-full justify-between"
              onClick={() => {
                setWeatherEffect(opt.id);
                setIsOpen(false);
              }}
            >
              <span>{t(WEATHER_KEY_MAP[opt.id])}</span>
              {selected && <Check className="h-3 w-3 text-accent" />}
            </Button>
          );
        })}
      </div>
    </Popover>
  );
}
