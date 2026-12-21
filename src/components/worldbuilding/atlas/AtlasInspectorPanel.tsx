import React, { useMemo, useState } from 'react';
import {
  Brush,
  ChevronDown,
  ChevronRight,
  Compass,
  Droplets,
  Eye,
  EyeOff,
  MapPin,
  Mountain,
  Move,
  RefreshCw,
  Route,
  Sparkles,
  Stamp,
  Trash2,
  Type,
  Waves,
} from 'lucide-react';
import { getAllAtlasStampDefs, AtlasStampCategory } from '../../../data/atlasStamps';
import { usePluginStore } from '../../../store/pluginStore';
import {
  AtlasBiome,
  AtlasConfig,
  AtlasData,
  AtlasPaletteId,
  AtlasPreset,
} from '../../../engine/worldAtlasGenerator';
import { useTranslation } from '../../../i18n';
import { Button, Input, Select, Switch, Tabs } from '../../ui';

export type AtlasEditorTool =
  | 'pan'
  | 'pin'
  | 'land'
  | 'water'
  | 'biome'
  | 'river'
  | 'road'
  | 'stamp'
  | 'label'
  | 'fog_hide'
  | 'fog_reveal';

type InspectorTab = 'landscape' | 'cartography';

interface AtlasInspectorPanelProps {
  atlasData: AtlasData;
  activeTool: AtlasEditorTool;
  onToolChange: (tool: AtlasEditorTool) => void;
  brushRadius: number;
  onBrushRadiusChange: (r: number) => void;
  activeBiome: AtlasBiome;
  onActiveBiomeChange: (b: AtlasBiome) => void;
  selectedStampId: string;
  onSelectStampId: (id: string) => void;
  stampScale: number;
  onStampScaleChange: (s: number) => void;
  stampRotation: number;
  onStampRotationChange: (deg: number) => void;
  stampLabel: string;
  onStampLabelChange: (val: string) => void;
  stampSpray: boolean;
  onStampSprayChange: (val: boolean) => void;
  autoCreateNoteOnStamp: boolean;
  onAutoCreateNoteOnStampChange: (val: boolean) => void;
  labelText: string;
  onLabelTextChange: (val: string) => void;
  labelSize: 'region' | 'city' | 'sea';
  onLabelSizeChange: (val: 'region' | 'city' | 'sea') => void;
  pendingSplineCount: number;
  onFinishSpline: () => void;
  onCancelSpline: () => void;
  onUpdateConfig: (updates: Partial<AtlasConfig>) => void;
  onToggleFogDefault: (hidden: boolean) => void;
  onClearFog: () => void;
  onResetEdits: () => void;
}

export const AtlasInspectorPanel: React.FC<AtlasInspectorPanelProps> = ({
  atlasData,
  activeTool,
  onToolChange,
  brushRadius,
  onBrushRadiusChange,
  activeBiome,
  onActiveBiomeChange,
  selectedStampId,
  onSelectStampId,
  stampScale,
  onStampScaleChange,
  stampRotation,
  onStampRotationChange,
  stampLabel,
  onStampLabelChange,
  stampSpray,
  onStampSprayChange,
  autoCreateNoteOnStamp,
  onAutoCreateNoteOnStampChange,
  labelText,
  onLabelTextChange,
  labelSize,
  onLabelSizeChange,
  pendingSplineCount,
  onFinishSpline,
  onCancelSpline,
  onUpdateConfig,
  onToggleFogDefault,
  onClearFog,
  onResetEdits,
}) => {
  const { t } = useTranslation();
  const plugins = usePluginStore((s) => s.plugins);
  const [activeTab, setActiveTab] = useState<InspectorTab>('landscape');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [stampCategory, setStampCategory] = useState<AtlasStampCategory>('civilization');

  const landscapeTools: Array<{ id: AtlasEditorTool; label: string; icon: React.ReactNode }> = [
    { id: 'pan', label: t('wb.atlasToolPan'), icon: <Move className="w-3.5 h-3.5" /> },
    { id: 'land', label: t('wb.atlasToolLand'), icon: <Mountain className="w-3.5 h-3.5" /> },
    { id: 'water', label: t('wb.atlasToolWater'), icon: <Waves className="w-3.5 h-3.5" /> },
    { id: 'biome', label: t('wb.atlasToolBiome'), icon: <Brush className="w-3.5 h-3.5" /> },
  ];

  const cartographyTools: Array<{ id: AtlasEditorTool; label: string; icon: React.ReactNode }> = [
    { id: 'pan', label: t('wb.atlasToolPan'), icon: <Move className="w-3.5 h-3.5" /> },
    { id: 'pin', label: t('wb.placePin'), icon: <MapPin className="w-3.5 h-3.5" /> },
    { id: 'river', label: t('wb.atlasToolRiver'), icon: <Droplets className="w-3.5 h-3.5" /> },
    { id: 'road', label: t('wb.atlasToolRoad'), icon: <Route className="w-3.5 h-3.5" /> },
    { id: 'stamp', label: t('wb.atlasToolStamp'), icon: <Stamp className="w-3.5 h-3.5" /> },
    { id: 'label', label: t('wb.atlasToolLabel'), icon: <Type className="w-3.5 h-3.5" /> },
    { id: 'fog_hide', label: t('wb.atlasToolFogHide'), icon: <EyeOff className="w-3.5 h-3.5" /> },
    { id: 'fog_reveal', label: t('wb.atlasToolFogReveal'), icon: <Eye className="w-3.5 h-3.5" /> },
  ];

  const presetOptions = [
    { value: 'continent', label: t('wb.atlasPresetContinent') },
    { value: 'archipelago', label: t('wb.atlasPresetArchipelago') },
    { value: 'twin_continents', label: t('wb.atlasPresetTwinContinents') },
    { value: 'inland_sea', label: t('wb.atlasPresetInlandSea') },
    { value: 'region', label: t('wb.atlasPresetRegion') },
  ];

  const paletteOptions = [
    { value: 'physical_biomes', label: t('wb.atlasPaletteBiomes') },
    { value: 'classic_parchment', label: t('wb.atlasPaletteParchment') },
    { value: 'dark_tactical', label: t('wb.atlasPaletteDark') },
    { value: 'ink_monochrome', label: t('wb.atlasPaletteInk') },
  ];

  const biomeOptions: Array<{ value: AtlasBiome; label: string }> = [
    { value: 'plains', label: t('wb.atlasBiomePlains') },
    { value: 'forest', label: t('wb.atlasBiomeForest') },
    { value: 'hills', label: t('wb.atlasBiomeHills') },
    { value: 'mountain', label: t('wb.atlasBiomeMountain') },
    { value: 'desert', label: t('wb.atlasBiomeDesert') },
    { value: 'swamp', label: t('wb.atlasBiomeSwamp') },
    { value: 'snow', label: t('wb.atlasBiomeSnow') },
  ];

  const filteredStamps = useMemo(
    () => getAllAtlasStampDefs().filter((s) => s.category === stampCategory),
    [plugins, stampCategory]
  );

  const renderToolGrid = (items: Array<{ id: AtlasEditorTool; label: string; icon: React.ReactNode }>) => (
    <div className="grid grid-cols-2 gap-1.5">
      {items.map((btn) => (
        <Button
          key={btn.id}
          variant={activeTool === btn.id ? 'primary' : 'secondary'}
          size="xs"
          onClick={() => onToolChange(btn.id)}
          icon={btn.icon}
          className="justify-start"
        >
          <span className="truncate">{btn.label}</span>
        </Button>
      ))}
    </div>
  );

  return (
    <aside className="w-72 shrink-0 border-r border-hairline bg-surface/95 flex flex-col overflow-hidden text-xs">
      {/* 2 Clean Tabs: Landscape / Cartography */}
      <div className="p-2.5 border-b border-hairline shrink-0">
        <Tabs
          variant="segmented"
          size="xs"
          activeId={activeTab}
          onChange={setActiveTab}
          className="w-full"
          items={[
            {
              id: 'landscape',
              label: t('wb.atlasTabLandscape'),
              icon: <Mountain className="w-3.5 h-3.5" />,
            },
            {
              id: 'cartography',
              label: t('wb.atlasTabCartography'),
              icon: <Compass className="w-3.5 h-3.5" />,
            },
          ]}
        />
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {activeTab === 'landscape' ? (
          <>
            {/* Quick World Generation */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-accent" />
                  <span>{t('wb.atlasGeneratorHeader')}</span>
                </span>
                <Button
                  variant="primary"
                  size="xs"
                  icon={<RefreshCw className="w-3 h-3" />}
                  onClick={() =>
                    onUpdateConfig({ seed: `atlas-${Math.random().toString(36).slice(2, 7)}` })
                  }
                >
                  {t('wb.atlasNewWorldBtn')}
                </Button>
              </div>

              <div>
                <label className="text-[11px] text-muted block mb-1">{t('wb.atlasPresetLabel')}</label>
                <Select
                  value={atlasData.config.preset}
                  options={presetOptions}
                  onChange={(e) => onUpdateConfig({ preset: e.target.value as AtlasPreset })}
                />
              </div>

              <div>
                <label className="text-[11px] text-muted block mb-1">{t('wb.atlasPaletteLabel')}</label>
                <Select
                  value={atlasData.config.palette}
                  options={paletteOptions}
                  onChange={(e) => onUpdateConfig({ palette: e.target.value as AtlasPaletteId })}
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-secondary mb-0.5">
                  <span>{t('wb.atlasSeaLevel')}</span>
                  <span className="tabular-nums text-muted">
                    {Math.round(atlasData.config.seaLevel * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.28}
                  max={0.68}
                  step={0.02}
                  value={atlasData.config.seaLevel}
                  onChange={(e) => onUpdateConfig({ seaLevel: Number(e.target.value) })}
                  className="w-full accent-accent"
                />
              </div>

              {/* Advanced Generation Spoiler */}
              <div className="pt-1">
                <Button
                  variant="ghost"
                  size="xs"
                  icon={
                    showAdvanced ? (
                      <ChevronDown className="w-3.5 h-3.5 text-muted" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-muted" />
                    )
                  }
                  onClick={() => setShowAdvanced((v) => !v)}
                  className="w-full justify-start px-1 text-muted hover:text-primary"
                >
                  <span>{t('wb.atlasAdvancedToggle')}</span>
                </Button>

                {showAdvanced && (
                  <div className="mt-2 p-2.5 rounded-md border border-hairline bg-canvas/50 space-y-2.5">
                    <div>
                      <label className="text-[11px] text-muted block mb-1">{t('wb.atlasSeedLabel')}</label>
                      <Input
                        value={atlasData.config.seed}
                        onChange={(e) => onUpdateConfig({ seed: e.target.value })}
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-secondary mb-0.5">
                        <span>{t('wb.atlasCoastRoughness')}</span>
                        <span className="tabular-nums text-muted">
                          {Math.round(atlasData.config.coastRoughness * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.2}
                        max={1.0}
                        step={0.05}
                        value={atlasData.config.coastRoughness}
                        onChange={(e) =>
                          onUpdateConfig({ coastRoughness: Number(e.target.value) })
                        }
                        className="w-full accent-accent"
                      />
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <Switch
                        size="sm"
                        checked={atlasData.config.showGrid ?? false}
                        onChange={(v) => onUpdateConfig({ showGrid: v })}
                        label={t('wb.atlasShowGrid')}
                      />
                      <Switch
                        size="sm"
                        checked={atlasData.config.showCompass !== false}
                        onChange={(v) => onUpdateConfig({ showCompass: v })}
                        label={t('wb.atlasShowCompass')}
                      />
                      <Switch
                        size="sm"
                        checked={atlasData.config.showScaleBar !== false}
                        onChange={(v) => onUpdateConfig({ showScaleBar: v })}
                        label={t('wb.atlasShowScaleBar')}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Terrain Brushes */}
            <div className="border-t border-hairline pt-3 space-y-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {t('wb.atlasToolsHeader')}
              </div>
              {renderToolGrid(landscapeTools)}

              {(activeTool === 'land' || activeTool === 'water' || activeTool === 'biome') && (
                <div className="p-2.5 rounded-md border border-hairline bg-canvas/50 space-y-2.5">
                  <div>
                    <div className="flex justify-between text-[11px] text-secondary mb-1">
                      <span>{t('wb.atlasBrushRadius')}</span>
                      <span className="tabular-nums text-muted">{brushRadius}%</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={16}
                      step={1}
                      value={brushRadius}
                      onChange={(e) => onBrushRadiusChange(Number(e.target.value))}
                      className="w-full accent-accent"
                    />
                  </div>
                  {activeTool === 'biome' && (
                    <div>
                      <label className="text-[11px] text-muted block mb-1">
                        {t('wb.atlasBiomeLabel')}
                      </label>
                      <Select
                        value={activeBiome}
                        options={biomeOptions}
                        onChange={(e) => onActiveBiomeChange(e.target.value as AtlasBiome)}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Cartography Tools */}
            <div className="space-y-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {t('wb.atlasTabCartography')}
              </div>
              {renderToolGrid(cartographyTools)}
            </div>

            {(activeTool === 'river' || activeTool === 'road') && (
              <div className="p-2.5 rounded-md border border-hairline bg-canvas/50 space-y-2">
                <div className="text-[11px] text-secondary">{t('wb.atlasSplineHint')}</div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="primary"
                    size="xs"
                    onClick={onFinishSpline}
                    disabled={pendingSplineCount < 2}
                    className="flex-1"
                  >
                    {t('wb.atlasFinishLine')} ({pendingSplineCount})
                  </Button>
                  {pendingSplineCount > 0 && (
                    <Button variant="secondary" size="xs" onClick={onCancelSpline}>
                      {t('wb.cancel')}
                    </Button>
                  )}
                </div>
              </div>
            )}

            {activeTool === 'stamp' && (
              <div className="p-2.5 rounded-md border border-hairline bg-canvas/50 space-y-2.5">
                <div className="flex gap-1">
                  <Button
                    variant={stampCategory === 'civilization' ? 'primary' : 'secondary'}
                    size="xs"
                    className="flex-1"
                    onClick={() => setStampCategory('civilization')}
                  >
                    {t('wb.atlasCategoryCivilization')}
                  </Button>
                  <Button
                    variant={stampCategory === 'nature' ? 'primary' : 'secondary'}
                    size="xs"
                    className="flex-1"
                    onClick={() => setStampCategory('nature')}
                  >
                    {t('wb.atlasCategoryNature')}
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto pr-0.5">
                  {filteredStamps.map((s) => (
                    <Button
                      key={s.id}
                      variant={selectedStampId === s.id ? 'primary' : 'secondary'}
                      size="xs"
                      onClick={() => onSelectStampId(s.id)}
                      className="justify-start"
                    >
                      <span className="truncate">{t(s.labelKey as any) || s.labelKey}</span>
                    </Button>
                  ))}
                </div>

                <Switch
                  size="sm"
                  checked={stampSpray}
                  onChange={onStampSprayChange}
                  label={t('wb.atlasSprayMode')}
                />

                {!stampSpray && (
                  <div>
                    <label className="text-[11px] text-muted block mb-1">
                      {t('wb.atlasStampLabelInput')}
                    </label>
                    <Input
                      value={stampLabel}
                      onChange={(e) => onStampLabelChange(e.target.value)}
                      placeholder={t('wb.atlasStampLabelPlaceholder')}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[10px] text-muted mb-0.5">
                      <span>{t('wb.atlasScale')}</span>
                      <span>{stampScale.toFixed(1)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.4}
                      step={0.1}
                      value={stampScale}
                      onChange={(e) => onStampScaleChange(Number(e.target.value))}
                      className="w-full accent-accent"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] text-muted mb-0.5">
                      <span>{t('wb.atlasRotation')}</span>
                      <span>{stampRotation}°</span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={15}
                      value={stampRotation}
                      onChange={(e) => onStampRotationChange(Number(e.target.value))}
                      className="w-full accent-accent"
                    />
                  </div>
                </div>

                {!stampSpray && (
                  <Switch
                    size="sm"
                    checked={autoCreateNoteOnStamp}
                    onChange={onAutoCreateNoteOnStampChange}
                    label={t('wb.atlasAutoNoteOnStamp')}
                  />
                )}
              </div>
            )}

            {activeTool === 'label' && (
              <div className="p-2.5 rounded-md border border-hairline bg-canvas/50 space-y-2">
                <div>
                  <label className="text-[11px] text-muted block mb-1">
                    {t('wb.atlasLabelText')}
                  </label>
                  <Input
                    value={labelText}
                    onChange={(e) => onLabelTextChange(e.target.value)}
                    placeholder={t('wb.atlasLabelPlaceholder')}
                  />
                </div>
                <div>
                  <label className="text-[11px] text-muted block mb-1">
                    {t('wb.atlasLabelSize')}
                  </label>
                  <Select
                    value={labelSize}
                    options={[
                      { value: 'region', label: t('wb.atlasLabelRegion') },
                      { value: 'city', label: t('wb.atlasLabelCity') },
                      { value: 'sea', label: t('wb.atlasLabelSea') },
                    ]}
                    onChange={(e) => onLabelSizeChange(e.target.value as 'region' | 'city' | 'sea')}
                  />
                </div>
              </div>
            )}

            {(activeTool === 'fog_hide' || activeTool === 'fog_reveal') && (
              <div className="p-2.5 rounded-md border border-hairline bg-canvas/50 space-y-2">
                <div className="flex justify-between text-[11px] text-secondary mb-1">
                  <span>{t('wb.atlasBrushRadius')}</span>
                  <span className="tabular-nums text-muted">{brushRadius}%</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={brushRadius}
                  onChange={(e) => onBrushRadiusChange(Number(e.target.value))}
                  className="w-full accent-accent"
                />
              </div>
            )}

            {/* World Fog of War & Reset */}
            <div className="border-t border-hairline pt-3 space-y-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                {t('wb.atlasFogHeader')}
              </div>
              <Switch
                size="sm"
                checked={Boolean(atlasData.fogDefaultHidden)}
                onChange={onToggleFogDefault}
                label={t('wb.atlasFogDefaultHidden')}
              />
              <div className="flex flex-wrap gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={onClearFog}
                  className="flex-1 whitespace-nowrap"
                >
                  {t('wb.atlasClearFog')}
                </Button>
                <Button
                  variant="danger"
                  size="xs"
                  icon={<Trash2 className="w-3 h-3" />}
                  onClick={onResetEdits}
                  title={t('wb.atlasResetEdits')}
                  className="flex-1 whitespace-nowrap"
                >
                  {t('wb.atlasResetEdits')}
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
