import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Check,
  Dices,
  Eye,
  Grid,
  Layers,
  Plus,
  RefreshCw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useMapStore } from '../../store/mapStore';
import { useSceneStore } from '../../store/sceneStore';
import { usePartyStore } from '../../store/partyStore';
import { useTranslation } from '../../i18n';
import {
  DUNGEON_PALETTES,
  DungeonGeneratorStyle,
  DungeonPaletteId,
  DungeonTextureId,
  GeneratedDungeonResult,
  generateProceduralDungeon,
} from '../../engine/proceduralDungeon';
import {
  Badge,
  Button,
  Card,
  Input,
  Modal,
  RangeSlider,
  Select,
  Switch,
  Tabs,
} from '../ui';

const GRID_PRESETS = [
  { label: '20x20', w: 20, h: 20 },
  { label: '30x30', w: 30, h: 30 },
  { label: '40x40', w: 40, h: 40 },
  { label: '40x22 (16:9)', w: 40, h: 22 },
  { label: '48x27 (FHD)', w: 48, h: 27 },
  { label: '60x60 (Mega)', w: 60, h: 60 },
];

export function ProceduralMapModal() {
  const { t, language } = useTranslation();

  const isProceduralModalOpen = useMapStore((s) => s.isProceduralModalOpen);
  const closeProceduralModal = useMapStore((s) => s.closeProceduralModal);
  const setImageUrl = useMapStore((s) => s.setImageUrl);
  const setGridCellSize = useMapStore((s) => s.setGridCellSize);
  const setWalls = useMapStore((s) => s.setWalls);
  const setBackgroundTexture = useMapStore((s) => s.setBackgroundTexture);

  const createScene = useSceneStore((s) => s.createScene);
  const updateScene = useSceneStore((s) => s.updateScene);
  const switchScene = useSceneStore((s) => s.switchScene);
  const syncCurrentMapToActiveScene = useSceneStore((s) => s.syncCurrentMapToActiveScene);
  const showToast = usePartyStore((s) => s.showToast);

  const [style, setStyle] = useState<DungeonGeneratorStyle>('caves');
  const [gridWidth, setGridWidth] = useState<number>(30);
  const [gridHeight, setGridHeight] = useState<number>(30);
  const [palette, setPalette] = useState<DungeonPaletteId>('granite');
  const [texture, setTexture] = useState<DungeonTextureId>('none');
  const [roomDensity, setRoomDensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [corridorWidth, setCorridorWidth] = useState<1 | 2>(2);
  const [caveWinding, setCaveWinding] = useState<number>(0.75);
  const [doorFrequency, setDoorFrequency] = useState<'none' | 'some' | 'all'>('none');
  const [includeSecretRooms, setIncludeSecretRooms] = useState<boolean>(true);
  const [initialFillRate, setInitialFillRate] = useState<number>(0.46);
  const [smoothIterations, setSmoothIterations] = useState<number>(4);
  const [seed, setSeed] = useState<number>(() => Math.floor(Math.random() * 1000000));
  const [sceneTitle, setSceneTitle] = useState<string>(() => t('proceduralMap.styleCaves'));

  const [generationResult, setGenerationResult] = useState<GeneratedDungeonResult | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleGenerate = useCallback(
    (customSeed?: number) => {
      setIsGenerating(true);
      const activeSeed = customSeed !== undefined ? customSeed : seed;
      setTimeout(() => {
        try {
          const result = generateProceduralDungeon({
            style,
            gridWidth,
            gridHeight,
            cellSize: 50,
            palette,
            texture,
            roomDensity,
            corridorWidth,
            caveWinding,
            doorFrequency,
            includeSecretRooms,
            initialFillRate,
            smoothIterations,
            seed: activeSeed,
          });
          setGenerationResult(result);
        } catch (err) {
          console.error('[ProceduralMapModal] Generation failed:', err);
        } finally {
          setIsGenerating(false);
        }
      }, 16);
    },
    [
      style,
      gridWidth,
      gridHeight,
      palette,
      texture,
      roomDensity,
      corridorWidth,
      caveWinding,
      doorFrequency,
      includeSecretRooms,
      initialFillRate,
      smoothIterations,
      seed,
    ]
  );

  useEffect(() => {
    if (!isProceduralModalOpen) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      handleGenerate();
    }, 90);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [
    isProceduralModalOpen,
    style,
    gridWidth,
    gridHeight,
    palette,
    texture,
    roomDensity,
    corridorWidth,
    caveWinding,
    doorFrequency,
    includeSecretRooms,
    initialFillRate,
    smoothIterations,
    seed,
    handleGenerate,
  ]);

  const handleRandomizeSeed = () => {
    const newSeed = Math.floor(Math.random() * 1000000);
    setSeed(newSeed);
    handleGenerate(newSeed);
  };

  useEffect(() => {
    if (style === 'caves') setSceneTitle(t('proceduralMap.styleCaves'));
    else if (style === 'bsp') setSceneTitle(t('proceduralMap.styleBsp'));
    else if (style === 'mixed') setSceneTitle(t('proceduralMap.styleMixed'));
    else if (style === 'labyrinth') setSceneTitle(t('proceduralMap.styleLabyrinth'));
    else setSceneTitle(t('proceduralMap.styleCellular'));
  }, [style, language, t]);

  const handleApplyToCurrentMap = () => {
    if (!generationResult) return;
    setImageUrl(
      generationResult.backgroundDataUrl,
      generationResult.width,
      generationResult.height,
      false
    );
    setGridCellSize(generationResult.gridSize);
    setWalls(generationResult.walls);
    if (texture !== 'none' && texture !== 'transparent') {
      setBackgroundTexture(texture as any);
    }
    syncCurrentMapToActiveScene();
    closeProceduralModal();
    if (showToast) {
      showToast(
        t('proceduralMap.toastApplied', {
          name: sceneTitle,
          walls: generationResult.walls.length,
        })
      );
    }
  };

  const handleCreateNewScene = () => {
    if (!generationResult) return;
    const newName = sceneTitle.trim() || t('proceduralMap.mapGenerator');
    const newSceneId = createScene(newName, generationResult.backgroundDataUrl, false);
    updateScene(newSceneId, {
      imageWidth: generationResult.width,
      imageHeight: generationResult.height,
      gridCellSize: generationResult.gridSize,
      walls: generationResult.walls,
    });
    if (texture !== 'none' && texture !== 'transparent') {
      setBackgroundTexture(texture as any);
    }
    switchScene(newSceneId);
    closeProceduralModal();
    if (showToast) {
      showToast(
        t('proceduralMap.toastCreated', {
          name: newName,
          walls: generationResult.walls.length,
        })
      );
    }
  };

  const activePresetKey =
    GRID_PRESETS.find((p) => p.w === gridWidth && p.h === gridHeight)?.label || 'custom';

  return (
    <Modal
      isOpen={Boolean(isProceduralModalOpen)}
      onClose={closeProceduralModal}
      size="xl"
      title={t('proceduralMap.title')}
      subtitle={t('proceduralMap.subtitle')}
      icon={<Wand2 className="h-4 w-4" />}
      headerActions={
        <Button
          variant="secondary"
          size="sm"
          disabled={isGenerating}
          icon={
            <Dices
              className={`h-3.5 w-3.5 text-accent ${isGenerating ? 'animate-spin' : ''}`}
            />
          }
          onClick={handleRandomizeSeed}
        >
          {t('proceduralMap.randomSeed')}
        </Button>
      }
      footer={
        <div className="w-full flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" onClick={closeProceduralModal}>
            {t('common.cancel')}
          </Button>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={!generationResult || isGenerating}
              icon={<Check className="h-3.5 w-3.5 text-semantic-heal" />}
              onClick={handleApplyToCurrentMap}
            >
              {t('proceduralMap.applyCurrent')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!generationResult || isGenerating}
              icon={<Plus className="h-3.5 w-3.5" />}
              onClick={handleCreateNewScene}
            >
              {t('proceduralMap.createNewScene')}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
        {/* Left Column: Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* Style Tabs */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-accent" />
              <span>{t('proceduralMap.generatorType')}</span>
            </label>
            <Tabs
              size="xs"
              variant="segmented"
              fullWidth
              activeId={style}
              onChange={(id) => setStyle(id as DungeonGeneratorStyle)}
              items={[
                { id: 'caves', label: t('proceduralMap.styleCaves') },
                { id: 'bsp', label: t('proceduralMap.styleBsp') },
                { id: 'mixed', label: t('proceduralMap.styleMixed') },
              ]}
            />
            <Tabs
              size="xs"
              variant="segmented"
              fullWidth
              activeId={style}
              onChange={(id) => setStyle(id as DungeonGeneratorStyle)}
              items={[
                { id: 'labyrinth', label: t('proceduralMap.styleLabyrinth') },
                { id: 'cellular', label: t('proceduralMap.styleCellular') },
              ]}
            />
          </div>

          {/* Floor Surface & Palette Selects */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                {t('proceduralMap.floorSurface')}
              </label>
              <Select
                value={texture}
                onChange={(e) => setTexture(e.target.value as DungeonTextureId)}
                options={[
                  { value: 'none', label: t('proceduralMap.texPalette') },
                  { value: 'wood', label: t('proceduralMap.texWood') },
                  { value: 'stone', label: t('proceduralMap.texStone') },
                  { value: 'grass', label: t('proceduralMap.texGrass') },
                  { value: 'water', label: t('proceduralMap.texWater') },
                  { value: 'transparent', label: t('proceduralMap.texTransparent') },
                ]}
              />
            </div>

            {texture === 'none' && (
              <div>
                <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                  {t('proceduralMap.colorPalette')}
                </label>
                <Select
                  value={palette}
                  onChange={(e) => setPalette(e.target.value as DungeonPaletteId)}
                  options={(Object.keys(DUNGEON_PALETTES) as DungeonPaletteId[]).map((pid) => {
                    const p = DUNGEON_PALETTES[pid];
                    return {
                      value: pid,
                      label: language === 'en' ? p.nameEn || p.name : p.name,
                    };
                  })}
                />
              </div>
            )}
          </div>

          {/* Grid Dimensions */}
          <div className="space-y-2.5 pt-2 border-t border-hairline">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
                <Grid className="h-3.5 w-3.5 text-accent" />
                <span>{t('proceduralMap.gridDimensions')}</span>
              </label>
              <div className="w-36">
                <Select
                  value={activePresetKey}
                  onChange={(e) => {
                    const preset = GRID_PRESETS.find((p) => p.label === e.target.value);
                    if (preset) {
                      setGridWidth(preset.w);
                      setGridHeight(preset.h);
                    }
                  }}
                  options={[
                    ...GRID_PRESETS.map((p) => ({ value: p.label, label: p.label })),
                    ...(activePresetKey === 'custom'
                      ? [{ value: 'custom', label: `${gridWidth}x${gridHeight}` }]
                      : []),
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <RangeSlider
                label={t('proceduralMap.widthLabel')}
                valueLabel={`${gridWidth} ${t('proceduralMap.cellsUnit')}`}
                min={15}
                max={60}
                step={5}
                value={gridWidth}
                onChange={(e) => setGridWidth(Number(e.target.value))}
              />
              <RangeSlider
                label={t('proceduralMap.heightLabel')}
                valueLabel={`${gridHeight} ${t('proceduralMap.cellsUnit')}`}
                min={15}
                max={60}
                step={5}
                value={gridHeight}
                onChange={(e) => setGridHeight(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Algorithm Specific Settings */}
          <div className="space-y-3 pt-2 border-t border-hairline">
            {style === 'caves' && (
              <>
                <RangeSlider
                  label={t('proceduralMap.winding')}
                  valueLabel={`${Math.round(caveWinding * 100)}%`}
                  min={0.3}
                  max={0.95}
                  step={0.05}
                  value={caveWinding}
                  onChange={(e) => setCaveWinding(Number(e.target.value))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                      {t('proceduralMap.tunnelWidth')}
                    </label>
                    <Tabs
                      size="xs"
                      fullWidth
                      activeId={String(corridorWidth)}
                      onChange={(id) => setCorridorWidth(Number(id) as 1 | 2)}
                      items={[
                        { id: '1', label: t('proceduralMap.cellOne') },
                        { id: '2', label: t('proceduralMap.cellTwo') },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                      {t('proceduralMap.gatesBarricades')}
                    </label>
                    <Select
                      value={doorFrequency === 'none' ? 'none' : 'some'}
                      onChange={(e) => setDoorFrequency(e.target.value as 'none' | 'some')}
                      options={[
                        { value: 'none', label: t('proceduralMap.doorsNone') },
                        { value: 'some', label: t('proceduralMap.doorYes') },
                      ]}
                    />
                  </div>
                </div>
              </>
            )}

            {style === 'bsp' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                      {t('proceduralMap.rooms')}
                    </label>
                    <Tabs
                      size="xs"
                      fullWidth
                      activeId={roomDensity}
                      onChange={(id) => setRoomDensity(id as 'low' | 'medium' | 'high')}
                      items={[
                        { id: 'low', label: t('proceduralMap.densityLow') },
                        { id: 'medium', label: t('proceduralMap.densityMed') },
                        { id: 'high', label: t('proceduralMap.densityHigh') },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                      {t('proceduralMap.passageWidth')}
                    </label>
                    <Tabs
                      size="xs"
                      fullWidth
                      activeId={String(corridorWidth)}
                      onChange={(id) => setCorridorWidth(Number(id) as 1 | 2)}
                      items={[
                        { id: '1', label: t('proceduralMap.cellOne') },
                        { id: '2', label: t('proceduralMap.cellTwo') },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                    {t('proceduralMap.doorFrequency')}
                  </label>
                  <Select
                    value={doorFrequency}
                    onChange={(e) => setDoorFrequency(e.target.value as 'none' | 'some' | 'all')}
                    options={[
                      { value: 'none', label: t('proceduralMap.doorsNone') },
                      { value: 'some', label: t('proceduralMap.doorsSome') },
                      { value: 'all', label: t('proceduralMap.doorsAll') },
                    ]}
                  />
                </div>

                <Switch
                  size="sm"
                  checked={includeSecretRooms}
                  onChange={setIncludeSecretRooms}
                  label={t('proceduralMap.secretRoomsLabel')}
                />
              </>
            )}

            {style === 'mixed' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                      {t('proceduralMap.passageWidth')}
                    </label>
                    <Tabs
                      size="xs"
                      fullWidth
                      activeId={String(corridorWidth)}
                      onChange={(id) => setCorridorWidth(Number(id) as 1 | 2)}
                      items={[
                        { id: '1', label: t('proceduralMap.cellOne') },
                        { id: '2', label: t('proceduralMap.cellTwo') },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                      {t('proceduralMap.doors')}
                    </label>
                    <Select
                      value={doorFrequency === 'none' ? 'none' : 'some'}
                      onChange={(e) => setDoorFrequency(e.target.value as 'none' | 'some')}
                      options={[
                        { value: 'none', label: t('proceduralMap.doorsNone') },
                        { value: 'some', label: t('proceduralMap.doorStandard') },
                      ]}
                    />
                  </div>
                </div>
                <Switch
                  size="sm"
                  checked={includeSecretRooms}
                  onChange={setIncludeSecretRooms}
                  label={t('proceduralMap.secretPassagesLabel')}
                />
              </>
            )}

            {style === 'labyrinth' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                    {t('proceduralMap.passageWidth')}
                  </label>
                  <Tabs
                    size="xs"
                    fullWidth
                    activeId={String(corridorWidth)}
                    onChange={(id) => setCorridorWidth(Number(id) as 1 | 2)}
                    items={[
                      { id: '1', label: t('proceduralMap.cellOne') },
                      { id: '2', label: t('proceduralMap.cellTwo') },
                    ]}
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted uppercase tracking-wider block mb-1">
                    {t('proceduralMap.portalsGates')}
                  </label>
                  <Select
                    value={doorFrequency === 'none' ? 'none' : 'some'}
                    onChange={(e) => setDoorFrequency(e.target.value as 'none' | 'some')}
                    options={[
                      { value: 'none', label: t('proceduralMap.doorsNone') },
                      { value: 'some', label: t('proceduralMap.doorStandard') },
                    ]}
                  />
                </div>
              </div>
            )}

            {style === 'cellular' && (
              <div className="space-y-3">
                <RangeSlider
                  label={t('proceduralMap.initialFill')}
                  valueLabel={`${Math.round(initialFillRate * 100)}%`}
                  min={0.42}
                  max={0.52}
                  step={0.01}
                  value={initialFillRate}
                  onChange={(e) => setInitialFillRate(Number(e.target.value))}
                />
                <RangeSlider
                  label={t('proceduralMap.smoothingCycles')}
                  valueLabel={String(smoothIterations)}
                  min={2}
                  max={6}
                  step={1}
                  value={smoothIterations}
                  onChange={(e) => setSmoothIterations(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          {/* Scene Name */}
          <div className="pt-2 border-t border-hairline">
            <label className="text-[11px] text-muted block mb-1 uppercase font-semibold tracking-wider">
              {t('proceduralMap.sceneNameLabel')}
            </label>
            <Input
              type="text"
              value={sceneTitle}
              onChange={(e) => setSceneTitle(e.target.value)}
            />
          </div>
        </div>

        {/* Right Column: Interactive Preview */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-accent" />
              <span>{t('proceduralMap.previewTitle')}</span>
            </span>

            {generationResult && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge
                  variant="neutral"
                  value={`${gridWidth}x${gridHeight} ${t('proceduralMap.cellsUnit')}`}
                />
                {style === 'bsp' && (
                  <Badge variant="neutral" value={generationResult.roomCount}>
                    {t('proceduralMap.roomsStat')}:
                  </Badge>
                )}
                <Badge variant="neutral" value={generationResult.doorCount}>
                  {t('proceduralMap.doorsStat')}:
                </Badge>
                <Badge variant="accent" value={generationResult.walls.length}>
                  {t('proceduralMap.wallsStat')}:
                </Badge>
              </div>
            )}
          </div>

          <Card
            variant="subtle"
            className="flex-1 min-h-[320px] lg:min-h-[400px] flex items-center justify-center p-2 overflow-hidden"
          >
            {isGenerating ? (
              <div className="flex flex-col items-center gap-2 text-accent">
                <RefreshCw className="h-6 w-6 animate-spin" />
                <span className="text-xs font-mono">{t('proceduralMap.generating')}</span>
              </div>
            ) : generationResult ? (
              <img
                src={generationResult.backgroundDataUrl}
                alt={t('proceduralMap.previewTitle')}
                className="max-w-full max-h-[390px] object-contain rounded-sm border border-hairline"
              />
            ) : (
              <span className="text-xs text-dim">{t('proceduralMap.previewEmpty')}</span>
            )}
          </Card>

          <Card variant="subtle" className="p-2.5 flex items-center gap-2 text-[11px] text-muted">
            <Sparkles className="h-4 w-4 text-accent flex-shrink-0" />
            <span>{t('proceduralMap.autoBarrierNote')}</span>
          </Card>
        </div>
      </div>
    </Modal>
  );
}
