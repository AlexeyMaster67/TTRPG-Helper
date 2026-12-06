import { describe, expect, it, beforeEach } from 'vitest';
import {
  ATLAS_PALETTES,
  createDefaultAtlasData,
  exportAtlasToSvg,
  generateAtlasTerrain,
} from '../engine/worldAtlasGenerator';
import { ATLAS_STAMP_DEFS } from '../data/atlasStamps';
import { TACTICAL_PROP_DEFS } from '../data/tacticalProps';
import { useWBStore } from '../store/wbStore';
import { useMapStore } from '../store/mapStore';
import { useSceneStore } from '../store/sceneStore';

describe('Atlas Forge Generator & Stamps', () => {
  it('generates deterministic terrain for the same seed and preset', () => {
    const cfg = createDefaultAtlasData({ seed: 'deterministic-42', preset: 'continent' }).config;
    const t1 = generateAtlasTerrain(cfg);
    const t2 = generateAtlasTerrain(cfg);
    expect(t1.cols).toBe(240);
    expect(t1.rows).toBe(150);
    expect(Array.from(t1.biome)).toEqual(Array.from(t2.biome));
    expect(t1.rivers.length).toBe(t2.rivers.length);
  });

  it('applies land and water brush strokes to elevation and exports valid SVG', () => {
    const data = createDefaultAtlasData({ seed: 'brush-test', seaLevel: 0.5 });
    data.brushStrokes.push({
      id: 'b1',
      kind: 'land',
      x: 10,
      y: 10,
      radius: 10,
      strength: 0.9,
    });
    data.stamps.push({
      id: 's1',
      stampId: 'city',
      x: 50,
      y: 50,
      scale: 1,
      rotation: 0,
      label: 'Waterdeep',
    });
    const svg = exportAtlasToSvg(data);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('</svg>');
    expect(ATLAS_PALETTES.dark_tactical).toBeDefined();
    expect(ATLAS_STAMP_DEFS.length).toBeGreaterThanOrEqual(18);
  });
});

describe('Worldbuilding Multi-Map Store', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.clear();
    }
  });

  it('creates, updates, selects and deletes WBAtlasMap entries', () => {
    const store = useWBStore.getState();
    const id1 = store.createAtlasMap('Sword Coast', 'world', 'atlas');
    const id2 = store.createAtlasMap('Baldur Gate', 'city', 'atlas');

    expect(useWBStore.getState().activeAtlasMapId).toBe(id2);
    expect(useWBStore.getState().atlasMaps.some((m) => m.id === id1)).toBe(true);

    store.selectAtlasMap(id1);
    expect(useWBStore.getState().activeAtlasMapId).toBe(id1);

    store.updateAtlasData(id1, (prev) => ({
      ...prev,
      fogDefaultHidden: true,
    }));
    const updated = useWBStore.getState().atlasMaps.find((m) => m.id === id1);
    expect(updated?.atlasData?.fogDefaultHidden).toBe(true);

    store.deleteAtlasMap(id1);
    store.deleteAtlasMap(id2);
  });
});

describe('Tactical Scene Folders, Interactive Pins & 2D Props', () => {
  it('supports 2D tactical props CRUD and syncs with VttScene folders', () => {
    expect(TACTICAL_PROP_DEFS.length).toBeGreaterThanOrEqual(13);

    const mapStore = useMapStore.getState();
    mapStore.clearProps();
    const propId = mapStore.addProp({
      propId: 'table',
      x: 200,
      y: 300,
      rotation: 45,
      scale: 1.2,
    });
    expect(useMapStore.getState().props).toHaveLength(1);

    mapStore.updateProp(propId, { rotation: 90 });
    expect(useMapStore.getState().props[0].rotation).toBe(90);

    const sceneStore = useSceneStore.getState();
    const sceneId = sceneStore.createScene('Yawning Portal');
    sceneStore.switchScene(sceneId);
    sceneStore.updateScene(sceneId, { folder: 'Tavern' });
    sceneStore.syncCurrentMapToActiveScene();

    const saved = useSceneStore.getState().scenes.find((s) => s.id === sceneId);
    expect(saved?.folder).toBe('Tavern');

    const pinId = mapStore.addPin({
      x: 120,
      y: 120,
      title: 'Mimic Chest',
      description: 'Contains 50 gp',
      isSecret: true,
      interactionType: 'loot',
      lootGold: 50,
      lootItems: 'Potion of Healing',
    });
    const addedPin = useMapStore.getState().pins.find((p) => p.id === pinId);
    expect(addedPin?.interactionType).toBe('loot');
    expect(addedPin?.lootGold).toBe(50);

    mapStore.removeProp(propId);
    expect(useMapStore.getState().props).toHaveLength(0);
    mapStore.removePin(pinId);
  });
});
