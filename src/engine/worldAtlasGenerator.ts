import {
  AtlasPaletteColors,
  buildAtlasStampSvgMarkup,
  drawAtlasStampOnCanvas,
  renderCompassRoseOnCanvas,
  renderScaleBarOnCanvas,
} from '../data/atlasStamps';

export type AtlasPreset =
  | 'continent'
  | 'archipelago'
  | 'twin_continents'
  | 'inland_sea'
  | 'region';

export type AtlasPaletteId =
  | 'dark_tactical'
  | 'classic_parchment'
  | 'physical_biomes'
  | 'ink_monochrome';

export type AtlasBiome =
  | 'ocean'
  | 'shallow'
  | 'plains'
  | 'forest'
  | 'hills'
  | 'mountain'
  | 'desert'
  | 'swamp'
  | 'snow';

export interface AtlasSpline {
  id: string;
  kind: 'river' | 'road';
  points: Array<{ x: number; y: number }>; // normalized 0..100
  width?: number;
}

export interface AtlasStampInstance {
  id: string;
  stampId: string;
  x: number; // normalized 0..100
  y: number; // normalized 0..100
  scale: number;
  rotation: number;
  label?: string;
  noteId?: string;
}

export interface AtlasLabel {
  id: string;
  text: string;
  x: number; // normalized 0..100
  y: number; // normalized 0..100
  size: 'region' | 'city' | 'sea';
  rotation?: number;
  italic?: boolean;
}

export interface AtlasFogStroke {
  id: string;
  x: number; // normalized 0..100
  y: number; // normalized 0..100
  radius: number; // normalized 0..100
  mode: 'hide' | 'reveal';
}

export interface AtlasBrushStroke {
  id: string;
  kind: 'land' | 'water' | 'biome';
  biome?: AtlasBiome;
  x: number; // normalized 0..100
  y: number; // normalized 0..100
  radius: number; // normalized 0..100
  strength?: number;
}

export interface AtlasConfig {
  seed: string;
  preset: AtlasPreset;
  palette: AtlasPaletteId;
  seaLevel: number; // 0.25 .. 0.75
  coastRoughness: number; // 0.2 .. 1.0
  width: number; // e.g. 1920
  height: number; // e.g. 1200
  showGrid?: boolean;
  showCompass?: boolean;
  showScaleBar?: boolean;
  scaleLabel?: string;
  riverCount?: number;
}

export interface AtlasData {
  config: AtlasConfig;
  brushStrokes: AtlasBrushStroke[];
  splines: AtlasSpline[];
  stamps: AtlasStampInstance[];
  labels: AtlasLabel[];
  fogStrokes: AtlasFogStroke[];
  fogDefaultHidden?: boolean;
}

export const ATLAS_PALETTES: Record<AtlasPaletteId, AtlasPaletteColors> = {
  dark_tactical: {
    id: 'dark_tactical',
    ocean: '#0b1017',
    shallow: '#142030',
    shelfStroke: '#23364f',
    coastStroke: '#64748b',
    plains: '#1f2937',
    forest: '#172c26',
    hills: '#2a3341',
    mountain: '#384152',
    desert: '#3a3225',
    swamp: '#1e2c2b',
    snow: '#4b5563',
    river: '#38bdf8',
    road: '#d4af37',
    stampStroke: '#cbd5e1',
    stampFill: '#18202c',
    stampAccent: '#d4af37',
    text: '#e2e8f0',
    textHalo: '#090d14',
    grid: 'rgba(148, 163, 184, 0.12)',
    fogFill: '#070a10',
  },
  classic_parchment: {
    id: 'classic_parchment',
    ocean: '#c7b899',
    shallow: '#d6c8aa',
    shelfStroke: '#ab9875',
    coastStroke: '#4a3723',
    plains: '#e8dcc0',
    forest: '#ced4b2',
    hills: '#d9caa5',
    mountain: '#b8a586',
    desert: '#ebd6a7',
    swamp: '#c3c8a4',
    snow: '#f4efe2',
    river: '#5b8291',
    road: '#7c4d2b',
    stampStroke: '#382616',
    stampFill: '#e8dcc0',
    stampAccent: '#9b2c2c',
    text: '#2d1e12',
    textHalo: '#f3ead3',
    grid: 'rgba(56, 38, 22, 0.12)',
    fogFill: '#1e1914',
  },
  physical_biomes: {
    id: 'physical_biomes',
    ocean: '#1a4263',
    shallow: '#35749c',
    shelfStroke: '#5ba0c7',
    coastStroke: '#d6c8a8',
    plains: '#7c9c64',
    forest: '#446b47',
    hills: '#9c9e64',
    mountain: '#7d7771',
    desert: '#d4be8a',
    swamp: '#4c6659',
    snow: '#eef2f6',
    river: '#4fa3d1',
    road: '#9a6842',
    stampStroke: '#1e242c',
    stampFill: '#f5efe2',
    stampAccent: '#b45309',
    text: '#f8fafc',
    textHalo: '#141c24',
    grid: 'rgba(255, 255, 255, 0.10)',
    fogFill: '#0b111a',
  },
  ink_monochrome: {
    id: 'ink_monochrome',
    ocean: '#e5e7eb',
    shallow: '#f1f5f9',
    shelfStroke: '#94a3b8',
    coastStroke: '#111827',
    plains: '#ffffff',
    forest: '#f3f4f6',
    hills: '#e5e7eb',
    mountain: '#d1d5db',
    desert: '#fafafa',
    swamp: '#e2e8f0',
    snow: '#ffffff',
    river: '#4b5563',
    road: '#1f2937',
    stampStroke: '#111827',
    stampFill: '#ffffff',
    stampAccent: '#111827',
    text: '#111827',
    textHalo: '#ffffff',
    grid: 'rgba(17, 24, 39, 0.1)',
    fogFill: '#111827',
  },
};

const BIOME_LIST: AtlasBiome[] = [
  'ocean',
  'shallow',
  'plains',
  'forest',
  'hills',
  'mountain',
  'desert',
  'swamp',
  'snow',
];

export function createDefaultAtlasData(overrides?: Partial<AtlasConfig>): AtlasData {
  return {
    config: {
      seed: 'aethelgard-01',
      preset: 'continent',
      palette: 'physical_biomes',
      seaLevel: 0.46,
      coastRoughness: 0.65,
      width: 1920,
      height: 1200,
      showGrid: false,
      showCompass: true,
      showScaleBar: true,
      scaleLabel: '200 mi / 320 km',
      riverCount: 6,
      ...overrides,
    },
    brushStrokes: [],
    splines: [],
    stamps: [],
    labels: [],
    fogStrokes: [],
    fogDefaultHidden: false,
  };
}

function hashString(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNoise2D(seedInt: number) {
  const rng = mulberry32(seedInt);
  const perm = new Uint8Array(512);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = p[i];
    p[i] = p[j];
    p[j] = tmp;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a: number, b: number, t: number) => a + t * (b - a);
  const grad = (hash: number, x: number, y: number) => {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2.0 * v : 2.0 * v);
  };

  return (x: number, y: number): number => {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];

    const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
    const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
    return Math.max(-1, Math.min(1, lerp(x1, x2, v) * 0.45));
  };
}

function fbm(
  noise: (x: number, y: number) => number,
  x: number,
  y: number,
  octaves: number,
  roughness: number
): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  const gain = 0.35 + roughness * 0.3;
  for (let i = 0; i < octaves; i++) {
    value += amp * (noise(x * freq, y * freq) * 0.5 + 0.5);
    norm += amp;
    amp *= gain;
    freq *= 2.04;
  }
  return value / (norm || 1);
}

export interface GeneratedAtlasTerrain {
  cols: number;
  rows: number;
  elevation: Float32Array;
  moisture: Float32Array;
  biome: Uint8Array;
  rivers: Array<Array<{ x: number; y: number }>>; // normalized 0..100
}

function shapeFalloff(preset: AtlasPreset, nx: number, ny: number): number {
  // nx, ny in -1..1
  const dist = Math.sqrt(nx * nx + ny * ny);
  switch (preset) {
    case 'continent':
      return Math.max(0, 1 - Math.pow(dist * 0.92, 2.2));
    case 'archipelago':
      return Math.max(0.15, 0.78 - Math.pow(dist * 0.72, 2.0));
    case 'twin_continents': {
      const dLeft = Math.hypot((nx + 0.48) * 1.35, ny * 1.05);
      const dRight = Math.hypot((nx - 0.48) * 1.35, ny * 1.05);
      return Math.max(0, 1.02 - Math.pow(Math.min(dLeft, dRight), 2.1));
    }
    case 'inland_sea': {
      const ring = Math.abs(dist - 0.58);
      return Math.max(0, 1.0 - Math.pow(ring * 1.9, 1.8)) * (1 - Math.max(0, dist - 0.95));
    }
    case 'region':
      return 0.85 - Math.max(0, dist - 0.85) * 0.6;
  }
}

export function generateAtlasTerrain(
  config: AtlasConfig,
  brushStrokes: AtlasBrushStroke[] = []
): GeneratedAtlasTerrain {
  const cols = 240;
  const rows = 150;
  const baseSeed = hashString(config.seed || 'atlas');
  const elevNoise = createNoise2D(baseSeed);
  const moistNoise = createNoise2D(baseSeed ^ 0x9e3779b9);

  const elevation = new Float32Array(cols * rows);
  const moisture = new Float32Array(cols * rows);
  const biome = new Uint8Array(cols * rows);

  const baseFreq = config.preset === 'archipelago' ? 4.2 : config.preset === 'region' ? 2.4 : 3.0;

  for (let r = 0; r < rows; r++) {
    const ny = (r / (rows - 1)) * 2 - 1;
    for (let c = 0; c < cols; c++) {
      const nx = (c / (cols - 1)) * 2 - 1;
      const idx = r * cols + c;
      const n = fbm(elevNoise, (c / cols) * baseFreq, (r / rows) * baseFreq, 5, config.coastRoughness);
      const mask = shapeFalloff(config.preset, nx, ny);
      let e = n * 0.68 + mask * 0.46 - 0.14;
      if (config.preset === 'archipelago') {
        e = n * 0.85 + mask * 0.28 - 0.18;
      }
      elevation[idx] = Math.max(0, Math.min(1, e));

      const m = fbm(moistNoise, (c / cols) * 3.5 + 11.3, (r / rows) * 3.5 + 7.7, 4, 0.55);
      moisture[idx] = m;
    }
  }

  // Apply land/water brush strokes first
  for (const stroke of brushStrokes) {
    if (stroke.kind !== 'land' && stroke.kind !== 'water') continue;
    const cx = (stroke.x / 100) * (cols - 1);
    const cy = (stroke.y / 100) * (rows - 1);
    const rad = Math.max(1, (stroke.radius / 100) * cols);
    const rMin = Math.max(0, Math.floor(cy - rad));
    const rMax = Math.min(rows - 1, Math.ceil(cy + rad));
    const cMin = Math.max(0, Math.floor(cx - rad));
    const cMax = Math.min(cols - 1, Math.ceil(cx + rad));
    const delta = stroke.kind === 'land' ? (stroke.strength ?? 0.25) : -(stroke.strength ?? 0.25);

    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const d = Math.hypot(c - cx, r - cy);
        if (d <= rad) {
          const falloff = 1 - d / rad;
          const idx = r * cols + c;
          elevation[idx] = Math.max(0, Math.min(1, elevation[idx] + delta * falloff));
        }
      }
    }
  }

  // Classify biomes
  const sea = config.seaLevel;
  for (let r = 0; r < rows; r++) {
    const lat = Math.abs((r / (rows - 1)) * 2 - 1);
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const e = elevation[idx];
      const m = moisture[idx];
      let b: AtlasBiome = 'plains';
      if (e < sea - 0.055) b = 'ocean';
      else if (e < sea) b = 'shallow';
      else if (e > sea + 0.30) b = lat > 0.65 || e > sea + 0.39 ? 'snow' : 'mountain';
      else if (e > sea + 0.20) b = 'hills';
      else if (lat > 0.82) b = 'snow';
      else if (m < 0.34 && lat < 0.55) b = 'desert';
      else if (m > 0.66 && e < sea + 0.06) b = 'swamp';
      else if (m > 0.50) b = 'forest';
      else b = 'plains';

      biome[idx] = BIOME_LIST.indexOf(b);
    }
  }

  // Apply biome brush strokes on land
  for (const stroke of brushStrokes) {
    if (stroke.kind !== 'biome' || !stroke.biome) continue;
    const bIdx = BIOME_LIST.indexOf(stroke.biome);
    if (bIdx < 0) continue;
    const cx = (stroke.x / 100) * (cols - 1);
    const cy = (stroke.y / 100) * (rows - 1);
    const rad = Math.max(1, (stroke.radius / 100) * cols);
    const rMin = Math.max(0, Math.floor(cy - rad));
    const rMax = Math.min(rows - 1, Math.ceil(cy + rad));
    const cMin = Math.max(0, Math.floor(cx - rad));
    const cMax = Math.min(cols - 1, Math.ceil(cx + rad));

    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        if (Math.hypot(c - cx, r - cy) <= rad) {
          const idx = r * cols + c;
          if (elevation[idx] >= sea) {
            biome[idx] = bIdx;
          }
        }
      }
    }
  }

  // Generate procedural rivers from high elevation down to sea
  const rivers: Array<Array<{ x: number; y: number }>> = [];
  const targetRivers = config.riverCount ?? 6;
  const candidates: Array<{ c: number; r: number; e: number }> = [];
  for (let r = 8; r < rows - 8; r += 4) {
    for (let c = 8; c < cols - 8; c += 4) {
      const e = elevation[r * cols + c];
      if (e > sea + 0.22) candidates.push({ c, r, e });
    }
  }
  candidates.sort((a, b) => b.e - a.e);

  for (const start of candidates) {
    if (rivers.length >= targetRivers) break;
    const tooClose = rivers.some((riv) => {
      const p0 = riv[0];
      return Math.hypot((p0.x / 100) * cols - start.c, (p0.y / 100) * rows - start.r) < 16;
    });
    if (tooClose) continue;

    const path: Array<{ x: number; y: number }> = [];
    let curC = start.c;
    let curR = start.r;
    const visited = new Set<number>();

    for (let step = 0; step < 90; step++) {
      const idx = curR * cols + curC;
      if (visited.has(idx)) break;
      visited.add(idx);
      path.push({ x: (curC / (cols - 1)) * 100, y: (curR / (rows - 1)) * 100 });
      if (elevation[idx] < sea) break;

      let bestC = curC;
      let bestR = curR;
      let bestE = elevation[idx];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nc = curC + dc;
          const nr = curR + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const ne = elevation[nr * cols + nc];
          if (ne < bestE) {
            bestE = ne;
            bestC = nc;
            bestR = nr;
          }
        }
      }
      if (bestC === curC && bestR === curR) break;
      curC = bestC;
      curR = bestR;
    }

    if (path.length >= 6) {
      rivers.push(path);
    }
  }

  return { cols, rows, elevation, moisture, biome, rivers };
}

function getBiomeColor(biomeIndex: number, palette: AtlasPaletteColors): string {
  const b = BIOME_LIST[biomeIndex] || 'plains';
  return palette[b];
}

function drawSmoothSpline(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>,
  widthPx: number,
  taper: boolean
) {
  if (points.length < 2) return;
  if (!taper) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const mx = (points[i].x + points[i + 1].x) / 2;
      const my = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, mx, my);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.lineWidth = widthPx;
    ctx.stroke();
    return;
  }

  // Tapered river from source to mouth
  for (let i = 0; i < points.length - 1; i++) {
    const t = (i + 1) / Math.max(1, points.length - 1);
    ctx.beginPath();
    ctx.moveTo(points[i].x, points[i].y);
    ctx.lineTo(points[i + 1].x, points[i + 1].y);
    ctx.lineWidth = Math.max(1.2, widthPx * (0.35 + t * 0.95));
    ctx.stroke();
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (Number.isNaN(num)) return [128, 128, 128];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
}

function renderTerrainToOffscreen(
  terrain: GeneratedAtlasTerrain,
  sea: number,
  palette: AtlasPaletteColors
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const { cols, rows, biome, elevation } = terrain;
  const offscreen = document.createElement('canvas');
  offscreen.width = cols;
  offscreen.height = rows;
  const octx = offscreen.getContext('2d');
  if (!octx) return null;

  const img = octx.createImageData(cols, rows);
  const data = img.data;

  const oceanRgb = hexToRgb(palette.ocean);
  const shallowRgb = hexToRgb(palette.shallow);
  const shelfRgb = hexToRgb(palette.shelfStroke);
  const coastRgb = hexToRgb(palette.coastStroke);
  const biomeRgb = BIOME_LIST.map((b) => hexToRgb(palette[b]));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const e = elevation[idx];
      let rgb: [number, number, number];

      if (e < sea) {
        // Smooth depth gradient from deep ocean to shallow coastal shelf
        const depthNorm = Math.max(0, Math.min(1, (sea - e) / Math.max(0.08, sea)));
        rgb = mixRgb(shallowRgb, oceanRgb, Math.pow(depthNorm, 0.72));
        if (e >= sea - 0.025) {
          const shoreMix = 1 - (sea - e) / 0.025;
          rgb = mixRgb(rgb, shelfRgb, shoreMix * 0.45);
        }
      } else {
        const base = biomeRgb[biome[idx]] ?? biomeRgb[2];
        // Northwest directional hillshading for natural terrain relief
        const leftE = c > 0 ? elevation[idx - 1] : e;
        const upE = r > 0 ? elevation[idx - cols] : e;
        const slope = (e - leftE) * 18 + (e - upE) * 18;
        const shade = Math.max(-26, Math.min(26, slope * 28));

        // Soft coastline highlight / contour on edge cells
        const touchesWater =
          (c > 0 && elevation[idx - 1] < sea) ||
          (c < cols - 1 && elevation[idx + 1] < sea) ||
          (r > 0 && elevation[idx - cols] < sea) ||
          (r < rows - 1 && elevation[idx + cols] < sea);

        rgb = [base[0] + shade, base[1] + shade, base[2] + shade];
        if (touchesWater) {
          rgb = mixRgb(rgb, coastRgb, 0.55);
        }
      }

      // Subtle paper/grain micro-texture
      const grain = (((c * 374761393 + r * 668265263) ^ (c * r)) & 7) - 3.5;
      const p = idx * 4;
      data[p] = clampByte(rgb[0] + grain);
      data[p + 1] = clampByte(rgb[1] + grain);
      data[p + 2] = clampByte(rgb[2] + grain);
      data[p + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);
  return offscreen;
}

export function renderAtlasToCanvas(
  canvas: HTMLCanvasElement,
  data: AtlasData,
  options?: {
    isPlayerView?: boolean;
    targetWidth?: number;
    targetHeight?: number;
    terrainCache?: GeneratedAtlasTerrain;
  }
): GeneratedAtlasTerrain {
  const w = Math.max(1, options?.targetWidth ?? data.config.width);
  const h = Math.max(1, options?.targetHeight ?? data.config.height);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d');
  const terrain =
    options?.terrainCache ?? generateAtlasTerrain(data.config, data.brushStrokes);
  if (!ctx) return terrain;

  const palette = ATLAS_PALETTES[data.config.palette] ?? ATLAS_PALETTES.physical_biomes;
  const { cols, rows, biome } = terrain;
  const sea = data.config.seaLevel;

  // 1. Smoothly interpolated terrain + hillshading + coastal depth via offscreen ImageData
  const offscreen = renderTerrainToOffscreen(terrain, sea, palette);
  if (offscreen) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(offscreen, 0, 0, w, h);
    ctx.restore();
  } else {
    // Headless fallback
    ctx.fillStyle = palette.ocean;
    ctx.fillRect(0, 0, w, h);
    const cellW = w / cols;
    const cellH = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (biome[idx] === 0) continue;
        ctx.fillStyle = getBiomeColor(biome[idx], palette);
        ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
  }

  // 2. Subtle atmospheric map vignette for natural framing
  ctx.save();
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 4. Optional map grid
  if (data.config.showGrid) {
    ctx.save();
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    const step = Math.max(48, Math.round(w / 24));
    for (let gx = step; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = step; gy < h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Procedural rivers + user splines
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = palette.river;
  for (const riv of terrain.rivers) {
    const pts = riv.map((p) => ({ x: (p.x / 100) * w, y: (p.y / 100) * h }));
    drawSmoothSpline(ctx, pts, Math.max(2.2, w * 0.0022), true);
  }

  for (const spline of data.splines) {
    const pts = spline.points.map((p) => ({ x: (p.x / 100) * w, y: (p.y / 100) * h }));
    if (spline.kind === 'river') {
      ctx.setLineDash([]);
      ctx.strokeStyle = palette.river;
      drawSmoothSpline(ctx, pts, spline.width ?? Math.max(2.6, w * 0.0026), true);
    } else {
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = palette.road;
      drawSmoothSpline(ctx, pts, spline.width ?? Math.max(1.8, w * 0.0018), false);
    }
  }
  ctx.setLineDash([]);
  ctx.restore();

  // 6. Stamps
  const baseStampScale = Math.max(0.6, w / 1280);
  for (const st of data.stamps) {
    const sx = (st.x / 100) * w;
    const sy = (st.y / 100) * h;
    drawAtlasStampOnCanvas(ctx, st.stampId, sx, sy, st.scale * baseStampScale, st.rotation, palette);
    if (st.label) {
      ctx.save();
      ctx.font = `600 ${Math.max(11, Math.round(12 * baseStampScale))}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.lineWidth = 3;
      ctx.strokeStyle = palette.textHalo;
      ctx.strokeText(st.label, sx, sy + 14 * st.scale * baseStampScale);
      ctx.fillStyle = palette.text;
      ctx.fillText(st.label, sx, sy + 14 * st.scale * baseStampScale);
      ctx.restore();
    }
  }

  // 7. Labels
  for (const lbl of data.labels) {
    const lx = (lbl.x / 100) * w;
    const ly = (lbl.y / 100) * h;
    const fontSize =
      lbl.size === 'region'
        ? Math.round(22 * baseStampScale)
        : lbl.size === 'sea'
        ? Math.round(17 * baseStampScale)
        : Math.round(13 * baseStampScale);
    ctx.save();
    ctx.translate(lx, ly);
    if (lbl.rotation) ctx.rotate((lbl.rotation * Math.PI) / 180);
    ctx.font = `${lbl.italic || lbl.size === 'sea' ? 'italic ' : ''}700 ${fontSize}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = palette.textHalo;
    ctx.strokeText(lbl.text, 0, 0);
    ctx.fillStyle = palette.text;
    ctx.fillText(lbl.text, 0, 0);
    ctx.restore();
  }

  // 8. World Fog of War
  if (data.fogDefaultHidden || data.fogStrokes.length > 0) {
    const fogCanvas = document.createElement('canvas');
    fogCanvas.width = w;
    fogCanvas.height = h;
    const fctx = fogCanvas.getContext('2d');
    if (fctx) {
      if (data.fogDefaultHidden) {
        fctx.fillStyle = palette.fogFill;
        fctx.fillRect(0, 0, w, h);
      }
      for (const stroke of data.fogStrokes) {
        const fx = (stroke.x / 100) * w;
        const fy = (stroke.y / 100) * h;
        const fr = (stroke.radius / 100) * w;
        fctx.save();
        fctx.globalCompositeOperation =
          stroke.mode === 'reveal' ? 'destination-out' : 'source-over';
        const grad = fctx.createRadialGradient(fx, fy, fr * 0.55, fx, fy, fr);
        grad.addColorStop(0, stroke.mode === 'reveal' ? 'rgba(0,0,0,1)' : palette.fogFill);
        grad.addColorStop(1, stroke.mode === 'reveal' ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,0)');
        fctx.fillStyle = grad;
        fctx.beginPath();
        fctx.arc(fx, fy, fr, 0, Math.PI * 2);
        fctx.fill();
        fctx.restore();
      }
      ctx.save();
      ctx.globalAlpha = options?.isPlayerView ? 0.98 : 0.48;
      ctx.drawImage(fogCanvas, 0, 0);
      ctx.restore();
    }
  }

  // 9. Compass rose & scale bar
  if (data.config.showCompass !== false) {
    renderCompassRoseOnCanvas(ctx, w - 58 * baseStampScale, 68 * baseStampScale, 28 * baseStampScale, palette);
  }
  if (data.config.showScaleBar !== false) {
    renderScaleBarOnCanvas(
      ctx,
      28 * baseStampScale,
      h - 32 * baseStampScale,
      140 * baseStampScale,
      data.config.scaleLabel || '200 mi / 320 km',
      palette
    );
  }

  return terrain;
}

export function exportAtlasToSvg(data: AtlasData): string {
  const w = data.config.width;
  const h = data.config.height;
  const terrain = generateAtlasTerrain(data.config, data.brushStrokes);
  const palette = ATLAS_PALETTES[data.config.palette] ?? ATLAS_PALETTES.dark_tactical;
  const { cols, rows, biome } = terrain;
  const cellW = w / cols;
  const cellH = h / rows;

  const rects: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const b = biome[r * cols + c];
      if (b === 0) continue;
      rects.push(
        `<rect x="${(c * cellW).toFixed(1)}" y="${(r * cellH).toFixed(1)}" width="${(cellW + 0.5).toFixed(1)}" height="${(cellH + 0.5).toFixed(1)}" fill="${getBiomeColor(b, palette)}" />`
      );
    }
  }

  const riverPaths = [
    ...terrain.rivers.map((pts) => ({ pts, kind: 'river' as const })),
    ...data.splines.map((s) => ({ pts: s.points, kind: s.kind })),
  ].map(({ pts, kind }) => {
    if (pts.length < 2) return '';
    const d = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${((p.x / 100) * w).toFixed(1)} ${((p.y / 100) * h).toFixed(1)}`)
      .join(' ');
    const stroke = kind === 'river' ? palette.river : palette.road;
    const dash = kind === 'road' ? ' stroke-dasharray="7 6"' : '';
    return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${kind === 'river' ? 3 : 2}" stroke-linecap="round" stroke-linejoin="round"${dash} />`;
  });

  const baseStampScale = Math.max(0.6, w / 1280);
  const stampNodes = data.stamps
    .map((st) =>
      buildAtlasStampSvgMarkup(
        st.stampId,
        (st.x / 100) * w,
        (st.y / 100) * h,
        st.scale * baseStampScale,
        st.rotation,
        palette
      )
    )
    .join('');

  const labelNodes = data.labels
    .map((lbl) => {
      const lx = (lbl.x / 100) * w;
      const ly = (lbl.y / 100) * h;
      const size = lbl.size === 'region' ? 22 : lbl.size === 'sea' ? 17 : 13;
      const escaped = lbl.text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" font-family="Georgia, serif" font-size="${size}" font-weight="700" fill="${palette.text}" stroke="${palette.textHalo}" stroke-width="3" paint-order="stroke">${escaped}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <rect width="${w}" height="${h}" fill="${palette.ocean}" />
  <g>${rects.join('')}</g>
  <g>${riverPaths.join('')}</g>
  <g>${stampNodes}</g>
  <g>${labelNodes}</g>
</svg>`;
}
