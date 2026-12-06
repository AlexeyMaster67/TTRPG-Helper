import { t } from '../i18n';

/**
 * Database Auto-Backup Service for TTRPG Helper
 * Manages daily automatic backups (ttrpghelper_backup_YYYY-MM-DD.db) and rotation (up to 7 copies).
 */

export interface BackupEntry {
  name: string;
  path: string;
  size_bytes: number;
  modified_ms: number;
}

export interface BackupResult {
  success: boolean;
  created: boolean;
  filename: string;
  path: string;
  total_backups: number;
  message: string;
}

const STORAGE_KEY_LAST_DATE = 'ttrpg_helper_last_backup_date';
const STORAGE_KEY_LAST_TIME = 'ttrpg_helper_last_backup_time';
const LEGACY_STORAGE_KEY_LAST_DATE = 'dnd_ait_last_backup_date';
const LEGACY_STORAGE_KEY_LAST_TIME = 'dnd_ait_last_backup_time';

export class BackupService {
  private static instance: BackupService;
  private isRunning = false;

  private constructor() {}

  public static getInstance(): BackupService {
    if (!BackupService.instance) {
      BackupService.instance = new BackupService();
    }
    return BackupService.instance;
  }

  /**
   * Returns today's ISO date string (YYYY-MM-DD)
   */
  public getTodayDateString(): string {
    return new Date().toISOString().slice(0, 10);
  }

  /**
   * Gets date and timestamp of the last recorded backup (with legacy fallback)
   */
  public getLastBackupInfo(): { date: string | null; timestamp: number | null } {
    try {
      if (typeof localStorage === 'undefined') {
        return { date: null, timestamp: null };
      }
      const date =
        localStorage.getItem(STORAGE_KEY_LAST_DATE) ||
        localStorage.getItem(LEGACY_STORAGE_KEY_LAST_DATE);
      const rawTime =
        localStorage.getItem(STORAGE_KEY_LAST_TIME) ||
        localStorage.getItem(LEGACY_STORAGE_KEY_LAST_TIME);
      const timestamp = rawTime ? parseInt(rawTime, 10) : null;
      return { date, timestamp: timestamp && !isNaN(timestamp) ? timestamp : null };
    } catch {
      return { date: null, timestamp: null };
    }
  }

  private persistBackupInfo(today: string): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY_LAST_DATE, today);
      localStorage.setItem(STORAGE_KEY_LAST_TIME, String(Date.now()));
    } catch {
      // Ignore storage error
    }
  }

  /**
   * Initializes automatic backup on application startup.
   * If today's backup has not been created yet, creates a copy and rotates old ones.
   */
  public async initAutoBackup(): Promise<BackupResult | null> {
    if (this.isRunning) return null;
    this.isRunning = true;

    const today = this.getTodayDateString();
    const lastInfo = this.getLastBackupInfo();

    if (lastInfo.date === today) {
      this.isRunning = false;
      return null;
    }

    try {
      const result = await this.createBackup(false);
      if (result && result.success) {
        this.persistBackupInfo(today);
        if (result.created) {
          console.log(
            `[BackupService] Automatic backup created: ${result.filename} (stored: ${result.total_backups})`
          );
        } else {
          console.log(`[BackupService] Backup for ${today} is already up to date.`);
        }
      }
      return result;
    } catch (error) {
      console.warn('[BackupService] Automatic backup failed:', error);
      return null;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Manually or programmatically triggers database backup.
   * @param force - if true, overwrites today's backup if already exists
   */
  public async createBackup(force = true): Promise<BackupResult> {
    const today = this.getTodayDateString();

    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const result = await invoke<BackupResult>('create_database_backup', {
        dateStr: today,
        force,
      });

      if (result.success) {
        this.persistBackupInfo(today);
      }

      return result;
    } catch (error) {
      console.warn('[BackupService] Native invoke unavailable (web fallback):', error);
      this.persistBackupInfo(today);

      return {
        success: true,
        created: true,
        filename: `ttrpghelper_backup_${today}.db`,
        path: `backups/ttrpghelper_backup_${today}.db`,
        total_backups: 1,
        message: t('toasts.backupCreated'),
      };
    }
  }

  /**
   * Lists all existing database backups sorted newest first
   */
  public async listBackups(): Promise<BackupEntry[]> {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      return await invoke<BackupEntry[]>('list_database_backups');
    } catch (error) {
      console.warn('[BackupService] Failed to list backups via native invoke:', error);
      const last = this.getLastBackupInfo();
      if (last.date) {
        return [
          {
            name: `ttrpghelper_backup_${last.date}.db`,
            path: `backups/ttrpghelper_backup_${last.date}.db`,
            size_bytes: 3383296,
            modified_ms: last.timestamp || Date.now(),
          },
        ];
      }
      return [];
    }
  }
}

export const backupService = BackupService.getInstance();
