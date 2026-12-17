import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const entryPath = path.resolve(__dirname, '../src/services/backupService.ts');
const tmpBundlePath = path.join(os.tmpdir(), `backup-service-test-${Date.now()}.mjs`);

try {
  await build({
    entryPoints: [entryPath],
    outfile: tmpBundlePath,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });

  const { validateBackupPayload, parseBackupFileText } = await import(
    pathToFileURL(tmpBundlePath).href
  );

  // 1. Valid backup payload passes and sanitizes unknown reciterId cleanly
  const validBackup = {
    app: 'quran-reader',
    version: 1,
    exportedAt: '2026-12-14T10:00:00.000Z',
    data: {
      settings: {
        theme: 'dark',
        fontSize: 32,
        reciterId: 'husary',
        playbackSpeed: 1.25,
        showTranslationInTafsir: true,
      },
      readingProgress: {
        surahNumber: 2,
        surahName: 'سورة البقرة',
        ayahNumber: 255,
        pageNumber: 42,
        updatedAt: 1765700000000,
      },
      bookmarks: [
        {
          key: '2:255',
          surahNumber: 2,
          surahName: 'سورة البقرة',
          ayahNumber: 255,
          globalNumber: 262,
          pageNumber: 42,
          textPreview: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ',
          createdAt: 1765700000000,
        },
      ],
      repeatSettings: {
        mode: 'range',
        singleCount: 3,
        rangeStart: 1,
        rangeEnd: 5,
        rangeCycles: 3,
      },
    },
  };

  const okRes = validateBackupPayload(validBackup);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.backup.data.bookmarks.length, 1);
  assert.equal(okRes.backup.data.settings.reciterId, 'husary');
  assert.equal(okRes.backup.data.settings.backgroundPlayback, true);
  assert.equal(okRes.backup.data.settings.wakeLockMode, 'off');
  assert.equal(okRes.backup.data.settings.prayerCalculationMethod, 5);
  assert.equal(okRes.backup.data.settings.asrSchool, 0);
  assert.equal(okRes.backup.data.settings.showThematicDetails, false);
  assert.equal(okRes.backup.data.settings.sidebarOpen, true);
  assert.equal(okRes.backup.data.settings.headerCollapsed, false);
  assert.equal(okRes.backup.data.settings.audioBarCollapsed, false);

  // 1b. New fields (backgroundPlayback, wakeLockMode, prayerCalculationMethod, asrSchool, showThematicDetails, layout panels) are preserved when provided
  const withPlaybackOptions = structuredClone(validBackup);
  withPlaybackOptions.data.settings.backgroundPlayback = false;
  withPlaybackOptions.data.settings.wakeLockMode = 'during-audio';
  withPlaybackOptions.data.settings.prayerCalculationMethod = 4;
  withPlaybackOptions.data.settings.asrSchool = 1;
  withPlaybackOptions.data.settings.showThematicDetails = true;
  withPlaybackOptions.data.settings.sidebarOpen = false;
  withPlaybackOptions.data.settings.headerCollapsed = true;
  withPlaybackOptions.data.settings.audioBarCollapsed = true;
  const playbackRes = validateBackupPayload(withPlaybackOptions);
  assert.equal(playbackRes.ok, true);
  assert.equal(playbackRes.backup.data.settings.backgroundPlayback, false);
  assert.equal(playbackRes.backup.data.settings.wakeLockMode, 'during-audio');
  assert.equal(playbackRes.backup.data.settings.prayerCalculationMethod, 4);
  assert.equal(playbackRes.backup.data.settings.asrSchool, 1);
  assert.equal(playbackRes.backup.data.settings.showThematicDetails, true);
  assert.equal(playbackRes.backup.data.settings.sidebarOpen, false);
  assert.equal(playbackRes.backup.data.settings.headerCollapsed, true);
  assert.equal(playbackRes.backup.data.settings.audioBarCollapsed, true);

  // 1c. Invalid wakeLockMode / prayerCalculationMethod / asrSchool fail cleanly
  const badWakeLock = structuredClone(validBackup);
  badWakeLock.data.settings.wakeLockMode = 'invalid-mode';
  assert.equal(validateBackupPayload(badWakeLock).ok, false);

  const badMethod = structuredClone(validBackup);
  badMethod.data.settings.prayerCalculationMethod = 999;
  assert.equal(validateBackupPayload(badMethod).ok, false);

  const badSchool = structuredClone(validBackup);
  badSchool.data.settings.asrSchool = 2;
  assert.equal(validateBackupPayload(badSchool).ok, false);

  const badSidebar = structuredClone(validBackup);
  badSidebar.data.settings.sidebarOpen = 'yes';
  assert.equal(validateBackupPayload(badSidebar).ok, false);

  // 2. Fallback reciterId if saved reciter no longer exists (e.g. removed Warsh reciter)
  const unknownReciterBackup = structuredClone(validBackup);
  unknownReciterBackup.data.settings.reciterId = 'warsh-yassin-jazaery';
  const fallbackRes = validateBackupPayload(unknownReciterBackup);
  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.backup.data.settings.reciterId, 'alafasy');

  // 3. Corrupted JSON syntax fails cleanly
  const badJson = parseBackupFileText('{ not valid json');
  assert.equal(badJson.ok, false);

  // 4. Wrong app identifier fails cleanly
  const wrongApp = structuredClone(validBackup);
  wrongApp.app = 'other-app';
  assert.equal(validateBackupPayload(wrongApp).ok, false);

  // 5. Unsupported version fails cleanly
  const wrongVersion = structuredClone(validBackup);
  wrongVersion.version = 99;
  assert.equal(validateBackupPayload(wrongVersion).ok, false);

  // 6. Invalid bookmark surahNumber fails cleanly
  const badBookmark = structuredClone(validBackup);
  badBookmark.data.bookmarks[0].surahNumber = 999;
  assert.equal(validateBackupPayload(badBookmark).ok, false);

  // 7. Invalid settings theme fails cleanly
  const badTheme = structuredClone(validBackup);
  badTheme.data.settings.theme = 'sepia';
  assert.equal(validateBackupPayload(badTheme).ok, false);

  console.log('✅ [validateBackup] Verified JSON backup export/import schema & rejection cases.');
} finally {
  if (fs.existsSync(tmpBundlePath)) {
    fs.unlinkSync(tmpBundlePath);
  }
}
