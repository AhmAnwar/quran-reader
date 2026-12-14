import type {
  BookmarkItem,
  ReadingProgress,
  RepeatSettings,
  UserSettings,
} from './quran';

export const BACKUP_APP_ID = 'quran-reader' as const;
export const BACKUP_SCHEMA_VERSION = 1 as const;

export interface QuranReaderBackupData {
  settings: UserSettings;
  readingProgress: ReadingProgress | null;
  bookmarks: BookmarkItem[];
  repeatSettings: RepeatSettings;
}

export interface QuranReaderBackup {
  app: typeof BACKUP_APP_ID;
  version: number;
  exportedAt: string;
  data: QuranReaderBackupData;
}

export type BackupValidationResult =
  | { ok: true; backup: QuranReaderBackup }
  | { ok: false; error: string };
