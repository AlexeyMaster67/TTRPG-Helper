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
    ocean: '#8f7d5e',
    shallow: '#bfb08c',
    shelfStroke: '#6d5c40',
    coastStroke: '#362415',
    plains: '#dbcba4',
    forest: '#b8be8f',
    hills: '#cbb589',
    mountain: '#9f8a6b',
    desert: '#e4cf9c',
    swamp: '#aeb58c',
    snow: '#eee7d6',
    river: '#4f717f',
    road: '#6b3f22',
    stampStroke: '#2e1e10',
    stampFill: '#dfd0ac',
    stampAccent: '#8c2d23',
    text: '#24160b',
    textHalo: '#e8dcc0',
    grid: 'rgba(54, 36, 21, 0.22)',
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
      palette: 'classic_parchment',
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
  const rivers = buildAutoRivers(
    elevation,
    cols,
    rows,
    sea,
    config.seed || 'atlas',
    config.riverCount ?? 6
  );

  return { cols, rows, elevation, moisture, biome, rivers };
}

/**
 * Deterministic downhill river tracer seeded from the atlas seed.
 * Picks well-spaced high-elevation sources, follows steepest descent until
 * reaching water (<= seaLevel) or a local minimum, and returns smoothed
 * normalized (0..100) polylines.
 */
export function buildAutoRivers(
  elevation: Float32Array,
  cols: number,
  rows: number,
  seaLevel: number,
  seed: string,
  targetCount = 6
): Array<Array<{ x: number; y: number }>> {
  if (targetCount <= 0 || cols < 4 || rows < 4) return [];

  const rng = mulberry32(hashString(`${seed}-rivers`));
  const rivers: Array<Array<{ x: number; y: number }>> = [];
  const minSpacing = Math.max(14, Math.min(cols, rows) * 0.12);
  const minSpacingSq = minSpacing * minSpacing;

  const collectCandidates = (minElev: number) => {
    const list: Array<{ c: number; r: number; score: number }> = [];
    for (let r = 8; r < rows - 8; r += 3) {
      for (let c = 8; c < cols - 8; c += 3) {
        const e = elevation[r * cols + c];
        if (e >= minElev) {
          // Slight seeded score jitter keeps sources natural yet deterministic
          list.push({ c, r, score: e + (rng() - 0.5) * 0.035 });
        }
      }
    }
    list.sort((a, b) => b.score - a.score);
    return list;
  };

  // Prefer mountain/hill peaks; gracefully relax threshold for flatter presets
  let candidates = collectCandidates(seaLevel + 0.21);
  if (candidates.length < targetCount * 2) {
    candidates = collectCandidates(seaLevel + 0.14);
  }

  for (const start of candidates) {
    if (rivers.length >= targetCount) break;
    const tooClose = rivers.some((riv) => {
      const p0 = riv[0];
      const dx = (p0.x / 100) * (cols - 1) - start.c;
      const dy = (p0.y / 100) * (rows - 1) - start.r;
      return dx * dx + dy * dy < minSpacingSq;
    });
    if (tooClose) continue;

    const raw: Array<{ x: number; y: number }> = [];
    let curC = start.c;
    let curR = start.r;
    const visited = new Uint8Array(cols * rows);
    const maxSteps = Math.min(180, cols + rows);

    for (let step = 0; step < maxSteps; step++) {
      const idx = curR * cols + curC;
      if (visited[idx]) break;
      visited[idx] = 1;

      const curE = elevation[idx];
      raw.push({
        x: (curC / (cols - 1)) * 100,
        y: (curR / (rows - 1)) * 100,
      });

      if (curE <= seaLevel) break;

      let bestC = curC;
      let bestR = curR;
      let bestScore = curE;

      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nc = curC + dc;
          const nr = curR + dr;
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
          const nIdx = nr * cols + nc;
          if (visited[nIdx]) continue;
          const ne = elevation[nIdx];
          if (ne < curE) {
            // Tiny seeded tie-breaker adds gentle organic meandering
            const scored = ne - rng() * 0.004;
            if (scored < bestScore) {
              bestScore = scored;
              bestC = nc;
              bestR = nr;
            }
          }
        }
      }

      if (bestC === curC && bestR === curR) break; // local minimum
      curC = bestC;
      curR = bestR;
    }

    if (raw.length < 7) continue;

    // Decimate slightly so quadratic smoothing flows organically without micro-kinks
    const smoothed: Array<{ x: number; y: number }> = [raw[0]];
    for (let i = 2; i < raw.length - 1; i += 2) {
      smoothed.push(raw[i]);
    }
    smoothed.push(raw[raw.length - 1]);
    rivers.push(smoothed);
  }

  return rivers;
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

  // Smooth tapered river using quadratic curve midpoints from headwaters to mouth
  const n = points.length;
  let prevX = points[0].x;
  let prevY = points[0].y;
  for (let i = 1; i < n; i++) {
    const isLast = i === n - 1;
    const endX = isLast ? points[i].x : (points[i].x + points[i + 1].x) / 2;
    const endY = isLast ? points[i].y : (points[i].y + points[i + 1].y) / 2;
    const t = i / Math.max(1, n - 1);
    const eased = Math.pow(t, 0.85);
    ctx.beginPath();
    ctx.moveTo(prevX, prevY);
    if (isLast) {
      ctx.lineTo(endX, endY);
    } else {
      ctx.quadraticCurveTo(points[i].x, points[i].y, endX, endY);
    }
    ctx.lineWidth = Math.max(0.85, widthPx * (0.28 + eased * 1.05));
    ctx.stroke();
    prevX = endX;
    prevY = endY;
  }
}

/**
 * Renders procedural rivers with subtle palette-matched bank ink + smooth tapered water core.
 */
function drawAutoRivers(
  ctx: CanvasRenderingContext2D,
  rivers: Array<Array<{ x: number; y: number }>>,
  w: number,
  h: number,
  palette: AtlasPaletteColors
): void {
  if (rivers.length === 0) return;
  const scale = Math.max(0.65, w / 1280);
  const baseWidth = Math.max(2.1, w * 0.0024);

  const riverRgb = hexToRgb(palette.river);
  const coastRgb = hexToRgb(palette.coastStroke);
  const oceanRgb = hexToRgb(palette.ocean);
  const bankTarget = palette.id === 'physical_biomes' ? oceanRgb : coastRgb;
  const bankRgb = mixRgb(riverRgb, bankTarget, palette.id === 'ink_monochrome' ? 0.55 : 0.42);
  const coreRgb = mixRgb(riverRgb, oceanRgb, palette.id === 'dark_tactical' ? 0.25 : 0.14);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const riv of rivers) {
    if (riv.length < 2) continue;
    const pts = riv.map((p) => ({ x: (p.x / 100) * w, y: (p.y / 100) * h }));

    // Subtle darker bank outline for Wonderdraft readability over terrain
    ctx.strokeStyle = `rgba(${Math.round(bankRgb[0])}, ${Math.round(bankRgb[1])}, ${Math.round(bankRgb[2])}, 0.58)`;
    drawSmoothSpline(ctx, pts, baseWidth + 1.35 * scale, true);

    // Muted inner river channel
    ctx.strokeStyle = `rgba(${Math.round(coreRgb[0])}, ${Math.round(coreRgb[1])}, ${Math.round(coreRgb[2])}, 0.88)`;
    drawSmoothSpline(ctx, pts, baseWidth, true);
  }

  ctx.restore();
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

function sampleElevationBilinear(
  elevation: Float32Array,
  cols: number,
  rows: number,
  fx: number,
  fy: number
): number {
  const x0 = Math.max(0, Math.min(cols - 1, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(rows - 1, Math.floor(fy)));
  const x1 = Math.min(cols - 1, x0 + 1);
  const y1 = Math.min(rows - 1, y0 + 1);
  const tx = Math.max(0, Math.min(1, fx - x0));
  const ty = Math.max(0, Math.min(1, fy - y0));

  const e00 = elevation[y0 * cols + x0];
  const e10 = elevation[y0 * cols + x1];
  const e01 = elevation[y1 * cols + x0];
  const e11 = elevation[y1 * cols + x1];

  const top = e00 + (e10 - e00) * tx;
  const bot = e01 + (e11 - e01) * tx;
  return top + (bot - top) * ty;
}

function sampleBiomeBlendedRgb(
  biome: Uint8Array,
  biomeRgb: [number, number, number][],
  cols: number,
  rows: number,
  fx: number,
  fy: number
): [number, number, number] {
  const x0 = Math.max(0, Math.min(cols - 1, Math.floor(fx)));
  const y0 = Math.max(0, Math.min(rows - 1, Math.floor(fy)));
  const x1 = Math.min(cols - 1, x0 + 1);
  const y1 = Math.min(rows - 1, y0 + 1);
  const tx = Math.max(0, Math.min(1, fx - x0));
  const ty = Math.max(0, Math.min(1, fy - y0));

  const fallback = biomeRgb[2] ?? [160, 150, 120];
  const getLandRgb = (idx: number): [number, number, number] => {
    const b = biome[idx];
    return b >= 2 ? (biomeRgb[b] ?? fallback) : fallback;
  };

  // Weighted 3x3 smoothing for organic Wonderdraft-like ground color transitions
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let sw = 0;
  const cx = Math.round(fx);
  const cy = Math.round(fy);
  for (let dy = -2; dy <= 2; dy++) {
    const ny = Math.max(0, Math.min(rows - 1, cy + dy));
    for (let dx = -2; dx <= 2; dx++) {
      const nx = Math.max(0, Math.min(cols - 1, cx + dx));
      const idx = ny * cols + nx;
      if (biome[idx] < 2) continue;
      const dist2 = dx * dx + dy * dy;
      const wt = Math.exp(-dist2 / 3.2);
      const rgb = getLandRgb(idx);
      sr += rgb[0] * wt;
      sg += rgb[1] * wt;
      sb += rgb[2] * wt;
      sw += wt;
    }
  }
  if (sw > 0.001) {
    return [sr / sw, sg / sw, sb / sw];
  }
  const c00 = getLandRgb(y0 * cols + x0);
  const c10 = getLandRgb(y0 * cols + x1);
  const c01 = getLandRgb(y1 * cols + x0);
  const c11 = getLandRgb(y1 * cols + x1);
  return mixRgb(mixRgb(c00, c10, tx), mixRgb(c01, c11, tx), ty);
}

/**
 * Deterministic worn-paper / parchment fBM value in [-1, 1] for Wonderdraft-style texture.
 */
function parchmentNoise(x: number, y: number): number {
  const s1 = Math.sin(x * 0.017 + y * 0.013) * Math.cos(x * 0.011 - y * 0.019);
  const s2 = Math.sin(x * 0.043 - y * 0.037 + 1.7) * Math.cos(x * 0.031 + y * 0.041);
  const s3 = Math.sin(x * 0.113 + y * 0.097 + 3.1) * 0.5;
  return s1 * 0.5 + s2 * 0.32 + s3 * 0.18;
}

function renderTerrainToOffscreen(
  terrain: GeneratedAtlasTerrain,
  sea: number,
  palette: AtlasPaletteColors
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const { cols, rows, biome, elevation } = terrain;
  // Render at 2x terrain grid resolution with bilinear sampling for crisp, non-blocky coastlines
  const rw = cols * 2;
  const rh = rows * 2;
  const offscreen = document.createElement('canvas');
  offscreen.width = rw;
  offscreen.height = rh;
  const octx = offscreen.getContext('2d');
  if (!octx) return null;

  const img = octx.createImageData(rw, rh);
  const data = img.data;

  const oceanRgb = hexToRgb(palette.ocean);
  const shallowRgb = hexToRgb(palette.shallow);
  const shelfRgb = hexToRgb(palette.shelfStroke);
  const biomeRgb = BIOME_LIST.map((b) => hexToRgb(palette[b]));
  const isParchment = palette.id === 'classic_parchment' || palette.id === 'ink_monochrome';

  for (let py = 0; py < rh; py++) {
    const fy = (py / (rh - 1)) * (rows - 1);
    for (let px = 0; px < rw; px++) {
      const fx = (px / (rw - 1)) * (cols - 1);
      const e = sampleElevationBilinear(elevation, cols, rows, fx, fy);
      let rgb: [number, number, number];

      if (e < sea) {
        // Smooth coastal depth gradient + subtle warm shelf halo
        const depthNorm = Math.max(0, Math.min(1, (sea - e) / Math.max(0.11, sea * 0.85)));
        rgb = mixRgb(shallowRgb, oceanRgb, Math.pow(depthNorm, 0.68));
        if (e >= sea - 0.032) {
          const shoreMix = 1 - (sea - e) / 0.032;
          rgb = mixRgb(rgb, shelfRgb, shoreMix * 0.28);
        }
      } else {
        const base = sampleBiomeBlendedRgb(biome, biomeRgb, cols, rows, fx, fy);
        // Northwest directional hillshading for natural terrain relief
        const leftE = sampleElevationBilinear(elevation, cols, rows, Math.max(0, fx - 0.9), fy);
        const upE = sampleElevationBilinear(elevation, cols, rows, fx, Math.max(0, fy - 0.9));
        const slope = (e - leftE) * 16 + (e - upE) * 16;
        const shade = Math.max(-22, Math.min(22, slope * 24));
        // Warm inner-shoreline rim darkening for classic cartographic depth
        const inlandDist = Math.max(0, Math.min(1, (e - sea) / 0.045));
        const rimDark = (1 - inlandDist) * (isParchment ? -18 : -8);
        rgb = [base[0] + shade + rimDark, base[1] + shade + rimDark, base[2] + shade + rimDark];
      }

      // Worn parchment mottling + fine paper fiber grain
      const mottling = parchmentNoise(px, py) * (isParchment ? 13 : 6);
      const fiber = ((((px * 374761393 + py * 668265263) ^ (px * py)) & 15) - 7.5) * (isParchment ? 0.85 : 0.45);
      const p = (py * rw + px) * 4;
      data[p] = clampByte(rgb[0] + mottling + fiber);
      data[p + 1] = clampByte(rgb[1] + mottling * 0.92 + fiber);
      data[p + 2] = clampByte(rgb[2] + mottling * 0.78 + fiber);
      data[p + 3] = 255;
    }
  }

  octx.putImageData(img, 0, 0);
  return offscreen;
}

/**
 * Traces smooth vector iso-contours via Marching Squares for crisp Wonderdraft coastlines & ripples.
 */
function strokeIsoContour(
  ctx: CanvasRenderingContext2D,
  elevation: Float32Array,
  cols: number,
  rows: number,
  threshold: number,
  w: number,
  h: number
): void {
  const sx = w / (cols - 1);
  const sy = h / (rows - 1);
  const interp = (a: number, b: number): number => {
    const d = b - a;
    if (Math.abs(d) < 1e-6) return 0.5;
    return Math.max(0, Math.min(1, (threshold - a) / d));
  };

  ctx.beginPath();
  for (let r = 0; r < rows - 1; r++) {
    const rOff = r * cols;
    const rnOff = (r + 1) * cols;
    for (let c = 0; c < cols - 1; c++) {
      const v0 = elevation[rOff + c];
      const v1 = elevation[rOff + c + 1];
      const v2 = elevation[rnOff + c + 1];
      const v3 = elevation[rnOff + c];

      let mask = 0;
      if (v0 >= threshold) mask |= 8;
      if (v1 >= threshold) mask |= 4;
      if (v2 >= threshold) mask |= 2;
      if (v3 >= threshold) mask |= 1;
      if (mask === 0 || mask === 15) continue;

      const x = c * sx;
      const y = r * sy;
      // Edge midpoints interpolated along elevation gradient
      const topX = x + interp(v0, v1) * sx;
      const topY = y;
      const rightX = x + sx;
      const rightY = y + interp(v1, v2) * sy;
      const botX = x + interp(v3, v2) * sx;
      const botY = y + sy;
      const leftX = x;
      const leftY = y + interp(v0, v3) * sy;

      const seg = (ax: number, ay: number, bx: number, by: number) => {
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      };

      switch (mask) {
        case 1:
        case 14:
          seg(leftX, leftY, botX, botY);
          break;
        case 2:
        case 13:
          seg(botX, botY, rightX, rightY);
          break;
        case 3:
        case 12:
          seg(leftX, leftY, rightX, rightY);
          break;
        case 4:
        case 11:
          seg(topX, topY, rightX, rightY);
          break;
        case 5:
          seg(leftX, leftY, topX, topY);
          seg(botX, botY, rightX, rightY);
          break;
        case 6:
        case 9:
          seg(topX, topY, botX, botY);
          break;
        case 7:
        case 8:
          seg(leftX, leftY, topX, topY);
          break;
        case 10:
          seg(topX, topY, rightX, rightY);
          seg(leftX, leftY, botX, botY);
          break;
      }
    }
  }
  ctx.stroke();
}

interface AutoDecorStamp {
  stampId: string;
  x: number;
  y: number;
  scale: number;
}

/**
 * Generates deterministic background cartographic stamps (mountain ridges, hills, forest groves)
 * so every newly generated world immediately looks like a crafted Wonderdraft map.
 */
function buildAutoTerrainStamps(
  terrain: GeneratedAtlasTerrain,
  config: AtlasConfig
): AutoDecorStamp[] {
  const { cols, rows, biome, elevation, moisture } = terrain;
  const sea = config.seaLevel;
  const seedInt = hashString(`${config.seed}-decor`);
  const rng = mulberry32(seedInt);
  const clusterNoise = createNoise2D(seedInt ^ 0x517cc1b7);
  const out: AutoDecorStamp[] = [];
  const placed: Array<{ x: number; y: number; r: number }> = [];

  const canPlace = (x: number, y: number, r: number): boolean => {
    for (const p of placed) {
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < (p.r + r) * (p.r + r)) return false;
    }
    return true;
  };

  // Sample in stratified grid with noise-driven clustering for organic ridges & groves
  const step = 3;
  for (let r = step; r < rows - step; r += step) {
    const lat = Math.abs((r / (rows - 1)) * 2 - 1);
    for (let c = step; c < cols - step; c += step) {
      const idx = r * cols + c;
      const e = elevation[idx];
      if (e < sea + 0.024) continue;

      const b = BIOME_LIST[biome[idx]] || 'plains';
      const m = moisture[idx];
      const cluster = clusterNoise((c / cols) * 7.5, (r / rows) * 7.5) * 0.5 + 0.5;
      const jx = ((c + (rng() - 0.5) * 2.4) / (cols - 1)) * 100;
      const jy = ((r + (rng() - 0.5) * 2.4) / (rows - 1)) * 100;

      if (b === 'mountain' || b === 'snow') {
        // Dense organic mountain ridges along high spines
        const isHighSpine = e > sea + 0.34;
        if (rng() > (isHighSpine ? 0.84 : 0.68)) continue;
        if (!canPlace(jx, jy, 1.9)) continue;
        const stampId = isHighSpine || rng() > 0.36 ? 'mountain_range' : 'mountain';
        placed.push({ x: jx, y: jy, r: 1.9 });
        out.push({ stampId, x: jx, y: jy, scale: (isHighSpine ? 0.82 : 0.7) + rng() * 0.42 });
      } else if (b === 'hills') {
        // Rolling foothills hugging mountain ranges and upland ridges
        if (cluster < 0.32 && rng() > 0.45) continue;
        if (rng() > 0.56) continue;
        if (!canPlace(jx, jy, 2.05)) continue;
        placed.push({ x: jx, y: jy, r: 2.05 });
        out.push({ stampId: 'hills', x: jx, y: jy, scale: 0.6 + rng() * 0.3 });
      } else if (b === 'forest') {
        // Clustered forest groves with natural clearings between stands
        const density = cluster > 0.42 ? 0.78 : 0.28;
        if (rng() > density) continue;
        if (!canPlace(jx, jy, 1.55)) continue;
        const stampId =
          lat > 0.46 || e > sea + 0.14
            ? rng() > 0.18
              ? 'conifer_forest'
              : 'deciduous_forest'
            : rng() > 0.34
            ? 'deciduous_forest'
            : 'conifer_forest';
        placed.push({ x: jx, y: jy, r: 1.55 });
        out.push({ stampId, x: jx, y: jy, scale: 0.56 + rng() * 0.34 });
      } else if (b === 'plains') {
        // Break up wide empty plains with occasional copses or gentle low hills
        if (cluster > 0.68 && m > 0.38 && rng() < 0.24) {
          if (!canPlace(jx, jy, 2.4)) continue;
          placed.push({ x: jx, y: jy, r: 2.4 });
          out.push({
            stampId: lat > 0.5 ? 'conifer_forest' : 'deciduous_forest',
            x: jx,
            y: jy,
            scale: 0.52 + rng() * 0.22,
          });
        } else if (e > sea + 0.12 && cluster < 0.35 && rng() < 0.18) {
          if (!canPlace(jx, jy, 2.6)) continue;
          placed.push({ x: jx, y: jy, r: 2.6 });
          out.push({ stampId: 'hills', x: jx, y: jy, scale: 0.54 + rng() * 0.2 });
        }
      } else if (b === 'desert' && e < sea + 0.08 && rng() < 0.24) {
        if (!canPlace(jx, jy, 2.7)) continue;
        placed.push({ x: jx, y: jy, r: 2.7 });
        out.push({ stampId: 'palm_trees', x: jx, y: jy, scale: 0.58 + rng() * 0.24 });
      }
    }
  }

  // Y-sort so northern peaks/trees naturally sit behind southern ones
  out.sort((a, b) => a.y - b.y);
  return out;
}

function drawHexGridOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  strokeStyle: string
): void {
  const radius = Math.max(28, Math.round(w / 32));
  const hexH = Math.sqrt(3) * radius;
  const colStep = radius * 1.5;

  ctx.save();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = 1;
  ctx.beginPath();
  let col = 0;
  for (let cx = -radius; cx < w + radius * 2; cx += colStep) {
    const yOffset = (col % 2) * (hexH / 2);
    for (let cy = -hexH + yOffset; cy < h + hexH * 2; cy += hexH) {
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const px = cx + radius * Math.cos(angle);
        const py = cy + radius * Math.sin(angle);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }
    col++;
  }
  ctx.stroke();
  ctx.restore();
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

  // 1b. Wonderdraft Coastal FX: concentric shallow-water ripple rings via Marching Squares
  const rippleLevels = [
    { offset: 0.068, alpha: 0.16, width: 1.0 },
    { offset: 0.040, alpha: 0.28, width: 1.1 },
    { offset: 0.017, alpha: 0.44, width: 1.25 },
  ];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = palette.shelfStroke;
  for (const rl of rippleLevels) {
    if (sea - rl.offset <= 0.01) continue;
    ctx.globalAlpha = rl.alpha;
    ctx.lineWidth = Math.max(0.8, rl.width * (w / 1280));
    strokeIsoContour(ctx, terrain.elevation, cols, rows, sea - rl.offset, w, h);
  }
  ctx.restore();

  // 1c. Crisp hand-drawn vector ink coastline (Marching Squares iso-contour at seaLevel)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = palette.coastStroke;
  ctx.globalAlpha = palette.id === 'classic_parchment' || palette.id === 'ink_monochrome' ? 0.88 : 0.72;
  ctx.lineWidth = Math.max(1.4, (w / 1280) * 1.9);
  strokeIsoContour(ctx, terrain.elevation, cols, rows, sea, w, h);
  ctx.restore();

  // 2. Warm atmospheric map vignette for natural Wonderdraft framing
  ctx.save();
  const vig = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    Math.min(w, h) * 0.30,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.74
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(
    1,
    palette.id === 'classic_parchment' ? 'rgba(38, 24, 12, 0.42)' : 'rgba(0,0,0,0.28)'
  );
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // 4. Optional cartographic hex grid
  if (data.config.showGrid) {
    drawHexGridOverlay(ctx, w, h, palette.grid);
  }

  // 5. Procedural rivers + user splines (below stamps and labels)
  drawAutoRivers(ctx, terrain.rivers, w, h, palette);

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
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

  // 5b. Auto-populated cartographic terrain stamps (mountains, hills, forests)
  const baseStampScale = Math.max(0.6, w / 1280);
  const autoStamps = buildAutoTerrainStamps(terrain, data.config);
  if (autoStamps.length > 0) {
    // Muted terrain-matched fills per category so background symbols blend like hand-inked Wonderdraft relief
    const makeMuted = (stroke: string, fill: string, accent: string): AtlasPaletteColors => ({
      ...palette,
      stampStroke: stroke,
      stampFill: fill,
      stampAccent: accent,
    });
    const mountainPalette =
      palette.id === 'physical_biomes'
        ? makeMuted('#2b2825', '#767069', '#524d47')
        : palette.id === 'classic_parchment'
        ? makeMuted('#382515', '#b9a37e', '#866e4c')
        : palette.id === 'dark_tactical'
        ? makeMuted('#64748b', '#2b3444', '#475569')
        : makeMuted('#1f2937', '#d9dde2', '#9ca3af');
    const forestPalette =
      palette.id === 'physical_biomes'
        ? makeMuted('#1d2e1e', '#4f6d46', '#334d2d')
        : palette.id === 'classic_parchment'
        ? makeMuted('#342818', '#adb384', '#7e865c')
        : palette.id === 'dark_tactical'
        ? makeMuted('#47665c', '#182b25', '#2a453c')
        : makeMuted('#374151', '#e5e7eb', '#9ca3af');
    const hillsPalette =
      palette.id === 'physical_biomes'
        ? makeMuted('#2c301c', '#858a57', '#5e633b')
        : palette.id === 'classic_parchment'
        ? makeMuted('#3a2716', '#c8b387', '#907a52')
        : palette.id === 'dark_tactical'
        ? makeMuted('#526071', '#232c39', '#394657')
        : makeMuted('#374151', '#e5e7eb', '#9ca3af');

    ctx.save();
    ctx.globalAlpha = palette.id === 'dark_tactical' ? 0.62 : 0.78;
    for (const st of autoStamps) {
      const stPalette =
        st.stampId === 'mountain' || st.stampId === 'mountain_range'
          ? mountainPalette
          : st.stampId === 'hills'
          ? hillsPalette
          : forestPalette;
      drawAtlasStampOnCanvas(
        ctx,
        st.stampId,
        (st.x / 100) * w,
        (st.y / 100) * h,
        st.scale * baseStampScale,
        0,
        stPalette
      );
    }
    ctx.restore();
  }

  // 6. User-placed Stamps (Y-sorted so southern icons overlap northern ones)
  const sortedUserStamps = [...data.stamps].sort((a, b) => a.y - b.y);
  for (const st of sortedUserStamps) {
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
