import JSZip from 'jszip';
import { TtrpgPluginManifest, validatePluginManifest } from './pluginService';

export type TtrpghPackageType =
  | 'plugin'
  | 'content'
  | 'system'
  | 'module'
  | 'character'
  | 'campaign'
  | 'theme';

export const TTRPGH_SCHEMA_VERSION = 2;
export const TTRPGH_ARCHIVE_SCHEMA_VERSION = TTRPGH_SCHEMA_VERSION;
export const TTRPGH_FILE_EXTENSION = '.ttrpgh';
export const TTRPGH_MIME_TYPE = 'application/x-ttrpgh';

export const TTRPGH_MAX_ARCHIVE_BYTES = 50 * 1024 * 1024; // 50 MB
export const TTRPGH_MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export const TTRPGH_FORBIDDEN_EXTENSIONS = [
  '.exe',
  '.dll',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.scr',
  '.msi',
  '.com',
  '.sh',
] as const;

export interface ArchiveSecurityEntry {
  path: string;
  size?: number;
}

export interface TtrpghArchiveManifest {
  id: string;
  name: string;
  version: string;
  schemaVersion: number;
  packageType: TtrpghPackageType;
  createdAt: string;
  description?: string;
  author?: string;
}

export interface TtrpghArchiveAsset {
  /** Normalized path inside the archive (e.g., "assets/tokens/goblin.png") */
  path: string;
  /** Path relative to the assets/ folder (e.g., "tokens/goblin.png") */
  name: string;
  /** Inferred MIME type from file extension */
  mimeType: string;
  /** Raw unencrypted binary bytes */
  data: Uint8Array;
}

export interface TtrpghParsedArchive<T = unknown> {
  packageType: TtrpghPackageType;
  manifest: TtrpghArchiveManifest;
  payload: T;
  assets: Record<string, TtrpghArchiveAsset>;
  /** True when loaded from a ZIP .ttrpgh container; false when loaded from plain JSON fallback */
  isArchive: boolean;
}

export type TtrpghAssetInput =
  | Uint8Array
  | ArrayBuffer
  | Blob
  | string; // supports data URLs (e.g. "data:image/png;base64,...") or raw UTF-8 text

const PAYLOAD_FILE_BY_TYPE: Record<TtrpghPackageType, string> = {
  plugin: 'plugin.json',
  content: 'compendium.json',
  system: 'system.json',
  module: 'module.json',
  character: 'character.json',
  campaign: 'session.json',
  theme: 'plugin.json',
};

const FALLBACK_PAYLOAD_FILES: string[] = [
  'plugin.json',
  'system.json',
  'module.json',
  'compendium.json',
  'character.json',
  'session.json',
  'campaign.json',
  'theme.json',
];

const MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  avif: 'image/avif',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  m4a: 'audio/mp4',
  flac: 'audio/flac',
  json: 'application/json',
  txt: 'text/plain',
  md: 'text/markdown',
};

const VALID_PACKAGE_TYPES = new Set<TtrpghPackageType>([
  'plugin',
  'content',
  'system',
  'module',
  'character',
  'campaign',
  'theme',
]);

/**
 * Validates archive entries and total/per-file sizes against zip-slip,
 * absolute paths, forbidden executable extensions, and size limits.
 * Throws an Error with a clear reason if any security rule is violated.
 */
export function validateArchiveSecurity(
  entries: ArchiveSecurityEntry[],
  totalArchiveBytes?: number
): void {
  if (totalArchiveBytes !== undefined && totalArchiveBytes > TTRPGH_MAX_ARCHIVE_BYTES) {
    throw new Error(
      `Security violation in .ttrpgh archive: archive size (${totalArchiveBytes} bytes) exceeds maximum limit (${TTRPGH_MAX_ARCHIVE_BYTES} bytes).`
    );
  }

  for (const entry of entries) {
    const rawPath = entry.path;

    if (!rawPath || rawPath.includes('\0')) {
      throw new Error(`Security violation in .ttrpgh archive: invalid path "${rawPath}".`);
    }

    // Reject absolute POSIX, UNC, or Windows drive-letter paths
    if (
      rawPath.startsWith('/') ||
      rawPath.startsWith('\\') ||
      /^[a-zA-Z]:[\\/]/.test(rawPath) ||
      /^[a-zA-Z]:/.test(rawPath)
    ) {
      throw new Error(
        `Security violation in .ttrpgh archive: absolute path is forbidden ("${rawPath}").`
      );
    }

    // Reject zip-slip traversal segments
    const normalized = rawPath.replace(/\\/g, '/');
    const segments = normalized.split('/');
    if (
      rawPath.includes('../') ||
      rawPath.includes('..\\') ||
      segments.some((seg) => seg === '..')
    ) {
      throw new Error(
        `Security violation in .ttrpgh archive: path traversal (zip-slip) is forbidden ("${rawPath}").`
      );
    }

    // Reject forbidden executable/script extensions
    const lowerPath = normalized.toLowerCase();
    for (const ext of TTRPGH_FORBIDDEN_EXTENSIONS) {
      if (lowerPath.endsWith(ext)) {
        throw new Error(
          `Security violation in .ttrpgh archive: forbidden file extension "${ext}" ("${rawPath}").`
        );
      }
    }

    // Reject oversized individual files
    if (entry.size !== undefined && entry.size > TTRPGH_MAX_FILE_BYTES) {
      throw new Error(
        `Security violation in .ttrpgh archive: file "${rawPath}" (${entry.size} bytes) exceeds maximum size (${TTRPGH_MAX_FILE_BYTES} bytes).`
      );
    }
  }
}

function inferMimeType(path: string): string {
  const idx = path.lastIndexOf('.');
  if (idx < 0) return 'application/octet-stream';
  const ext = path.slice(idx + 1).toLowerCase();
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

function sanitizeFilename(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'package';
}

function normalizeAssetPath(key: string): string {
  const cleaned = key.replace(/\\/g, '/').replace(/^\/+/, '');
  const withoutPrefix = cleaned.startsWith('assets/') ? cleaned.slice('assets/'.length) : cleaned;
  if (!withoutPrefix || withoutPrefix.includes('..')) {
    throw new Error(`Invalid asset path inside .ttrpgh archive: "${key}"`);
  }
  return `assets/${withoutPrefix}`;
}

function base64ToBytes(base64: string): Uint8Array {
  if (typeof atob === 'function') {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  // Node.js fallback
  return new Uint8Array(Buffer.from(base64, 'base64'));
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof btoa === 'function') {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode(...slice);
    }
    return btoa(binary);
  }
  // Node.js fallback
  return Buffer.from(bytes).toString('base64');
}

async function resolveAssetInput(input: TtrpghAssetInput): Promise<Uint8Array> {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    return new Uint8Array(await input.arrayBuffer());
  }
  if (typeof input === 'string') {
    const dataUrlMatch = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(input);
    if (dataUrlMatch) {
      const isBase64 = Boolean(dataUrlMatch[2]);
      const data = dataUrlMatch[3];
      return isBase64
        ? base64ToBytes(data)
        : new TextEncoder().encode(decodeURIComponent(data));
    }
    return new TextEncoder().encode(input);
  }
  throw new Error('Unsupported asset input type for .ttrpgh archive.');
}

/**
 * Checks whether raw bytes start with standard ZIP magic bytes (PK\x03\x04 or PK\x05\x06).
 */
export function isZipMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  return (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06))
  );
}

/**
 * Converts an extracted archive asset into a Data URL (safe for img/audio src in browser & Node).
 */
export function assetToDataUrl(asset: TtrpghArchiveAsset): string {
  const b64 = bytesToBase64(asset.data);
  return `data:${asset.mimeType};base64,${b64}`;
}

/**
 * Converts an extracted archive asset into a Blob URL (caller should call URL.revokeObjectURL when done).
 */
export function assetToBlobUrl(asset: TtrpghArchiveAsset): string {
  const copy = new Uint8Array(asset.data.byteLength);
  copy.set(asset.data);
  const blob = new Blob([copy], { type: asset.mimeType });
  return URL.createObjectURL(blob);
}

function buildManifest(
  packageType: TtrpghPackageType,
  meta: Partial<TtrpghArchiveManifest> & { id: string; name: string; version?: string }
): TtrpghArchiveManifest {
  return {
    id: meta.id,
    name: meta.name,
    version: meta.version?.trim() || '1.0.0',
    schemaVersion: meta.schemaVersion ?? TTRPGH_ARCHIVE_SCHEMA_VERSION,
    packageType,
    createdAt: meta.createdAt ?? new Date().toISOString(),
    ...(meta.description ? { description: meta.description } : {}),
    ...(meta.author ? { author: meta.author } : {}),
  };
}

function validateManifest(raw: unknown): TtrpghArchiveManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid .ttrpgh manifest.json: expected a JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : '';
  const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : '';
  const packageType = obj.packageType as TtrpghPackageType;

  if (!id || !name) {
    throw new Error('Invalid .ttrpgh manifest.json: "id" and "name" are required.');
  }
  if (!VALID_PACKAGE_TYPES.has(packageType)) {
    throw new Error(
      `Invalid .ttrpgh manifest.json: unsupported packageType "${String(obj.packageType)}".`
    );
  }

  return {
    id,
    name,
    version: typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : '1.0.0',
    schemaVersion:
      typeof obj.schemaVersion === 'number' && Number.isFinite(obj.schemaVersion)
        ? obj.schemaVersion
        : TTRPGH_ARCHIVE_SCHEMA_VERSION,
    packageType,
    createdAt:
      typeof obj.createdAt === 'string' && obj.createdAt.trim()
        ? obj.createdAt.trim()
        : new Date().toISOString(),
    ...(typeof obj.description === 'string' && obj.description.trim()
      ? { description: obj.description.trim() }
      : {}),
    ...(typeof obj.author === 'string' && obj.author.trim() ? { author: obj.author.trim() } : {}),
  };
}

async function buildArchiveZip(
  manifest: TtrpghArchiveManifest,
  payload: unknown,
  assets?: Record<string, TtrpghAssetInput>,
  payloadFileName?: string
): Promise<JSZip> {
  const zip = new JSZip();
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  const targetPayloadFile = payloadFileName ?? PAYLOAD_FILE_BY_TYPE[manifest.packageType];
  zip.file(targetPayloadFile, JSON.stringify(payload, null, 2));

  if (assets) {
    for (const [key, value] of Object.entries(assets)) {
      const normalizedPath = normalizeAssetPath(key);
      const data = await resolveAssetInput(value);
      zip.file(normalizedPath, data);
    }
  }

  return zip;
}

/**
 * Exports a plugin manifest (and optional assets) as a plain unencrypted `.ttrpgh` ZIP Blob.
 */
export async function exportPluginToTtrpghBlob(
  plugin: TtrpgPluginManifest,
  assets?: Record<string, TtrpghAssetInput>
): Promise<Blob> {
  const packageType: TtrpghPackageType =
    plugin.packageType ??
    (plugin.themeOverrides &&
    Object.keys(plugin.themeOverrides).length > 0 &&
    !plugin.monsters?.length &&
    !plugin.spells?.length &&
    !plugin.encounters?.length &&
    !plugin.trinkets?.length &&
    !plugin.magicItems?.length &&
    !plugin.rulesNotes?.length
      ? 'theme'
      : 'plugin');

  const manifest = buildManifest(packageType, {
    id: plugin.id,
    name: plugin.name,
    version: plugin.version,
    author: plugin.author,
    description: plugin.description,
    schemaVersion: TTRPGH_SCHEMA_VERSION,
  });

  const payloadFileName =
    packageType === 'module' || packageType === 'system' || packageType === 'content'
      ? PAYLOAD_FILE_BY_TYPE[packageType]
      : 'plugin.json';

  const zip = await buildArchiveZip(manifest, plugin, assets, payloadFileName);
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    mimeType: TTRPGH_MIME_TYPE,
  });
}

/**
 * Triggers a browser download of a plugin as `<id>.ttrpgh`.
 */
export async function downloadPluginAsTtrpgh(
  plugin: TtrpgPluginManifest,
  assets?: Record<string, TtrpghAssetInput>
): Promise<void> {
  const blob = await exportPluginToTtrpghBlob(plugin, assets);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeFilename(plugin.id)}${TTRPGH_FILE_EXTENSION}`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Exports campaign/session data (and optional binary assets) as a plain unencrypted `.ttrpgh` ZIP Blob.
 */
export async function exportSessionToTtrpghBlob(
  sessionData: unknown,
  meta: {
    id?: string;
    name: string;
    version?: string;
    description?: string;
    author?: string;
    packageType?: 'campaign' | 'system' | 'character' | 'module' | 'content';
  },
  assets?: Record<string, TtrpghAssetInput>
): Promise<Blob> {
  const packageType = meta.packageType ?? 'campaign';
  const manifest = buildManifest(packageType, {
    id: meta.id ?? `session-${sanitizeFilename(meta.name)}-${Date.now()}`,
    name: meta.name,
    version: meta.version ?? '1.0.0',
    description: meta.description,
    author: meta.author,
  });

  const zip = await buildArchiveZip(manifest, sessionData, assets);
  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    mimeType: TTRPGH_MIME_TYPE,
  });
}

/**
 * Parses a plain unencrypted `.ttrpgh` ZIP archive from raw bytes.
 */
export async function parseTtrpghArchiveBytes(
  bytes: Uint8Array
): Promise<TtrpghParsedArchive> {
  if (!isZipMagicBytes(bytes)) {
    throw new Error('Invalid .ttrpgh archive: missing ZIP header signature.');
  }

  validateArchiveSecurity([], bytes.byteLength);

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(bytes);
  } catch {
    throw new Error('Corrupted .ttrpgh archive: failed to open ZIP container.');
  }

  const securityEntries: ArchiveSecurityEntry[] = Object.values(zip.files).map((entry) => {
    const internalData = (entry as unknown as { _data?: { uncompressedSize?: number } })._data;
    const size =
      typeof internalData?.uncompressedSize === 'number' &&
      Number.isFinite(internalData.uncompressedSize)
        ? internalData.uncompressedSize
        : undefined;
    return { path: entry.name, size };
  });
  validateArchiveSecurity(securityEntries, bytes.byteLength);

  const manifestEntry = zip.file('manifest.json');
  if (!manifestEntry) {
    throw new Error('Invalid .ttrpgh archive: missing manifest.json.');
  }

  let rawManifest: unknown;
  try {
    rawManifest = JSON.parse(await manifestEntry.async('text'));
  } catch {
    throw new Error('Invalid .ttrpgh archive: manifest.json is not valid JSON.');
  }

  const manifest = validateManifest(rawManifest);

  // Locate payload JSON file matching packageType, or check known fallbacks
  const primaryPayloadFile = PAYLOAD_FILE_BY_TYPE[manifest.packageType];
  let payloadEntry = zip.file(primaryPayloadFile);
  if (!payloadEntry) {
    for (const candidate of FALLBACK_PAYLOAD_FILES) {
      const found = zip.file(candidate);
      if (found) {
        payloadEntry = found;
        break;
      }
    }
  }

  if (!payloadEntry) {
    throw new Error(
      `Invalid .ttrpgh archive: missing payload file (expected "${primaryPayloadFile}").`
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(await payloadEntry.async('text'));
  } catch {
    throw new Error(`Invalid .ttrpgh archive: "${payloadEntry.name}" is not valid JSON.`);
  }

  // Extract assets/ entries
  const assets: Record<string, TtrpghArchiveAsset> = {};
  const assetEntries = Object.values(zip.files).filter(
    (entry) => !entry.dir && entry.name.startsWith('assets/')
  );

  for (const entry of assetEntries) {
    const normalizedPath = entry.name.replace(/\\/g, '/');
    const relName = normalizedPath.slice('assets/'.length);
    if (!relName || relName.includes('..')) continue;
    const data = await entry.async('uint8array');
    if (data.byteLength > TTRPGH_MAX_FILE_BYTES) {
      throw new Error(
        `Security violation in .ttrpgh archive: file "${normalizedPath}" (${data.byteLength} bytes) exceeds maximum size (${TTRPGH_MAX_FILE_BYTES} bytes).`
      );
    }
    assets[relName] = {
      path: normalizedPath,
      name: relName,
      mimeType: inferMimeType(relName),
      data,
    };
  }

  return {
    packageType: manifest.packageType,
    manifest,
    payload,
    assets,
    isArchive: true,
  };
}

/**
 * Parses raw JSON text as a backward-compatible `.ttrpgh` result.
 */
export function parsePlainJsonPackage(
  jsonText: string,
  fileName?: string
): TtrpghParsedArchive {
  const trimmed = jsonText.trim();
  if (!trimmed) {
    throw new Error('File is empty.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('Invalid JSON file: failed to parse syntax.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid package JSON: expected an object at root.');
  }

  const obj = parsed as Record<string, unknown>;

  // Character format detection (.ttrpgh JSON v1 character file)
  if (obj.format === 'ttrpgh' && obj.identity && typeof obj.identity === 'object') {
    const identity = obj.identity as Record<string, unknown>;
    const name =
      typeof identity.name === 'string' && identity.name.trim()
        ? identity.name.trim()
        : fileName?.replace(/\.(ttrpgh|json)$/i, '') || 'Character';
    return {
      packageType: 'character',
      manifest: buildManifest('character', {
        id: `char-${sanitizeFilename(name)}`,
        name,
        version: '1.0.0',
      }),
      payload: parsed,
      assets: {},
      isArchive: false,
    };
  }

  // Fallback: validate as plugin manifest
  const plugin = validatePluginManifest(parsed);
  return {
    packageType: 'plugin',
    manifest: buildManifest('plugin', {
      id: plugin.id,
      name: plugin.name,
      version: plugin.version,
      author: plugin.author,
      description: plugin.description,
    }),
    payload: plugin,
    assets: {},
    isArchive: false,
  };
}

/**
 * Detects whether a File is a `.ttrpgh` ZIP archive (via PK\x03\x04 magic bytes)
 * or a plain `.json` file, and returns a unified typed result.
 */
export async function parseTtrpghOrJsonFile(file: File): Promise<TtrpghParsedArchive> {
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  if (bytes.length === 0) {
    throw new Error('File is empty.');
  }

  if (bytes.byteLength > TTRPGH_MAX_ARCHIVE_BYTES) {
    throw new Error(
      `Security violation in .ttrpgh archive: archive size (${bytes.byteLength} bytes) exceeds maximum limit (${TTRPGH_MAX_ARCHIVE_BYTES} bytes).`
    );
  }

  if (isZipMagicBytes(bytes)) {
    return parseTtrpghArchiveBytes(bytes);
  }

  const text = new TextDecoder('utf-8').decode(bytes);
  return parsePlainJsonPackage(text, file.name);
}
