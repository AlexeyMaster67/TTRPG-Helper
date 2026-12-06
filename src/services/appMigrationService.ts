/**
 * TTRPG Helper Data Directory Migration Service
 *
 * Automatically detects legacy "%APPDATA%/dnd-ait" (or "com.alexeymaster67.ttrpghelper")
 * and migrates all campaign JSON files, SQLite database (ttrpghelper.db / dnd2024.db),
 * and backups into "%APPDATA%/ttrpg-helper" with a persistent safety migration log.
 */

export interface MigrationReport {
  attempted: boolean;
  migrated: boolean;
  sourceDir: string | null;
  targetDirs: string[];
  copiedFiles: string[];
  skippedReason?: string | null;
  error?: string | null;
  timestampMs: number;
}

const STORAGE_KEY_MIGRATION_DONE = 'ttrpg_helper_data_migrated_v1';
const STORAGE_KEY_MIGRATION_REPORT = 'ttrpg_helper_migration_report';

const LEGACY_WEB_KEY_MAPPINGS: Array<{ target: string; legacyKeys: string[] }> = [
  { target: 'ttrpg_helper_combat_active', legacyKeys: ['dnd_ait_combat_active', 'dnd_ait_active_session'] },
  { target: 'ttrpg_helper_party', legacyKeys: ['dnd_ait_party'] },
  { target: 'ttrpg_helper_encounters', legacyKeys: ['dnd_ait_encounters'] },
  { target: 'ttrpg_helper_settings_v1', legacyKeys: ['dnd_ait_settings_v1'] },
  { target: 'ttrpg_helper_last_backup_date', legacyKeys: ['dnd_ait_last_backup_date'] },
  { target: 'ttrpg_helper_last_backup_time', legacyKeys: ['dnd_ait_last_backup_time'] },
];

class AppMigrationService {
  private static instance: AppMigrationService;
  private hasRun = false;
  private lastReport: MigrationReport | null = null;

  private constructor() {}

  public static getInstance(): AppMigrationService {
    if (!AppMigrationService.instance) {
      AppMigrationService.instance = new AppMigrationService();
    }
    return AppMigrationService.instance;
  }

  /**
   * Runs the directory migration check once on application startup.
   * Safe to call multiple times; execution is idempotent.
   */
  public async runMigration(): Promise<MigrationReport> {
    if (this.hasRun && this.lastReport) {
      return this.lastReport;
    }

    const timestampMs = Date.now();
    let report: MigrationReport = {
      attempted: true,
      migrated: false,
      sourceDir: null,
      targetDirs: [],
      copiedFiles: [],
      skippedReason: null,
      error: null,
      timestampMs,
    };

    try {
      const isTauri =
        typeof window !== 'undefined' &&
        ('__TAURI_INTERNALS__' in window || '__TAURI__' in window);

      if (isTauri) {
        const { invoke } = await import('@tauri-apps/api/core');
        try {
          const nativeReport = await invoke<MigrationReport>('run_app_migration');
          if (nativeReport) {
            report = nativeReport;
          }
        } catch (invokeErr: unknown) {
          console.warn('[Migration] Native run_app_migration invoke returned:', invokeErr);
          report.error = invokeErr instanceof Error ? invokeErr.message : String(invokeErr);
        }
      } else if (typeof localStorage !== 'undefined') {
        let migratedCount = 0;

        for (const mapping of LEGACY_WEB_KEY_MAPPINGS) {
          if (localStorage.getItem(mapping.target)) continue;
          const legacyVal = mapping.legacyKeys
            .map((key) => localStorage.getItem(key))
            .find((val): val is string => Boolean(val));
          if (legacyVal) {
            localStorage.setItem(mapping.target, legacyVal);
            migratedCount++;
          }
        }

        report = {
          attempted: true,
          migrated: migratedCount > 0,
          sourceDir: 'localStorage',
          targetDirs: ['localStorage'],
          copiedFiles: migratedCount > 0 ? [`${migratedCount} localStorage items copied`] : [],
          skippedReason: migratedCount === 0 ? 'No legacy web keys or already migrated' : null,
          error: null,
          timestampMs,
        };
      }

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_MIGRATION_DONE, 'true');
        localStorage.setItem(STORAGE_KEY_MIGRATION_REPORT, JSON.stringify(report));
      }

      if (report.migrated) {
        console.info(
          `[Migration] Successfully migrated ${report.copiedFiles.length} items from "${report.sourceDir}" to "${report.targetDirs.join(', ')}"`
        );
      } else if (report.skippedReason) {
        console.log(`[Migration] Check completed: ${report.skippedReason}`);
      }
    } catch (err: unknown) {
      console.error('[Migration] Failed to execute data migration:', err);
      report.error = err instanceof Error ? err.message : String(err);
    }

    this.hasRun = true;
    this.lastReport = report;
    return report;
  }

  public getLastReport(): MigrationReport | null {
    if (this.lastReport) return this.lastReport;
    if (typeof localStorage === 'undefined') return null;
    const stored = localStorage.getItem(STORAGE_KEY_MIGRATION_REPORT);
    if (stored) {
      try {
        return JSON.parse(stored) as MigrationReport;
      } catch {
        return null;
      }
    }
    return null;
  }
}

export const appMigrationService = AppMigrationService.getInstance();
export const runAppDataMigration = () => appMigrationService.runMigration();
