import { describe, expect, it } from 'vitest';
import JSZip from 'jszip';
import {
  assetToDataUrl,
  exportPluginToTtrpghBlob,
  exportSessionToTtrpghBlob,
  isZipMagicBytes,
  parseTtrpghArchiveBytes,
  parseTtrpghOrJsonFile,
  TTRPGH_ARCHIVE_SCHEMA_VERSION,
  TTRPGH_FORBIDDEN_EXTENSIONS,
  TTRPGH_MAX_ARCHIVE_BYTES,
  TTRPGH_MAX_FILE_BYTES,
  TTRPGH_SCHEMA_VERSION,
  validateArchiveSecurity,
} from '../services/ttrpghArchiveService';
import { createPluginTemplate, TtrpgPluginManifest } from '../services/pluginService';

const SAMPLE_PNG_BYTES = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
]);

function makePlugin(overrides: Partial<TtrpgPluginManifest> = {}): TtrpgPluginManifest {
  const base = createPluginTemplate();
  return {
    ...base,
    id: 'archive-test-pack',
    name: 'Archive Test Pack',
    version: '1.2.3',
    author: 'Community Author',
    description: 'Packaged test plugin with custom trinkets.',
    trinkets: ['A silver lantern that hums softly'],
    ...overrides,
  };
}

async function blobToFile(blob: Blob, name: string, type = blob.type): Promise<File> {
  const buf = await blob.arrayBuffer();
  return new File([buf], name, { type });
}

describe('.ttrpgh Plain ZIP Archive Format', () => {
  it('round-trips a plugin through a standard unencrypted ZIP archive', async () => {
    const plugin = makePlugin();
    const blob = await exportPluginToTtrpghBlob(plugin);
    const bytes = new Uint8Array(await blob.arrayBuffer());

    // Must be a standard unencrypted ZIP starting with PK\x03\x04
    expect(isZipMagicBytes(bytes)).toBe(true);

    // Must be readable by any standard ZIP tool (verified via raw JSZip)
    const rawZip = await JSZip.loadAsync(bytes);
    expect(rawZip.file('manifest.json')).not.toBeNull();
    expect(rawZip.file('plugin.json')).not.toBeNull();

    const file = await blobToFile(blob, `${plugin.id}.ttrpgh`, 'application/x-ttrpgh');
    const parsed = await parseTtrpghOrJsonFile(file);

    expect(parsed.isArchive).toBe(true);
    expect(parsed.packageType).toBe('plugin');
    expect(parsed.manifest.id).toBe('archive-test-pack');
    expect(parsed.manifest.name).toBe('Archive Test Pack');
    expect(parsed.manifest.version).toBe('1.2.3');
    expect(parsed.manifest.schemaVersion).toBe(TTRPGH_ARCHIVE_SCHEMA_VERSION);
    expect(parsed.manifest.packageType).toBe('plugin');
    expect(parsed.manifest.author).toBe('Community Author');
    expect(parsed.manifest.description).toBe('Packaged test plugin with custom trinkets.');
    expect(typeof parsed.manifest.createdAt).toBe('string');

    const payload = parsed.payload as TtrpgPluginManifest;
    expect(payload.id).toBe(plugin.id);
    expect(payload.name).toBe(plugin.name);
    expect(payload.trinkets).toEqual(['A silver lantern that hums softly']);
    expect(Object.keys(parsed.assets)).toHaveLength(0);
  });

  it('stores and extracts binary assets and data URLs inside assets/', async () => {
    const plugin = makePlugin({ id: 'assets-pack', name: 'Assets Pack' });
    const iconDataUrl = 'data:image/svg+xml;base64,' + Buffer.from('<svg></svg>').toString('base64');

    const blob = await exportPluginToTtrpghBlob(plugin, {
      'tokens/goblin.png': SAMPLE_PNG_BYTES,
      'assets/icons/mark.svg': iconDataUrl,
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());

    const rawZip = await JSZip.loadAsync(bytes);
    expect(rawZip.file('assets/tokens/goblin.png')).not.toBeNull();
    expect(rawZip.file('assets/icons/mark.svg')).not.toBeNull();

    const parsed = await parseTtrpghArchiveBytes(bytes);
    expect(Object.keys(parsed.assets).sort()).toEqual(['icons/mark.svg', 'tokens/goblin.png']);

    const tokenAsset = parsed.assets['tokens/goblin.png'];
    expect(tokenAsset.path).toBe('assets/tokens/goblin.png');
    expect(tokenAsset.mimeType).toBe('image/png');
    expect(tokenAsset.data).toEqual(SAMPLE_PNG_BYTES);

    const iconAsset = parsed.assets['icons/mark.svg'];
    expect(iconAsset.mimeType).toBe('image/svg+xml');
    expect(new TextDecoder().decode(iconAsset.data)).toBe('<svg></svg>');

    const restoredDataUrl = assetToDataUrl(iconAsset);
    expect(restoredDataUrl).toBe(iconDataUrl);
  });

  it('exports campaign sessions to .ttrpgh with session.json payload', async () => {
    const sessionData = { round: 4, mapName: 'Crypt of Echoes', combatants: ['A', 'B'] };
    const blob = await exportSessionToTtrpghBlob(sessionData, {
      id: 'crypt-session-1',
      name: 'Crypt of Echoes',
      version: '2.0.0',
      author: 'GM',
    });

    const bytes = new Uint8Array(await blob.arrayBuffer());
    const rawZip = await JSZip.loadAsync(bytes);
    expect(rawZip.file('manifest.json')).not.toBeNull();
    expect(rawZip.file('session.json')).not.toBeNull();

    const parsed = await parseTtrpghArchiveBytes(bytes);
    expect(parsed.packageType).toBe('campaign');
    expect(parsed.manifest.id).toBe('crypt-session-1');
    expect(parsed.payload).toEqual(sessionData);
  });

  it('detects theme-only plugins and sets packageType to theme', async () => {
    const themePlugin: TtrpgPluginManifest = {
      id: 'midnight-theme',
      name: 'Midnight Theme',
      version: '1.0.0',
      enabled: true,
      themeOverrides: { '--accent': '#60a5fa' },
    };

    const blob = await exportPluginToTtrpghBlob(themePlugin);
    const parsed = await parseTtrpghArchiveBytes(new Uint8Array(await blob.arrayBuffer()));
    expect(parsed.packageType).toBe('theme');
    expect(parsed.manifest.packageType).toBe('theme');
  });

  it('supports backward-compatible import of plain .json plugin files', async () => {
    const plugin = makePlugin({ id: 'legacy-json-pack', name: 'Legacy JSON Pack' });
    const file = new File([JSON.stringify(plugin, null, 2)], 'legacy-json-pack.json', {
      type: 'application/json',
    });

    const parsed = await parseTtrpghOrJsonFile(file);
    expect(parsed.isArchive).toBe(false);
    expect(parsed.packageType).toBe('plugin');
    expect(parsed.manifest.id).toBe('legacy-json-pack');
    expect(parsed.manifest.name).toBe('Legacy JSON Pack');
    expect((parsed.payload as TtrpgPluginManifest).trinkets).toEqual(plugin.trinkets);
    expect(Object.keys(parsed.assets)).toHaveLength(0);
  });

  it('supports backward-compatible import of plain .json character files', async () => {
    const charJson = {
      format: 'ttrpgh',
      version: 1,
      system: 'dnd2024',
      identity: { name: 'Lyra Swift', class: 'Ranger', level: 3 },
    };
    const file = new File([JSON.stringify(charJson)], 'lyra.ttrpgh', {
      type: 'application/json',
    });

    const parsed = await parseTtrpghOrJsonFile(file);
    expect(parsed.isArchive).toBe(false);
    expect(parsed.packageType).toBe('character');
    expect(parsed.manifest.name).toBe('Lyra Swift');
  });

  it('rejects malformed or incomplete files with clean errors', async () => {
    // Empty file
    const emptyFile = new File([], 'empty.ttrpgh');
    await expect(parseTtrpghOrJsonFile(emptyFile)).rejects.toThrow(/empty/i);

    // Invalid JSON text
    const badJsonFile = new File(['{not valid json'], 'broken.json', { type: 'application/json' });
    await expect(parseTtrpghOrJsonFile(badJsonFile)).rejects.toThrow(/invalid json/i);

    // Corrupted ZIP bytes with PK\x03\x04 magic
    const fakeZip = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0xff, 0x00, 0xde, 0xad]);
    const fakeZipFile = new File([fakeZip], 'corrupt.ttrpgh');
    await expect(parseTtrpghOrJsonFile(fakeZipFile)).rejects.toThrow(/corrupted|failed to open/i);

    // Valid ZIP missing manifest.json
    const noManifestZip = new JSZip();
    noManifestZip.file('plugin.json', JSON.stringify({ name: 'Orphan' }));
    const noManifestBytes = await noManifestZip.generateAsync({ type: 'uint8array' });
    await expect(parseTtrpghArchiveBytes(noManifestBytes)).rejects.toThrow(/manifest\.json/i);

    // Valid ZIP with invalid manifest packageType
    const badManifestZip = new JSZip();
    badManifestZip.file(
      'manifest.json',
      JSON.stringify({ id: 'x', name: 'Bad', packageType: 'unknown_type' })
    );
    badManifestZip.file('plugin.json', JSON.stringify({}));
    const badManifestBytes = await badManifestZip.generateAsync({ type: 'uint8array' });
    await expect(parseTtrpghArchiveBytes(badManifestBytes)).rejects.toThrow(/packageType/i);
  });

  it('uses schemaVersion 2 and supports module packageType round-trip', async () => {
    expect(TTRPGH_SCHEMA_VERSION).toBe(2);
    expect(TTRPGH_ARCHIVE_SCHEMA_VERSION).toBe(2);

    const modPlugin = makePlugin({
      id: 'gm-notes-module',
      name: 'GM Notes Module',
      packageType: 'module',
      panels: [{ id: 'gm-notes-panel', title: 'GM Notes', titleRu: 'Заметки Мастера', placement: 'tab' }],
    });

    const blob = await exportPluginToTtrpghBlob(modPlugin);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const rawZip = await JSZip.loadAsync(bytes);
    expect(rawZip.file('module.json')).not.toBeNull();

    const parsed = await parseTtrpghArchiveBytes(bytes);
    expect(parsed.packageType).toBe('module');
    expect(parsed.manifest.packageType).toBe('module');
    expect(parsed.manifest.schemaVersion).toBe(2);
    expect((parsed.payload as TtrpgPluginManifest).panels?.[0].id).toBe('gm-notes-panel');
  });

  it('blocks forbidden executable extensions, zip-slip paths, and oversized archives', async () => {
    // Allowed safe entries pass without throwing
    expect(() =>
      validateArchiveSecurity(
        [
          { path: 'manifest.json', size: 512 },
          { path: 'module.json', size: 1024 },
          { path: 'assets/tokens/goblin.png', size: 2048 },
        ],
        4096
      )
    ).not.toThrow();

    // Every forbidden extension is blocked (case-insensitive)
    for (const ext of TTRPGH_FORBIDDEN_EXTENSIONS) {
      expect(() =>
        validateArchiveSecurity([{ path: `assets/payload${ext.toUpperCase()}` }])
      ).toThrow(/forbidden file extension/i);
    }

    // Zip-slip and absolute path attacks are blocked
    const unsafePaths = [
      '../evil.json',
      'assets/../../secret.txt',
      '..\\windows\\system32\\evil.dll',
      '/etc/passwd',
      '\\server\\share\\file.json',
      'C:\\Windows\\System32\\cmd.exe',
      'assets/bad\0name.png',
    ];
    for (const badPath of unsafePaths) {
      expect(() => validateArchiveSecurity([{ path: badPath }])).toThrow(/security violation/i);
    }

    // Size limits
    expect(() => validateArchiveSecurity([], TTRPGH_MAX_ARCHIVE_BYTES + 1)).toThrow(
      /archive size/i
    );
    expect(() =>
      validateArchiveSecurity([{ path: 'assets/huge.png', size: TTRPGH_MAX_FILE_BYTES + 1 }])
    ).toThrow(/maximum size/i);

    // End-to-end parseTtrpghArchiveBytes blocks .exe inside ZIP
    const exeZip = new JSZip();
    exeZip.file(
      'manifest.json',
      JSON.stringify({ id: 'bad-exe', name: 'Bad Exe', packageType: 'module', schemaVersion: 2 })
    );
    exeZip.file('module.json', JSON.stringify({ id: 'bad-exe', name: 'Bad Exe' }));
    exeZip.file('assets/malware.exe', new Uint8Array([0x4d, 0x5a]));
    const exeBytes = await exeZip.generateAsync({ type: 'uint8array' });
    await expect(parseTtrpghArchiveBytes(exeBytes)).rejects.toThrow(/forbidden file extension/i);
  });
});
