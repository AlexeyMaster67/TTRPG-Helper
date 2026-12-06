import { useState } from 'react';
import { Check, ChevronDown, Layers, Trash2 } from 'lucide-react';
import { GridType, MapBackgroundTexture } from '../../../types/map';
import { useMapStore } from '../../../store/mapStore';
import { useTranslation } from '../../../i18n';
import { Button, Popover, RangeSlider, Switch, Tabs, Tooltip } from '../../ui';

export function GridTexturesPopover() {
  const { t } = useTranslation();

  const gridCellSize = useMapStore((s) => s.gridCellSize);
  const isGridVisible = useMapStore((s) => s.isGridVisible);
  const gridType = useMapStore((s) => s.gridType);
  const isWhiteBackground = useMapStore((s) => s.isWhiteBackground);
  const backgroundTexture = useMapStore((s) => s.backgroundTexture);
  const imageUrl = useMapStore((s) => s.imageUrl);

  const setGridCellSize = useMapStore((s) => s.setGridCellSize);
  const toggleGrid = useMapStore((s) => s.toggleGrid);
  const setGridType = useMapStore((s) => s.setGridType);
  const toggleWhiteBackground = useMapStore((s) => s.toggleWhiteBackground);
  const setBackgroundTexture = useMapStore((s) => s.setBackgroundTexture);
  const setImageUrl = useMapStore((s) => s.setImageUrl);

  const [isOpen, setIsOpen] = useState(false);

  const activeSurfaceLabel =
    backgroundTexture === 'grass'
      ? t('map.surfaceGrass')
      : backgroundTexture === 'water'
      ? t('map.surfaceWater')
      : backgroundTexture === 'wood'
      ? t('map.surfaceWood')
      : backgroundTexture === 'stone'
      ? t('map.surfaceStone')
      : t('map.surfaceMenuLabel');

  const textures: Array<{ id: MapBackgroundTexture; label: string }> = [
    { id: 'none', label: t('map.surfaceBlank') },
    { id: 'grass', label: t('map.surfaceGrassFull') },
    { id: 'water', label: t('map.surfaceWaterFull') },
    { id: 'wood', label: t('map.surfaceWoodFull') },
    { id: 'stone', label: t('map.surfaceStoneFull') },
  ];

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
      placement="bottom"
      align="right"
      panelClassName="w-64 p-3 space-y-3"
      trigger={
        <Tooltip content={t('map.gridTexturesTip')}>
          <Button
            variant="ghost"
            size="xs"
            active={(backgroundTexture && backgroundTexture !== 'none') || isOpen}
            icon={<Layers className="h-3.5 w-3.5 text-accent" />}
          >
            <span className="hidden xl:inline">{activeSurfaceLabel}</span>
            <ChevronDown
              className={`h-3 w-3 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
            />
          </Button>
        </Tooltip>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="space-y-2 border-b border-hairline pb-2.5">
          <div className="flex items-center justify-between">
            <Switch
              size="sm"
              checked={isGridVisible}
              onChange={toggleGrid}
              label={t('map.showGridSwitch')}
            />
          </div>
          <div className="flex items-center justify-between">
            <Switch
              size="sm"
              checked={isWhiteBackground}
              onChange={toggleWhiteBackground}
              label={t('map.lightProjectorBgSwitch')}
            />
          </div>
        </div>

        <RangeSlider
          label={t('map.cellSizeLabel')}
          valueLabel={`${gridCellSize}px`}
          min={25}
          max={200}
          step={5}
          value={gridCellSize}
          onChange={(e) => setGridCellSize(Number(e.target.value))}
        />

        <div className="space-y-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
            {t('map.gridGeometryLabel')}
          </span>
          <Tabs
            size="xs"
            fullWidth
            variant="segmented"
            activeId={gridType}
            onChange={(id) => setGridType(id as GridType)}
            items={[
              { id: 'square', label: t('map.gridSquare') },
              { id: 'hex-pointy', label: t('map.gridHexV') },
              { id: 'hex-flat', label: t('map.gridHexH') },
            ]}
          />
        </div>

        <div className="space-y-1 pt-2 border-t border-hairline">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted block">
            {t('map.surfaceTextureLabel')}
          </span>
          <div className="space-y-1">
            {textures.map((item) => {
              const selected = (backgroundTexture || 'none') === item.id;
              return (
                <Button
                  key={item.id}
                  variant={selected ? 'secondary' : 'ghost'}
                  size="xs"
                  active={selected}
                  className="w-full justify-between"
                  onClick={() => {
                    setBackgroundTexture(item.id);
                    if (item.id !== 'none' && imageUrl) {
                      setImageUrl('');
                    }
                    setIsOpen(false);
                  }}
                >
                  <span>{item.label}</span>
                  {selected && <Check className="h-3 w-3 text-accent" />}
                </Button>
              );
            })}
          </div>
        </div>

        {imageUrl && (
          <div className="pt-2 border-t border-hairline">
            <Button
              variant="danger"
              size="xs"
              className="w-full justify-between"
              icon={<Trash2 className="h-3 w-3" />}
              onClick={() => {
                setImageUrl('');
                setIsOpen(false);
              }}
            >
              <span>{t('map.clearMapImage')}</span>
            </Button>
          </div>
        )}
      </div>
    </Popover>
  );
}
