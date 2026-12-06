import { useState } from 'react';
import { ChevronDown, Crosshair, MapPin, Sparkles, Trash2 } from 'lucide-react';
import { AoeShape } from '../../../types/map';
import { useMapStore } from '../../../store/mapStore';
import { useTranslation } from '../../../i18n';
import { Button, Input, Popover, RangeSlider, Tabs, Tooltip } from '../../ui';

export const AOE_DAMAGE_COLORS = [
  { key: 'map.aoeColorFire' as const, name: 'Огонь', nameEn: 'Fire', value: '#EF4444' },
  { key: 'map.aoeColorCold' as const, name: 'Холод', nameEn: 'Cold', value: '#3B82F6' },
  { key: 'map.aoeColorRadiant' as const, name: 'Излучение', nameEn: 'Radiant', value: '#F59E0B' },
  { key: 'map.aoeColorForce' as const, name: 'Силовое поле', nameEn: 'Force', value: '#8B5CF6' },
  { key: 'map.aoeColorAcid' as const, name: 'Кислота', nameEn: 'Acid', value: '#10B981' },
  { key: 'map.aoeColorLightning' as const, name: 'Молния', nameEn: 'Lightning', value: '#EAB308' },
  { key: 'map.aoeColorBurn' as const, name: 'Ожог', nameEn: 'Burn', value: '#F97316' },
  { key: 'map.aoeColorNecrotic' as const, name: 'Некротика', nameEn: 'Necrotic', value: '#6366F1' },
];

export const QUICK_PRESETS = [
  {
    nameKey: 'map.aoePresetFireball' as const,
    descKey: 'map.aoePresetFireballDesc' as const,
    name: 'Огненный шар (20 фт)',
    nameEn: 'Fireball (20 ft.)',
    icon: '',
    shape: 'circle' as AoeShape,
    sizeFeet: 20,
    color: '#EF4444',
    desc: 'Сфера 20 фт (4 кл.) [Огонь]',
    descEn: 'Sphere 20 ft. (4 cells) [Fire]',
  },
  {
    nameKey: 'map.aoePresetAura' as const,
    descKey: 'map.aoePresetAuraDesc' as const,
    name: 'Аура / Стражи (15 фт)',
    nameEn: 'Spirit Guardians / Aura (15 ft.)',
    icon: '',
    shape: 'circle' as AoeShape,
    sizeFeet: 15,
    color: '#F59E0B',
    desc: 'Сфера 15 фт (3 кл.) [Излучение]',
    descEn: 'Sphere 15 ft. (3 cells) [Radiant]',
  },
  {
    nameKey: 'map.aoePresetConeCold' as const,
    descKey: 'map.aoePresetConeColdDesc' as const,
    name: 'Конус холода (60 фт)',
    nameEn: 'Cone of Cold (60 ft.)',
    icon: '',
    shape: 'cone' as AoeShape,
    sizeFeet: 60,
    color: '#3B82F6',
    desc: 'Конус 60 фт (12 кл.) [Холод]',
    descEn: 'Cone 60 ft. (12 cells) [Cold]',
  },
  {
    nameKey: 'map.aoePresetBurningHands' as const,
    descKey: 'map.aoePresetBurningHandsDesc' as const,
    name: 'Руки возгорания (15 фт)',
    nameEn: 'Burning Hands (15 ft.)',
    icon: '',
    shape: 'cone' as AoeShape,
    sizeFeet: 15,
    color: '#F97316',
    desc: 'Конус 15 фт (3 кл.) [Огонь]',
    descEn: 'Cone 15 ft. (3 cells) [Fire]',
  },
  {
    nameKey: 'map.aoePresetLightning' as const,
    descKey: 'map.aoePresetLightningDesc' as const,
    name: 'Молния (100x5 фт)',
    nameEn: 'Lightning Bolt (100x5 ft.)',
    icon: '',
    shape: 'line' as AoeShape,
    sizeFeet: 100,
    color: '#EAB308',
    desc: 'Линия 100x5 фт (20 кл.) [Молния]',
    descEn: 'Line 100x5 ft. (20 cells) [Lightning]',
  },
  {
    nameKey: 'map.aoePresetWeb' as const,
    descKey: 'map.aoePresetWebDesc' as const,
    name: 'Паутина / Куб (20 фт)',
    nameEn: 'Web / Cube (20 ft.)',
    icon: '',
    shape: 'cube' as AoeShape,
    sizeFeet: 20,
    color: '#10B981',
    desc: 'Куб 20 фт (4x4 кл.) [Контроль]',
    descEn: 'Cube 20 ft. (4x4 cells) [Control]',
  },
  {
    nameKey: 'map.aoePresetThunder' as const,
    descKey: 'map.aoePresetThunderDesc' as const,
    name: 'Громовая волна (15 фт)',
    nameEn: 'Thunderwave (15 ft.)',
    icon: '',
    shape: 'cube' as AoeShape,
    sizeFeet: 15,
    color: '#8B5CF6',
    desc: 'Куб 15 фт (3x3 кл.) [Звук / Сила]',
    descEn: 'Cube 15 ft. (3x3 cells) [Thunder / Force]',
  },
];

interface AoePopoverProps {
  getViewportCenter: () => { x: number; y: number };
}

export function AoePopover({ getViewportCenter }: AoePopoverProps) {
  const { t } = useTranslation();

  const activeTool = useMapStore((s) => s.activeTool);
  const aoeTemplates = useMapStore((s) => s.aoeTemplates);
  const addAoeTemplate = useMapStore((s) => s.addAoeTemplate);
  const clearAoeTemplates = useMapStore((s) => s.clearAoeTemplates);
  const setSelectedAoeId = useMapStore((s) => s.setSelectedAoeId);
  const setActiveTool = useMapStore((s) => s.setActiveTool);
  const setPendingAoe = useMapStore((s) => s.setPendingAoe);

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'presets' | 'custom'>('presets');
  const [customShape, setCustomShape] = useState<AoeShape>('circle');
  const [customSize, setCustomSize] = useState<number>(20);
  const [customColor, setCustomColor] = useState<string>('#EF4444');
  const [customLabel, setCustomLabel] = useState<string>('');

  const handleApplyTemplate = (
    template: { shape: AoeShape; sizeFeet: number; color: string; label?: string },
    mode: 'center' | 'placement' = 'center'
  ) => {
    if (mode === 'center') {
      const { x, y } = getViewportCenter();
      const id = addAoeTemplate({
        shape: template.shape,
        sizeFeet: template.sizeFeet,
        x,
        y,
        rotation: 0,
        color: template.color,
        label: template.label,
      });
      setSelectedAoeId(id);
      setActiveTool('select');
      setIsOpen(false);
    } else {
      setActiveTool('aoe');
      setPendingAoe({
        shape: template.shape,
        sizeFeet: template.sizeFeet,
        rotation: 0,
        color: template.color,
        label: template.label,
      });
      setIsOpen(false);
    }
  };

  const labelText = t('map.aoeTemplatesLabel');
  const shapeLabel =
    customShape === 'circle'
      ? t('map.aoeShapeCircle')
      : customShape === 'cone'
      ? t('map.aoeShapeCone')
      : customShape === 'line'
      ? t('map.aoeShapeLine')
      : t('map.aoeShapeCube');
  const unit = t('map.feetUnit');

  return (
    <div className="flex items-center gap-0.5">
      <Popover
        open={isOpen}
        onOpenChange={setIsOpen}
        placement="top"
        align="center"
        panelClassName="w-[340px] max-w-[92vw] p-3 space-y-3"
        trigger={
          <Tooltip content={t('map.aoeTemplatesTip')}>
            <Button
              variant="ghost"
              size="sm"
              active={isOpen || activeTool === 'aoe'}
              aria-label={labelText}
              className="px-2 gap-1"
            >
              <Sparkles className="h-3.5 w-3.5 text-semantic-magic" />
              <span className="sr-only">{labelText}</span>
              <span className="hidden sm:inline text-xs font-medium">AoE</span>
              <ChevronDown
                className={`h-3 w-3 text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
              />
            </Button>
          </Tooltip>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-hairline pb-2">
            <span className="text-xs font-heading font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {t('map.aoeTitle')}
            </span>
            <Tabs
              size="xs"
              variant="segmented"
              activeId={activeTab}
              onChange={(id) => setActiveTab(id as 'presets' | 'custom')}
              items={[
                { id: 'presets', label: t('map.aoePresetsTab') },
                { id: 'custom', label: t('map.aoeCustomTab') },
              ]}
            />
          </div>

          {activeTab === 'presets' ? (
            <div className="space-y-1.5">
              <p className="text-[11px] text-muted">{t('map.aoePresetHint')}</p>
              <div className="space-y-1 max-h-64 overflow-y-auto pr-0.5">
                {QUICK_PRESETS.map((preset) => {
                  const presetName = t(preset.nameKey);
                  const presetDesc = t(preset.descKey);
                  return (
                    <div
                      key={preset.name}
                      className="flex items-center justify-between gap-1.5 p-1.5 rounded-md bg-surface border border-hairline hover:border-border-strong"
                    >
                      <Button
                        variant="ghost"
                        size="xs"
                        className="flex-1 justify-start text-left min-w-0 h-auto py-1 px-1.5"
                        onClick={() =>
                          handleApplyTemplate({ ...preset, label: presetName }, 'center')
                        }
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full flex-shrink-0 border border-hairline"
                          style={{ backgroundColor: preset.color }}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-primary truncate">
                            {presetName}
                          </div>
                          <div className="text-[10px] text-muted truncate">{presetDesc}</div>
                        </div>
                      </Button>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="secondary"
                          size="xs"
                          icon={<MapPin className="h-3 w-3 text-accent" />}
                          onClick={() =>
                            handleApplyTemplate({ ...preset, label: presetName }, 'center')
                          }
                          title={t('map.aoePlaceCenterTip')}
                        >
                          <span className="hidden sm:inline">{t('map.aoeCenterBtn')}</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="xs"
                          icon={<Crosshair className="h-3 w-3 text-semantic-magic" />}
                          onClick={() =>
                            handleApplyTemplate({ ...preset, label: presetName }, 'placement')
                          }
                          title={t('map.aoePlaceClickTip')}
                        >
                          <span className="hidden sm:inline">{t('map.aoeClickBtn')}</span>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1.5">
                  {t('map.aoeAreaShape')}
                </span>
                <Tabs
                  size="xs"
                  fullWidth
                  variant="segmented"
                  activeId={customShape}
                  onChange={(id) => setCustomShape(id as AoeShape)}
                  items={[
                    { id: 'circle', label: t('map.aoeShapeCircle') },
                    { id: 'cone', label: t('map.aoeShapeCone') },
                    { id: 'line', label: t('map.aoeShapeLine') },
                    { id: 'cube', label: t('map.aoeShapeCube') },
                  ]}
                />
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {[5, 10, 15, 20, 30, 40, 60, 100].map((ft) => (
                    <Button
                      key={ft}
                      variant="secondary"
                      size="xs"
                      active={customSize === ft}
                      className="font-mono px-2"
                      onClick={() => setCustomSize(ft)}
                    >
                      {ft}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <RangeSlider
                    label={
                      customShape === 'line'
                        ? t('map.aoeLengthLabel')
                        : t('map.aoeRadiusSizeLabel')
                    }
                    valueLabel={`${customSize} ${unit}`}
                    min={5}
                    max={120}
                    step={5}
                    value={customSize}
                    onChange={(e) => setCustomSize(Number(e.target.value))}
                  />
                  <Input
                    type="number"
                    numeric
                    min={5}
                    max={300}
                    step={5}
                    value={customSize}
                    onChange={(e) => setCustomSize(Math.max(5, Number(e.target.value) || 5))}
                    className="w-16 text-center"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1.5">
                  {t('map.aoeColorEnergyLabel')}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {AOE_DAMAGE_COLORS.map((c) => {
                    const colorLabel = t(c.key);
                    return (
                      <Button
                        key={c.value}
                        variant="icon"
                        size="xs"
                        active={customColor === c.value}
                        title={colorLabel}
                        aria-label={colorLabel}
                        onClick={() => setCustomColor(c.value)}
                        className="rounded-full p-0.5"
                      >
                        <span
                          className="w-4 h-4 rounded-full border border-hairline"
                          style={{ backgroundColor: c.value }}
                        />
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                  {t('map.aoeLabelOptional')}
                </span>
                <Input
                  type="text"
                  value={customLabel}
                  onChange={(e) => setCustomLabel(e.target.value)}
                  placeholder={`${shapeLabel} (${customSize} ${unit})`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-hairline">
                <Button
                  variant="primary"
                  size="sm"
                  icon={<MapPin className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const label = customLabel.trim() || `${shapeLabel} (${customSize} ${unit})`;
                    handleApplyTemplate(
                      { shape: customShape, sizeFeet: customSize, color: customColor, label },
                      'center'
                    );
                  }}
                >
                  {t('map.aoeToCenterBtn')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Crosshair className="h-3.5 w-3.5 text-semantic-magic" />}
                  onClick={() => {
                    const label = customLabel.trim() || `${shapeLabel} (${customSize} ${unit})`;
                    handleApplyTemplate(
                      { shape: customShape, sizeFeet: customSize, color: customColor, label },
                      'placement'
                    );
                  }}
                >
                  {t('map.aoePlaceWithClickBtn')}
                </Button>
              </div>
            </div>
          )}

          {aoeTemplates.length > 0 && (
            <div className="pt-2 border-t border-hairline flex justify-end">
              <Button
                variant="danger"
                size="xs"
                icon={<Trash2 className="h-3 w-3" />}
                onClick={() => {
                  clearAoeTemplates();
                  setIsOpen(false);
                }}
              >
                {t('map.aoeClearAll')} ({aoeTemplates.length})
              </Button>
            </div>
          )}
        </div>
      </Popover>

      {aoeTemplates.length > 0 && (
        <Tooltip content={t('map.aoeClearAllTip')}>
          <Button
            variant="danger"
            size="xs"
            onClick={clearAoeTemplates}
            icon={<Trash2 className="h-3.5 w-3.5" />}
            aria-label={t('map.aoeClearAllTip')}
          >
            <span className="font-mono">({aoeTemplates.length})</span>
          </Button>
        </Tooltip>
      )}
    </div>
  );
}
