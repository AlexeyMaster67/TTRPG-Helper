import {
  AppWindow,
  Circle,
  DoorClosed,
  Eraser,
  Eye,
  EyeOff,
  Pencil,
  Square,
  ToyBrick,
  Trash2,
  Undo2,
} from 'lucide-react';
import { useMapStore } from '../../../store/mapStore';
import { useTranslation } from '../../../i18n';
import { Badge, Button, Card, RangeSlider, Switch, Tabs, Tooltip } from '../../ui';

export const PALETTE_COLORS = [
  { key: 'map.colorBlack' as const, name: 'Черный', nameEn: 'Black', value: '#000000' },
  { key: 'map.colorWhite' as const, name: 'Белый', nameEn: 'White', value: '#FFFFFF' },
  { key: 'map.colorRed' as const, name: 'Красный', nameEn: 'Red', value: '#EF4444' },
  { key: 'map.colorBlue' as const, name: 'Синий', nameEn: 'Blue', value: '#3B82F6' },
  { key: 'map.colorGreen' as const, name: 'Зеленый', nameEn: 'Green', value: '#10B981' },
  { key: 'map.colorGold' as const, name: 'Золотой', nameEn: 'Gold', value: '#EAB308' },
  { key: 'map.colorPurple' as const, name: 'Фиолетовый', nameEn: 'Purple', value: '#A855F7' },
  { key: 'map.colorOrange' as const, name: 'Оранжевый', nameEn: 'Orange', value: '#F97316' },
];

/**
 * Level 2 contextual settings strip shown directly above the primary tool row
 * whenever Brush/Eraser, Fog of War, or Walls/Barriers are active.
 */
export function ContextualToolStrip() {
  const { t } = useTranslation();

  const activeTool = useMapStore((s) => s.activeTool);
  const setActiveTool = useMapStore((s) => s.setActiveTool);

  // Brush / Drawing state
  const currentBrushColor = useMapStore((s) => s.currentBrushColor);
  const currentBrushWidth = useMapStore((s) => s.currentBrushWidth);
  const drawingLines = useMapStore((s) => s.drawingLines);
  const setBrushColor = useMapStore((s) => s.setBrushColor);
  const setBrushWidth = useMapStore((s) => s.setBrushWidth);
  const undoLastDrawing = useMapStore((s) => s.undoLastDrawing);
  const clearAllDrawings = useMapStore((s) => s.clearAllDrawings);

  // Fog state
  const isFogEnabled = useMapStore((s) => s.isFogEnabled);
  const fogShapes = useMapStore((s) => s.fogShapes);
  const fogBrushSize = useMapStore((s) => s.fogBrushSize);
  const fogToolMode = useMapStore((s) => s.fogToolMode);
  const fogShapeType = useMapStore((s) => s.fogShapeType);
  const toggleFog = useMapStore((s) => s.toggleFog);
  const setFogToolMode = useMapStore((s) => s.setFogToolMode);
  const setFogShapeType = useMapStore((s) => s.setFogShapeType);
  const setFogBrushSize = useMapStore((s) => s.setFogBrushSize);
  const undoLastFog = useMapStore((s) => s.undoLastFog);
  const revealAllFog = useMapStore((s) => s.revealAllFog);
  const concealAllFog = useMapStore((s) => s.concealAllFog);

  // Walls state
  const walls = useMapStore((s) => s.walls);
  const clearWalls = useMapStore((s) => s.clearWalls);

  const isBrushActive = activeTool === 'draw' || activeTool === 'eraser';
  const isFogActive = activeTool === 'fog' || isFogEnabled;
  const isWallActive =
    activeTool === 'wall' ||
    activeTool === 'door' ||
    activeTool === 'secret_door' ||
    activeTool === 'window';

  if (!isBrushActive && !isFogActive && !isWallActive) {
    return null;
  }

  return (
    <Card
      variant="elevated"
      className="pointer-events-auto px-2.5 py-1.5 flex items-center flex-wrap justify-center gap-2 text-xs max-w-[calc(100vw-1.5rem)]"
    >
      {isBrushActive && (
        <>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              active={activeTool === 'draw'}
              icon={<Pencil className="h-3 w-3 text-accent" />}
              onClick={() => setActiveTool('draw')}
            >
              {t('map.toolDraw')}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              active={activeTool === 'eraser'}
              icon={<Eraser className="h-3 w-3 text-semantic-damage" />}
              onClick={() => setActiveTool('eraser')}
            >
              {t('map.toolEraser')}
            </Button>
          </div>

          <div className="h-4 w-px bg-hairline" />

          <div className="flex items-center gap-1">
            {PALETTE_COLORS.map((c) => {
              const colorName = t(c.key);
              const isSelected =
                activeTool === 'draw' &&
                currentBrushColor.toLowerCase() === c.value.toLowerCase();
              return (
                <Tooltip key={c.value} content={`${t('map.colorPrefix')}${colorName}`}>
                  <Button
                    variant="icon"
                    size="xs"
                    active={isSelected}
                    aria-label={colorName}
                    className="w-6 h-6 min-h-6 min-w-6 rounded-full p-0"
                    onClick={() => {
                      setBrushColor(c.value);
                      if (activeTool !== 'draw') setActiveTool('draw');
                    }}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-border-strong"
                      style={{ backgroundColor: c.value }}
                    />
                  </Button>
                </Tooltip>
              );
            })}
          </div>

          <div className="h-4 w-px bg-hairline" />

          <div className="flex items-center gap-1">
            {[2, 5, 12, 24].map((w) => (
              <Button
                key={w}
                variant="secondary"
                size="xs"
                active={currentBrushWidth === w}
                className="font-mono px-2"
                onClick={() => {
                  setBrushWidth(w);
                  if (activeTool !== 'draw' && activeTool !== 'eraser') {
                    setActiveTool('draw');
                  }
                }}
              >
                {w}px
              </Button>
            ))}
          </div>

          <div className="h-4 w-px bg-hairline" />

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              disabled={drawingLines.length === 0}
              icon={<Undo2 className="h-3 w-3" />}
              onClick={undoLastDrawing}
            >
              {t('map.toolUndo')}
              {drawingLines.length > 0 ? ` (${drawingLines.length})` : ''}
            </Button>
            <Button
              variant="danger"
              size="xs"
              disabled={drawingLines.length === 0}
              icon={<Trash2 className="h-3 w-3" />}
              onClick={clearAllDrawings}
            >
              {t('map.clearDrawings')}
            </Button>
          </div>
        </>
      )}

      {isFogActive && !isBrushActive && !isWallActive && (
        <>
          <Switch
            size="sm"
            checked={isFogEnabled}
            onChange={toggleFog}
            label={t('map.toolFog')}
          />

          <Button
            variant="secondary"
            size="xs"
            active={activeTool === 'fog'}
            onClick={() => setActiveTool(activeTool === 'fog' ? 'select' : 'fog')}
          >
            {t('map.fogEditor')}
          </Button>

          <Tabs
            size="xs"
            variant="segmented"
            activeId={fogToolMode}
            onChange={(id) => {
              setFogToolMode(id as 'reveal' | 'conceal');
              if (activeTool !== 'fog') setActiveTool('fog');
            }}
            items={[
              {
                id: 'reveal',
                label: t('map.reveal'),
                icon: <Eye className="h-3 w-3 text-semantic-save" />,
              },
              {
                id: 'conceal',
                label: t('map.fogConceal'),
                icon: <EyeOff className="h-3 w-3 text-semantic-magic" />,
              },
            ]}
          />

          <Tabs
            size="xs"
            variant="segmented"
            activeId={fogShapeType}
            onChange={(id) => {
              setFogShapeType(id as 'brush' | 'rect');
              if (activeTool !== 'fog') setActiveTool('fog');
            }}
            items={[
              {
                id: 'brush',
                label: t('map.fogBrush'),
                icon: <Circle className="h-3 w-3" />,
              },
              {
                id: 'rect',
                label: t('map.fogRect'),
                icon: <Square className="h-3 w-3" />,
              },
            ]}
          />

          {fogShapeType === 'brush' && (
            <div className="flex items-center gap-1.5">
              <div className="w-24">
                <RangeSlider
                  min={20}
                  max={160}
                  step={10}
                  value={fogBrushSize}
                  onChange={(e) => setFogBrushSize(Number(e.target.value))}
                />
              </div>
              {[30, 60, 100].map((sz) => (
                <Button
                  key={sz}
                  variant="secondary"
                  size="xs"
                  active={fogBrushSize === sz}
                  className="font-mono px-1.5"
                  onClick={() => setFogBrushSize(sz)}
                >
                  {sz === 30 ? 'S' : sz === 60 ? 'M' : 'L'}
                </Button>
              ))}
            </div>
          )}

          {fogShapes.length > 0 && (
            <Button
              variant="ghost"
              size="xs"
              icon={<Undo2 className="h-3 w-3" />}
              onClick={undoLastFog}
              title={t('map.undoFogTip')}
            />
          )}

          <Button variant="info" size="xs" onClick={revealAllFog}>
            {t('map.revealAll')}
          </Button>
          <Button variant="outline" size="xs" onClick={concealAllFog}>
            {t('map.concealAll')}
          </Button>
        </>
      )}

      {isWallActive && (
        <>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              active={activeTool === 'wall'}
              icon={<ToyBrick className="h-3 w-3 text-semantic-save" />}
              onClick={() => setActiveTool('wall')}
            >
              {t('map.wallLabel')}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              active={activeTool === 'door'}
              icon={<DoorClosed className="h-3 w-3 text-accent" />}
              onClick={() => setActiveTool('door')}
            >
              {t('map.doorLabel')}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              active={activeTool === 'secret_door'}
              icon={<EyeOff className="h-3 w-3 text-semantic-magic" />}
              onClick={() => setActiveTool('secret_door')}
            >
              {t('map.secretDoorLabel')}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              active={activeTool === 'window'}
              icon={<AppWindow className="h-3 w-3 text-semantic-save" />}
              onClick={() => setActiveTool('window')}
            >
              {t('map.windowLabel')}
            </Button>
          </div>

          <Badge variant="neutral">{t('map.disableSnapHint')}</Badge>

          {walls.length > 0 && (
            <Button
              variant="danger"
              size="xs"
              icon={<Trash2 className="h-3 w-3" />}
              onClick={clearWalls}
            >
              {t('map.clearBarriers')} ({walls.length})
            </Button>
          )}
        </>
      )}
    </Card>
  );
}
