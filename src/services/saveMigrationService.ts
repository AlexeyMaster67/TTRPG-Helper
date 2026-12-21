/**
 * TTRPG Helper - Save Migration Engine
 *
 * Safely inspects existing save files:
 * - combat_active.json
 * - encounters.json
 * - party.json
 *
 * If missing system_id or referencing an extracted legacy system, migrates state to:
 * - system_id: 'srd_5_2_1'
 * - system_version: '1.0.0'
 *
 * Before any file mutation, creates a timestamped safety backup in the backups/ directory.
 * Preserves 100% of combatants, party members, tokens, maps, and custom attributes.
 */

export const DEFAULT_MIGRATION_SYSTEM_ID = 'srd_5_2_1';
export const DEFAULT_MIGRATION_SYSTEM_VERSION = '1.0.0';

export const EXTRACTED_LEGACY_SYSTEM_IDS = [
  'dnd5e_2014',
  'dnd5e_2024',
  'pathfinder2e',
  'pathfinder1e',
  'cyberpunk_red',
] as const;

export function needsSystemMigration(systemId: unknown): boolean {
  if (!systemId || typeof systemId !== 'string') return true;
  const normalized = systemId.trim();
  if (!normalized) return true;
  return (EXTRACTED_LEGACY_SYSTEM_IDS as readonly string[]).includes(normalized);
}

export const TARGET_SAVE_FILES = [
  'combat_active.json',
  'encounters.json',
  'party.json',
] as const;

export interface FileMigrationResult {
  file: string;
  attempted: boolean;
  migrated: boolean;
  backupPath?: string;
  skippedReason?: string;
  error?: string;
}

export interface SaveMigrationReport {
  timestampMs: number;
  totalFilesChecked: number;
  migratedFilesCount: number;
  files: FileMigrationResult[];
  success: boolean;
  error?: string;
}

type NodeFsModule = typeof import('fs');
type NodePathModule = typeof import('path');

async function loadNodeFsAndPath(): Promise<{ fs: NodeFsModule; path: NodePathModule }> {
  const proc =
    typeof process !== 'undefined'
      ? (process as NodeJS.Process & { getBuiltinModule?: (id: string) => unknown })
      : undefined;

  const builtinFs = proc?.getBuiltinModule?.('node:fs') as NodeFsModule | undefined;
  const builtinPath = proc?.getBuiltinModule?.('node:path') as NodePathModule | undefined;
  if (builtinFs && builtinPath) {
    return { fs: builtinFs, path: builtinPath };
  }

  const fsId = ['node', 'fs'].join(':');
  const pathId = ['node', 'path'].join(':');
  const [fsMod, pathMod] = await Promise.all([
    import(/* @vite-ignore */ fsId),
    import(/* @vite-ignore */ pathId),
  ]);
  return { fs: fsMod as NodeFsModule, path: pathMod as NodePathModule };
}

/**
 * Pure migration logic for combat_active.json payload.
 */
export function migrateCombatActiveData(data: any): {
  migrated: boolean;
  migratedFromLegacySystem?: boolean;
  previousSystemId?: string;
  data: any;
} {
  if (!data || typeof data !== 'object') {
    return { migrated: false, data };
  }

  const rootSysId = data.system_id || data.systemId;
  const rootNeedsSysMigration = needsSystemMigration(rootSysId);
  const combatantsNeedMigration =
    Array.isArray(data.combatants) &&
    data.combatants.some(
      (c: any) =>
        needsSystemMigration(c?.system_id) ||
        needsSystemMigration(c?.systemId) ||
        !c?.system_version
    );

  if (!rootNeedsSysMigration && data.system_id && data.system_version && !combatantsNeedMigration) {
    return { migrated: false, data };
  }

  const previousSystemId =
    typeof rootSysId === 'string' && rootSysId.trim() ? rootSysId.trim() : undefined;
  const migratedFromLegacySystem = Boolean(previousSystemId && rootNeedsSysMigration);

  const clone = JSON.parse(JSON.stringify(data));
  if (rootNeedsSysMigration || !clone.system_id) {
    clone.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
    clone.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
    clone.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
    clone.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
  } else if (!clone.system_version) {
    clone.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
    clone.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
  }

  if (Array.isArray(clone.combatants)) {
    for (const c of clone.combatants) {
      if (needsSystemMigration(c.system_id)) {
        c.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
        c.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
      }
      if (needsSystemMigration(c.systemId)) {
        c.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
        c.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
      }
      if (!c.system_version) {
        c.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
      }
      if (!c.systemVersion) {
        c.systemVersion = c.system_version || DEFAULT_MIGRATION_SYSTEM_VERSION;
      }
    }
  }

  return {
    migrated: true,
    migratedFromLegacySystem,
    previousSystemId,
    data: clone,
  };
}

/**
 * Pure migration logic for encounters.json payload.
 */
export function migrateEncountersData(data: any): {
  migrated: boolean;
  migratedFromLegacySystem?: boolean;
  data: any;
} {
  if (!data) return { migrated: false, data };

  if (Array.isArray(data)) {
    const needsMigration = data.some(
      (enc) =>
        needsSystemMigration(enc?.system_id) ||
        needsSystemMigration(enc?.systemId) ||
        (Array.isArray(enc?.combatants) &&
          enc.combatants.some(
            (c: any) => needsSystemMigration(c?.system_id) || needsSystemMigration(c?.systemId)
          ))
    );
    if (!needsMigration) {
      return { migrated: false, data };
    }
    const migratedFromLegacySystem = data.some(
      (enc) =>
        typeof enc?.system_id === 'string' &&
        needsSystemMigration(enc.system_id)
    );
    const clone = JSON.parse(JSON.stringify(data));
    for (const enc of clone) {
      if (needsSystemMigration(enc.system_id) || needsSystemMigration(enc.systemId)) {
        enc.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
        enc.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
        enc.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
        enc.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
      }
      if (Array.isArray(enc.combatants)) {
        for (const c of enc.combatants) {
          if (needsSystemMigration(c.system_id) || needsSystemMigration(c.systemId)) {
            c.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
            c.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
            c.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
            c.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
          }
        }
      }
    }
    return { migrated: true, migratedFromLegacySystem, data: clone };
  }

  if (typeof data === 'object') {
    const rootSysId = data.system_id || data.systemId;
    const rootNeedsMigration = needsSystemMigration(rootSysId) || !data.system_version;
    const subNeedsCheck = Array.isArray(data.encounters);
    if (!rootNeedsMigration && !subNeedsCheck) {
      return { migrated: false, data };
    }
    const clone = JSON.parse(JSON.stringify(data));
    let migrated = false;
    let migratedFromLegacySystem = false;
    if (rootNeedsMigration) {
      migrated = true;
      if (typeof rootSysId === 'string' && needsSystemMigration(rootSysId)) {
        migratedFromLegacySystem = true;
      }
      clone.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
      clone.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
      clone.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
      clone.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
    }
    if (Array.isArray(clone.encounters)) {
      const subRes = migrateEncountersData(clone.encounters);
      if (subRes.migrated) {
        clone.encounters = subRes.data;
        migrated = true;
        if (subRes.migratedFromLegacySystem) migratedFromLegacySystem = true;
      }
    }
    return { migrated, migratedFromLegacySystem, data: migrated ? clone : data };
  }

  return { migrated: false, data };
}

/**
 * Pure migration logic for party.json payload.
 */
export function migratePartyData(data: any): {
  migrated: boolean;
  migratedFromLegacySystem?: boolean;
  data: any;
} {
  if (!data) return { migrated: false, data };

  if (Array.isArray(data)) {
    const needsMigration = data.some(
      (member) => needsSystemMigration(member?.system_id) || needsSystemMigration(member?.systemId)
    );
    if (!needsMigration) {
      return { migrated: false, data };
    }
    const migratedFromLegacySystem = data.some(
      (member) =>
        typeof member?.system_id === 'string' && needsSystemMigration(member.system_id)
    );
    const clone = JSON.parse(JSON.stringify(data));
    for (const member of clone) {
      if (needsSystemMigration(member.system_id) || needsSystemMigration(member.systemId)) {
        member.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
        member.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
        member.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
        member.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
      }
    }
    return { migrated: true, migratedFromLegacySystem, data: clone };
  }

  if (typeof data === 'object') {
    const rootSysId = data.system_id || data.systemId;
    const rootNeedsMigration = needsSystemMigration(rootSysId) || !data.system_version;
    const subNeedsCheck = Array.isArray(data.members);
    if (!rootNeedsMigration && !subNeedsCheck) {
      return { migrated: false, data };
    }
    const clone = JSON.parse(JSON.stringify(data));
    let migrated = false;
    let migratedFromLegacySystem = false;
    if (rootNeedsMigration) {
      migrated = true;
      if (typeof rootSysId === 'string' && needsSystemMigration(rootSysId)) {
        migratedFromLegacySystem = true;
      }
      clone.system_id = DEFAULT_MIGRATION_SYSTEM_ID;
      clone.system_version = DEFAULT_MIGRATION_SYSTEM_VERSION;
      clone.systemId = DEFAULT_MIGRATION_SYSTEM_ID;
      clone.systemVersion = DEFAULT_MIGRATION_SYSTEM_VERSION;
    }
    if (Array.isArray(clone.members)) {
      const subRes = migratePartyData(clone.members);
      if (subRes.migrated) {
        clone.members = subRes.data;
        migrated = true;
        if (subRes.migratedFromLegacySystem) migratedFromLegacySystem = true;
      }
    }
    return { migrated, migratedFromLegacySystem, data: migrated ? clone : data };
  }

  return { migrated: false, data };
}

/**
 * Migrates a raw JSON string according to its target filename.
 */
export function migrateSaveContent(
  filename: string,
  jsonString: string
): { migrated: boolean; content: string; data: any } {
  let parsed: any;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err) {
    throw new Error(`Failed to parse JSON for ${filename}: ${String(err)}`);
  }

  let result: { migrated: boolean; data: any };
  const baseName = filename.toLowerCase();

  if (baseName.includes('combat') || baseName.includes('session')) {
    result = migrateCombatActiveData(parsed);
  } else if (baseName.includes('encounter')) {
    result = migrateEncountersData(parsed);
  } else if (baseName.includes('party')) {
    result = migratePartyData(parsed);
  } else {
    result = migrateCombatActiveData(parsed);
  }

  if (result.migrated) {
    return {
      migrated: true,
      content: JSON.stringify(result.data, null, 2),
      data: result.data,
    };
  }

  return {
    migrated: false,
    content: jsonString,
    data: parsed,
  };
}

/**
 * Node.js filesystem migration helper for unit tests and local CLI environments.
 * Loads Node built-ins lazily without static fs/path specifiers so Vite browser builds stay warning-free.
 */
export async function migrateDirectory(dirPath: string): Promise<SaveMigrationReport> {
  const report: SaveMigrationReport = {
    timestampMs: Date.now(),
    totalFilesChecked: 0,
    migratedFilesCount: 0,
    files: [],
    success: true,
  };

  const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node);
  if (!isNode) {
    report.success = false;
    report.error = 'Directory migration requires a Node.js runtime';
    return report;
  }

  const { fs, path } = await loadNodeFsAndPath();
  const backupDir = path.join(dirPath, 'backups');

  for (const filename of TARGET_SAVE_FILES) {
    const filePath = path.join(dirPath, filename);
    report.totalFilesChecked++;

    if (!fs.existsSync(filePath)) {
      report.files.push({
        file: filename,
        attempted: true,
        migrated: false,
        skippedReason: 'File does not exist',
      });
      continue;
    }

    try {
      const originalContent = fs.readFileSync(filePath, 'utf-8');
      const migrationRes = migrateSaveContent(filename, originalContent);

      if (migrationRes.migrated) {
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }

        const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
        const backupFileName = `${filename}.${timestampStr}.bak`;
        const backupFilePath = path.join(backupDir, backupFileName);

        fs.writeFileSync(backupFilePath, originalContent, 'utf-8');
        fs.writeFileSync(filePath, migrationRes.content, 'utf-8');

        report.migratedFilesCount++;
        report.files.push({
          file: filename,
          attempted: true,
          migrated: true,
          backupPath: backupFilePath,
        });
      } else {
        report.files.push({
          file: filename,
          attempted: true,
          migrated: false,
          skippedReason: 'Already has system_id',
        });
      }
    } catch (err: unknown) {
      report.success = false;
      report.files.push({
        file: filename,
        attempted: true,
        migrated: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return report;
}

/**
 * Runs the save migration engine on the runtime environment (Tauri FS AppData or localStorage).
 */
export async function runSaveMigration(): Promise<SaveMigrationReport> {
  const report: SaveMigrationReport = {
    timestampMs: Date.now(),
    totalFilesChecked: 0,
    migratedFilesCount: 0,
    files: [],
    success: true,
  };

  const isTauri =
    typeof window !== 'undefined' &&
    ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);

  if (isTauri) {
    try {
      const { readTextFile, writeTextFile, mkdir, BaseDirectory } = await import('@tauri-apps/plugin-fs');

      for (const filename of TARGET_SAVE_FILES) {
        report.totalFilesChecked++;
        let content: string | null = null;

        try {
          content = await readTextFile(filename, { baseDir: BaseDirectory.AppData });
        } catch {
          // File not found on disk
        }

        if (!content) {
          report.files.push({
            file: filename,
            attempted: true,
            migrated: false,
            skippedReason: 'File does not exist',
          });
          continue;
        }

        try {
          const migrationRes = migrateSaveContent(filename, content);

          if (migrationRes.migrated) {
            try {
              await mkdir('backups', { baseDir: BaseDirectory.AppData, recursive: true });
            } catch {
              // Directory already exists
            }

            const timestampStr = new Date().toISOString().replace(/[:.]/g, '-');
            const backupFilename = `backups/${filename}.${timestampStr}.bak`;

            await writeTextFile(backupFilename, content, { baseDir: BaseDirectory.AppData });
            await writeTextFile(filename, migrationRes.content, { baseDir: BaseDirectory.AppData });

            report.migratedFilesCount++;
            report.files.push({
              file: filename,
              attempted: true,
              migrated: true,
              backupPath: backupFilename,
            });
          } else {
            report.files.push({
              file: filename,
              attempted: true,
              migrated: false,
              skippedReason: 'Already has system_id',
            });
          }
        } catch (err: unknown) {
          report.success = false;
          report.files.push({
            file: filename,
            attempted: true,
            migrated: false,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    } catch (tauriErr: unknown) {
      report.success = false;
      report.error = tauriErr instanceof Error ? tauriErr.message : String(tauriErr);
    }
  } else if (typeof localStorage !== 'undefined') {
    const keyMap: Record<string, { primary: string; legacy: string }> = {
      'combat_active.json': {
        primary: 'ttrpg_helper_combat_active',
        legacy: 'dnd_ait_combat_active',
      },
      'encounters.json': {
        primary: 'ttrpg_helper_encounters',
        legacy: 'dnd_ait_encounters',
      },
      'party.json': {
        primary: 'ttrpg_helper_party',
        legacy: 'dnd_ait_party',
      },
    };

    for (const [filename, keys] of Object.entries(keyMap)) {
      report.totalFilesChecked++;
      const raw = localStorage.getItem(keys.primary) || localStorage.getItem(keys.legacy);

      if (!raw) {
        report.files.push({
          file: filename,
          attempted: true,
          migrated: false,
          skippedReason: 'No localStorage key found',
        });
        continue;
      }

      try {
        const migrationRes = migrateSaveContent(filename, raw);
        if (migrationRes.migrated) {
          const timestamp = Date.now();
          const backupKey = `backup_${timestamp}_${keys.primary}`;
          localStorage.setItem(backupKey, raw);
          localStorage.setItem(keys.primary, migrationRes.content);

          report.migratedFilesCount++;
          report.files.push({
            file: filename,
            attempted: true,
            migrated: true,
            backupPath: backupKey,
          });
        } else {
          report.files.push({
            file: filename,
            attempted: true,
            migrated: false,
            skippedReason: 'Already has system_id',
          });
        }
      } catch (err: unknown) {
        report.success = false;
        report.files.push({
          file: filename,
          attempted: true,
          migrated: false,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  return report;
}
