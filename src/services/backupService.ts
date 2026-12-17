import { DEFAULT_RECITER_ID, getReciterById } from '../data/reciters';
import { isValidPrayerMethodId } from '../data/prayerMethods';
import { TOTAL_SURAHS } from '../data/surahMeta';
import {
  BACKUP_APP_ID,
  BACKUP_SCHEMA_VERSION,
  type BackupValidationResult,
  type QuranReaderBackup,
} from '../types/backup';
import type {
  BookmarkItem,
  PlaybackSpeed,
  ReadingProgress,
  RepeatCountOption,
  RepeatSettings,
  UserSettings,
  WakeLockMode,
} from '../types/quran';
import { DEFAULT_REPEAT_SETTINGS, DEFAULT_SETTINGS, storageService } from './storage';

const VALID_SPEEDS: readonly PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];
const VALID_REPEAT_COUNTS: readonly RepeatCountOption[] = [1, 3, 5, 'infinite'];
const VALID_WAKE_LOCK_MODES: readonly WakeLockMode[] = [
  'off',
  'during-audio',
  'always-reading',
];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidRepeatOption(value: unknown): value is RepeatCountOption {
  return VALID_REPEAT_COUNTS.includes(value as RepeatCountOption);
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'بنية الملف غير صالحة: يجب أن يكون ملف JSON كائنًا منظمًا.' };
  }

  if (raw.app !== BACKUP_APP_ID) {
    return {
      ok: false,
      error: 'هذا الملف لا يخص تطبيق القرآن الكريم (معرّف التطبيق غير مطابق).',
    };
  }

  if (raw.version !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `إصدار النسخة الاحتياطية غير مدعوم (${String(raw.version ?? 'غير معروف')}).`,
    };
  }

  if (typeof raw.exportedAt !== 'string' || Number.isNaN(Date.parse(raw.exportedAt))) {
    return { ok: false, error: 'تاريخ التصدير داخل النسخة الاحتياطية غير صالح.' };
  }

  if (!isPlainObject(raw.data)) {
    return { ok: false, error: 'قسم البيانات (data) مفقود أو غير صالح.' };
  }

  const { settings, readingProgress, bookmarks, repeatSettings } = raw.data;

  // Validate settings
  if (!isPlainObject(settings)) {
    return { ok: false, error: 'بيانات الإعدادات (settings) مفقودة أو تالفة.' };
  }
  if (settings.theme !== 'light' && settings.theme !== 'dark') {
    return { ok: false, error: 'قيمة المظهر (theme) غير صالحة في النسخة الاحتياطية.' };
  }
  if (typeof settings.fontSize !== 'number' || !Number.isFinite(settings.fontSize)) {
    return { ok: false, error: 'قيمة حجم الخط (fontSize) غير صالحة.' };
  }
  if (!VALID_SPEEDS.includes(settings.playbackSpeed as PlaybackSpeed)) {
    return { ok: false, error: 'قيمة سرعة التشغيل (playbackSpeed) غير صالحة.' };
  }
  if (typeof settings.reciterId !== 'string' || settings.reciterId.trim().length === 0) {
    return { ok: false, error: 'معرّف القارئ (reciterId) غير صالح.' };
  }
  if (
    settings.showTranslationInTafsir !== undefined &&
    typeof settings.showTranslationInTafsir !== 'boolean'
  ) {
    return { ok: false, error: 'خيار عرض الترجمة في التفسير غير صالح.' };
  }
  if (
    settings.backgroundPlayback !== undefined &&
    typeof settings.backgroundPlayback !== 'boolean'
  ) {
    return { ok: false, error: 'خيار استمرار التلاوة في الخلفية غير صالح.' };
  }
  if (
    settings.wakeLockMode !== undefined &&
    !VALID_WAKE_LOCK_MODES.includes(settings.wakeLockMode as WakeLockMode)
  ) {
    return { ok: false, error: 'خيار إبقاء الشاشة مضاءة (wakeLockMode) غير صالح.' };
  }
  if (
    settings.prayerCalculationMethod !== undefined &&
    (typeof settings.prayerCalculationMethod !== 'number' ||
      !isValidPrayerMethodId(settings.prayerCalculationMethod))
  ) {
    return { ok: false, error: 'معرّف طريقة حساب مواقيت الصلاة غير صالح.' };
  }
  if (
    settings.asrSchool !== undefined &&
    settings.asrSchool !== 0 &&
    settings.asrSchool !== 1
  ) {
    return { ok: false, error: 'قيمة مذهب صلاة العصر (asrSchool) غير صالحة.' };
  }
  if (
    settings.showThematicDetails !== undefined &&
    typeof settings.showThematicDetails !== 'boolean'
  ) {
    return { ok: false, error: 'خيار عرض التفصيل الموضوعي غير صالح.' };
  }
  if (settings.sidebarOpen !== undefined && typeof settings.sidebarOpen !== 'boolean') {
    return { ok: false, error: 'خيار حالة القائمة الجانبية غير صالح.' };
  }
  if (settings.headerCollapsed !== undefined && typeof settings.headerCollapsed !== 'boolean') {
    return { ok: false, error: 'خيار حالة الشريط العلوي غير صالح.' };
  }
  if (settings.audioBarCollapsed !== undefined && typeof settings.audioBarCollapsed !== 'boolean') {
    return { ok: false, error: 'خيار حالة المشغل الصوتي غير صالح.' };
  }

  const sanitizedSettings: UserSettings = {
    theme: settings.theme,
    fontSize: Math.min(42, Math.max(20, Math.round(settings.fontSize))),
    reciterId: getReciterById(settings.reciterId || DEFAULT_RECITER_ID).id,
    playbackSpeed: settings.playbackSpeed as PlaybackSpeed,
    showTranslationInTafsir:
      typeof settings.showTranslationInTafsir === 'boolean'
        ? settings.showTranslationInTafsir
        : DEFAULT_SETTINGS.showTranslationInTafsir,
    backgroundPlayback:
      typeof settings.backgroundPlayback === 'boolean'
        ? settings.backgroundPlayback
        : DEFAULT_SETTINGS.backgroundPlayback,
    wakeLockMode: VALID_WAKE_LOCK_MODES.includes(settings.wakeLockMode as WakeLockMode)
      ? (settings.wakeLockMode as WakeLockMode)
      : DEFAULT_SETTINGS.wakeLockMode,
    prayerCalculationMethod:
      typeof settings.prayerCalculationMethod === 'number' &&
      isValidPrayerMethodId(settings.prayerCalculationMethod)
        ? settings.prayerCalculationMethod
        : DEFAULT_SETTINGS.prayerCalculationMethod,
    asrSchool: settings.asrSchool === 1 ? 1 : 0,
    showThematicDetails:
      typeof settings.showThematicDetails === 'boolean'
        ? settings.showThematicDetails
        : DEFAULT_SETTINGS.showThematicDetails,
    sidebarOpen:
      typeof settings.sidebarOpen === 'boolean'
        ? settings.sidebarOpen
        : DEFAULT_SETTINGS.sidebarOpen,
    headerCollapsed:
      typeof settings.headerCollapsed === 'boolean'
        ? settings.headerCollapsed
        : DEFAULT_SETTINGS.headerCollapsed,
    audioBarCollapsed:
      typeof settings.audioBarCollapsed === 'boolean'
        ? settings.audioBarCollapsed
        : DEFAULT_SETTINGS.audioBarCollapsed,
  };

  // Validate bookmarks
  if (!Array.isArray(bookmarks)) {
    return { ok: false, error: 'قائمة المفضلة (bookmarks) يجب أن تكون مصفوفة صالحة.' };
  }

  const sanitizedBookmarks: BookmarkItem[] = [];
  for (let i = 0; i < bookmarks.length; i++) {
    const bm = bookmarks[i];
    if (!isPlainObject(bm)) {
      return { ok: false, error: `عنصر المفضلة رقم ${i + 1} غير صالح.` };
    }
    if (
      typeof bm.key !== 'string' ||
      typeof bm.surahName !== 'string' ||
      typeof bm.textPreview !== 'string' ||
      typeof bm.surahNumber !== 'number' ||
      !Number.isInteger(bm.surahNumber) ||
      bm.surahNumber < 1 ||
      bm.surahNumber > TOTAL_SURAHS ||
      typeof bm.ayahNumber !== 'number' ||
      !Number.isInteger(bm.ayahNumber) ||
      bm.ayahNumber < 1 ||
      typeof bm.globalNumber !== 'number' ||
      !Number.isInteger(bm.globalNumber) ||
      bm.globalNumber < 1 ||
      typeof bm.pageNumber !== 'number' ||
      !Number.isInteger(bm.pageNumber) ||
      bm.pageNumber < 1 ||
      bm.pageNumber > 604 ||
      typeof bm.createdAt !== 'number'
    ) {
      return { ok: false, error: `بيانات الآية المحفوظة رقم ${i + 1} غير مكتملة أو تالفة.` };
    }
    sanitizedBookmarks.push({
      key: bm.key,
      surahNumber: bm.surahNumber,
      surahName: bm.surahName,
      ayahNumber: bm.ayahNumber,
      globalNumber: bm.globalNumber,
      pageNumber: bm.pageNumber,
      textPreview: bm.textPreview,
      createdAt: bm.createdAt,
    });
  }

  // Validate readingProgress (nullable)
  let sanitizedProgress: ReadingProgress | null = null;
  if (readingProgress !== null && readingProgress !== undefined) {
    if (
      !isPlainObject(readingProgress) ||
      typeof readingProgress.surahNumber !== 'number' ||
      !Number.isInteger(readingProgress.surahNumber) ||
      readingProgress.surahNumber < 1 ||
      readingProgress.surahNumber > TOTAL_SURAHS ||
      typeof readingProgress.surahName !== 'string' ||
      typeof readingProgress.ayahNumber !== 'number' ||
      !Number.isInteger(readingProgress.ayahNumber) ||
      readingProgress.ayahNumber < 1 ||
      typeof readingProgress.pageNumber !== 'number' ||
      !Number.isInteger(readingProgress.pageNumber) ||
      readingProgress.pageNumber < 1 ||
      readingProgress.pageNumber > 604 ||
      typeof readingProgress.updatedAt !== 'number'
    ) {
      return { ok: false, error: 'بيانات آخر موضع قراءة (readingProgress) غير صالحة.' };
    }
    sanitizedProgress = {
      surahNumber: readingProgress.surahNumber,
      surahName: readingProgress.surahName,
      ayahNumber: readingProgress.ayahNumber,
      pageNumber: readingProgress.pageNumber,
      updatedAt: readingProgress.updatedAt,
    };
  }

  // Validate repeatSettings
  let sanitizedRepeat: RepeatSettings = { ...DEFAULT_REPEAT_SETTINGS };
  if (repeatSettings !== undefined) {
    if (
      !isPlainObject(repeatSettings) ||
      (repeatSettings.mode !== 'none' &&
        repeatSettings.mode !== 'single' &&
        repeatSettings.mode !== 'range') ||
      !isValidRepeatOption(repeatSettings.singleCount) ||
      !isValidRepeatOption(repeatSettings.rangeCycles) ||
      typeof repeatSettings.rangeStart !== 'number' ||
      !Number.isInteger(repeatSettings.rangeStart) ||
      repeatSettings.rangeStart < 1 ||
      typeof repeatSettings.rangeEnd !== 'number' ||
      !Number.isInteger(repeatSettings.rangeEnd) ||
      repeatSettings.rangeEnd < 1
    ) {
      return { ok: false, error: 'إعدادات التكرار (repeatSettings) غير صالحة.' };
    }
    sanitizedRepeat = {
      mode: repeatSettings.mode,
      singleCount: repeatSettings.singleCount,
      rangeStart: repeatSettings.rangeStart,
      rangeEnd: repeatSettings.rangeEnd,
      rangeCycles: repeatSettings.rangeCycles,
    };
  }

  return {
    ok: true,
    backup: {
      app: BACKUP_APP_ID,
      version: BACKUP_SCHEMA_VERSION,
      exportedAt: raw.exportedAt,
      data: {
        settings: sanitizedSettings,
        readingProgress: sanitizedProgress,
        bookmarks: sanitizedBookmarks,
        repeatSettings: sanitizedRepeat,
      },
    },
  };
}

export function createBackupPayload(): QuranReaderBackup {
  return {
    app: BACKUP_APP_ID,
    version: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      settings: storageService.getSettings(),
      readingProgress: storageService.getReadingProgress(),
      bookmarks: storageService.getBookmarks(),
      repeatSettings: storageService.getRepeatSettings(),
    },
  };
}

export function downloadBackupJson(): QuranReaderBackup {
  const payload = createBackupPayload();
  const jsonText = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const dateStamp = payload.exportedAt.slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `quran-reader-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return payload;
}

export function parseBackupFileText(text: string): BackupValidationResult {
  try {
    const parsed = JSON.parse(text) as unknown;
    return validateBackupPayload(parsed);
  } catch {
    return {
      ok: false,
      error: 'تعذر قراءة الملف: صيغة JSON غير صحيحة أو تالفة.',
    };
  }
}

export function persistBackupToStorage(backup: QuranReaderBackup): void {
  storageService.saveSettings(backup.data.settings);
  storageService.saveBookmarks(backup.data.bookmarks);
  storageService.saveRepeatSettings(backup.data.repeatSettings);
  if (backup.data.readingProgress) {
    storageService.saveReadingProgress(backup.data.readingProgress);
  } else {
    storageService.clearReadingProgress();
  }
}
