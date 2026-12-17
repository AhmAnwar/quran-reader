import type {
  BookmarkItem,
  ReadingProgress,
  RepeatSettings,
  UserSettings,
  WakeLockMode,
} from '../types/quran';
import { DEFAULT_RECITER_ID, getReciterById } from '../data/reciters';
import {
  DEFAULT_ASR_SCHOOL,
  DEFAULT_PRAYER_METHOD_ID,
  isValidPrayerMethodId,
} from '../data/prayerMethods';

const KEYS = {
  settings: 'quran_reader_settings_v1',
  progress: 'quran_reader_progress_v1',
  bookmarks: 'quran_reader_bookmarks_v1',
  repeat: 'quran_reader_repeat_v1',
} as const;

const VALID_WAKE_LOCK_MODES: readonly WakeLockMode[] = [
  'off',
  'during-audio',
  'always-reading',
];

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  fontSize: 28,
  reciterId: DEFAULT_RECITER_ID,
  playbackSpeed: 1,
  showTranslationInTafsir: false,
  backgroundPlayback: true,
  wakeLockMode: 'off',
  prayerCalculationMethod: DEFAULT_PRAYER_METHOD_ID,
  asrSchool: DEFAULT_ASR_SCHOOL,
  showThematicDetails: false,
  sidebarOpen: true,
  headerCollapsed: false,
  audioBarCollapsed: false,
};

export const DEFAULT_REPEAT_SETTINGS: RepeatSettings = {
  mode: 'none',
  singleCount: 1,
  rangeStart: 1,
  rangeEnd: 5,
  rangeCycles: 3,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export const storageService = {
  getSettings(): UserSettings {
    const stored = safeReadJson<Partial<UserSettings>>(KEYS.settings, {});
    return {
      ...DEFAULT_SETTINGS,
      ...stored,
      reciterId: getReciterById(
        typeof stored.reciterId === 'string' ? stored.reciterId : DEFAULT_RECITER_ID,
      ).id,
      fontSize:
        typeof stored.fontSize === 'number'
          ? Math.min(44, Math.max(18, stored.fontSize))
          : DEFAULT_SETTINGS.fontSize,
      backgroundPlayback:
        typeof stored.backgroundPlayback === 'boolean'
          ? stored.backgroundPlayback
          : DEFAULT_SETTINGS.backgroundPlayback,
      wakeLockMode: VALID_WAKE_LOCK_MODES.includes(stored.wakeLockMode as WakeLockMode)
        ? (stored.wakeLockMode as WakeLockMode)
        : DEFAULT_SETTINGS.wakeLockMode,
      prayerCalculationMethod:
        typeof stored.prayerCalculationMethod === 'number' &&
        isValidPrayerMethodId(stored.prayerCalculationMethod)
          ? stored.prayerCalculationMethod
          : DEFAULT_SETTINGS.prayerCalculationMethod,
      asrSchool: stored.asrSchool === 1 ? 1 : 0,
      showThematicDetails:
        typeof stored.showThematicDetails === 'boolean'
          ? stored.showThematicDetails
          : DEFAULT_SETTINGS.showThematicDetails,
      sidebarOpen:
        typeof stored.sidebarOpen === 'boolean'
          ? stored.sidebarOpen
          : DEFAULT_SETTINGS.sidebarOpen,
      headerCollapsed:
        typeof stored.headerCollapsed === 'boolean'
          ? stored.headerCollapsed
          : DEFAULT_SETTINGS.headerCollapsed,
      audioBarCollapsed:
        typeof stored.audioBarCollapsed === 'boolean'
          ? stored.audioBarCollapsed
          : DEFAULT_SETTINGS.audioBarCollapsed,
    };
  },

  saveSettings(settings: UserSettings): void {
    safeWriteJson(KEYS.settings, settings);
  },

  getReadingProgress(): ReadingProgress | null {
    return safeReadJson<ReadingProgress | null>(KEYS.progress, null);
  },

  saveReadingProgress(progress: ReadingProgress): void {
    safeWriteJson(KEYS.progress, progress);
  },

  clearReadingProgress(): void {
    try {
      window.localStorage.removeItem(KEYS.progress);
    } catch {
      // Ignore storage errors
    }
  },

  getBookmarks(): BookmarkItem[] {
    const items = safeReadJson<BookmarkItem[]>(KEYS.bookmarks, []);
    return Array.isArray(items) ? items : [];
  },

  saveBookmarks(bookmarks: BookmarkItem[]): void {
    safeWriteJson(KEYS.bookmarks, bookmarks);
  },

  getRepeatSettings(): RepeatSettings {
    const stored = safeReadJson<Partial<RepeatSettings>>(KEYS.repeat, {});
    return {
      ...DEFAULT_REPEAT_SETTINGS,
      ...stored,
    };
  },

  saveRepeatSettings(repeat: RepeatSettings): void {
    safeWriteJson(KEYS.repeat, repeat);
  },
};
