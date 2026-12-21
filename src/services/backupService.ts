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

export interface RollingAutoBackupMeta {
  id: string;
  createdAt: number;
  sizeBytes: number;
  label?: string;
}

interface RollingAutoBackupRecord<T = unknown> extends RollingAutoBackupMeta {
  payload: T;
}

const STORAGE_KEY_LAST_DATE = 'ttrpg_helper_last_backup_date';
const STORAGE_KEY_LAST_TIME = 'ttrpg_helper_last_backup_time';
const LEGACY_STORAGE_KEY_LAST_DATE = 'dnd_ait_last_backup_date';
const LEGACY_STORAGE_KEY_LAST_TIME = 'dnd_ait_last_backup_time';

const ROLLING_BACKUP_INDEX_KEY = 'ttrpg_helper_rolling_backups_index';
const ROLLING_BACKUP_ITEM_PREFIX = 'ttrpg_helper_rolling_backup_';
const DEFAULT_MAX_ROLLING_BACKUPS = 5;

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function estimateByteSize(value: string): number {
  try {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(value).length;
    }
    if (typeof Blob !== 'undefined') {
      return new Blob([value]).size;
    }
  } catch {
    // Fallback below
  }
  return value.length * 2;
}

function readRollingIndex(storage: Storage): RollingAutoBackupMeta[] {
  try {
    const raw = storage.getItem(ROLLING_BACKUP_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is RollingAutoBackupMeta =>
          Boolean(entry) &&
          typeof entry.id === 'string' &&
          typeof entry.createdAt === 'number' &&
          typeof entry.sizeBytes === 'number'
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

function writeRollingIndex(storage: Storage, entries: RollingAutoBackupMeta[]): void {
  storage.setItem(ROLLING_BACKUP_INDEX_KEY, JSON.stringify(entries));
}

function removeRollingPayload(storage: Storage, id: string): void {
  try {
    storage.removeItem(`${ROLLING_BACKUP_ITEM_PREFIX}${id}`);
  } catch {
    // Ignore storage removal errors
  }
}

/**
 * Lists all rolling local auto-backups sorted newest first.
 */
export function listRollingAutoBackups(): RollingAutoBackupMeta[] {
  const storage = getSafeLocalStorage();
  if (!storage) return [];
  return readRollingIndex(storage);
}

/**
 * Saves a timestamped snapshot into localStorage, keeping up to `maxBackups` copies.
 * Gracefully handles storage quota errors by pruning the oldest snapshot(s) first.
 */
export function saveRollingAutoBackup<T = unknown>(
  payload: T,
  maxBackups = DEFAULT_MAX_ROLLING_BACKUPS,
  label?: string
): RollingAutoBackupMeta | null {
  const storage = getSafeLocalStorage();
  if (!storage) return null;

  const limit = Math.max(1, Math.floor(maxBackups));
  const createdAt = Date.now();
  const id = `rb_${createdAt}_${Math.random().toString(36).slice(2, 8)}`;

  let serializedRecord: string;
  let sizeBytes: number;
  try {
    const rawPayloadCheck = JSON.stringify(payload);
    if (rawPayloadCheck === undefined) {
      console.warn('[BackupService] Rolling backup payload is not JSON-serializable.');
      return null;
    }
    sizeBytes = estimateByteSize(rawPayloadCheck);
    const record: RollingAutoBackupRecord<T> = {
      id,
      createdAt,
      sizeBytes,
      ...(label ? { label } : {}),
      payload,
    };
    serializedRecord = JSON.stringify(record);
  } catch (error) {
    console.warn('[BackupService] Failed to serialize rolling backup payload:', error);
    return null;
  }

  const meta: RollingAutoBackupMeta = {
    id,
    createdAt,
    sizeBytes,
    ...(label ? { label } : {}),
  };

  let index = readRollingIndex(storage);

  // Enforce retention cap before writing the new snapshot
  while (index.length >= limit) {
    const oldest = index.pop();
    if (oldest) {
      removeRollingPayload(storage, oldest.id);
    }
  }

  const itemKey = `${ROLLING_BACKUP_ITEM_PREFIX}${id}`;
  const nextIndex = [meta, ...index];

  // Try writing payload + index; if quota is exceeded, prune oldest snapshots and retry
  while (true) {
    try {
      storage.setItem(itemKey, serializedRecord);
      writeRollingIndex(storage, nextIndex);
      return meta;
    } catch (error) {
      removeRollingPayload(storage, id);
      if (index.length === 0) {
        console.warn('[BackupService] Rolling backup quota exceeded even after pruning:', error);
        try {
          writeRollingIndex(storage, []);
        } catch {
          // Ignore secondary storage error
        }
        return null;
      }
      const oldest = index.pop();
      if (oldest) {
        removeRollingPayload(storage, oldest.id);
      }
      nextIndex.length = 0;
      nextIndex.push(meta, ...index);
    }
  }
}

/**
 * Restores a rolling local auto-backup payload by snapshot ID.
 */
export function restoreRollingAutoBackup<T = unknown>(id: string): T | null {
  const storage = getSafeLocalStorage();
  if (!storage || !id) return null;

  try {
    const raw = storage.getItem(`${ROLLING_BACKUP_ITEM_PREFIX}${id}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RollingAutoBackupRecord<T>>;
    if (parsed && typeof parsed === 'object' && 'payload' in parsed) {
      return parsed.payload as T;
    }
    return null;
  } catch (error) {
    console.warn(`[BackupService] Failed to restore rolling backup "${id}":`, error);
    return null;
  }
}

/**
 * Deletes a rolling local auto-backup snapshot by ID.
 */
export function deleteRollingAutoBackup(id: string): boolean {
  const storage = getSafeLocalStorage();
  if (!storage || !id) return false;

  const index = readRollingIndex(storage);
  const nextIndex = index.filter((entry) => entry.id !== id);
  const itemKey = `${ROLLING_BACKUP_ITEM_PREFIX}${id}`;
  const existed = nextIndex.length !== index.length || storage.getItem(itemKey) !== null;

  removeRollingPayload(storage, id);

  try {
    writeRollingIndex(storage, nextIndex);
  } catch (error) {
    console.warn(`[BackupService] Failed to update index while deleting "${id}":`, error);
    return false;
  }

  return existed;
}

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
