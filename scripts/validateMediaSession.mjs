import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const entryPath = path.resolve(__dirname, '../src/services/mediaSessionService.ts');
const tmpBundlePath = path.join(os.tmpdir(), `media-session-test-${Date.now()}.mjs`);

// Mock browser MediaSession & MediaMetadata globals in Node
const registeredHandlers = new Map();
let lastPositionState = null;

class MockMediaMetadata {
  constructor(init) {
    this.title = init.title;
    this.artist = init.artist;
    this.album = init.album;
    this.artwork = init.artwork;
  }
}

const mockMediaSession = {
  metadata: null,
  playbackState: 'none',
  setActionHandler(action, handler) {
    if (handler) {
      registeredHandlers.set(action, handler);
    } else {
      registeredHandlers.delete(action);
    }
  },
  setPositionState(state) {
    lastPositionState = state;
  },
};

Object.defineProperty(globalThis, 'navigator', {
  value: { mediaSession: mockMediaSession },
  configurable: true,
});
Object.defineProperty(globalThis, 'MediaMetadata', {
  value: MockMediaMetadata,
  configurable: true,
});
Object.defineProperty(globalThis, 'document', {
  value: { baseURI: 'https://ahmanwar.github.io/quran-reader/' },
  configurable: true,
});

try {
  await build({
    entryPoints: [entryPath],
    outfile: tmpBundlePath,
    bundle: true,
    format: 'esm',
    platform: 'node',
    logLevel: 'silent',
  });

  const {
    updateMediaSessionMetadata,
    updateMediaSessionPlaybackState,
    updateMediaSessionPosition,
    bindMediaSessionHandlers,
    clearMediaSessionHandlers,
  } = await import(pathToFileURL(tmpBundlePath).href);

  const sampleAyah = {
    number: 1,
    numberInSurah: 1,
    text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    juz: 1,
    manzil: 1,
    page: 1,
    ruku: 1,
    hizbQuarter: 1,
    sajda: false,
    surahNumber: 1,
    surahName: 'سورة الفاتحة',
    surahEnglishName: 'Al-Faatiha',
    revelationType: 'Meccan',
  };

  const sampleReciter = {
    id: 'alafasy',
    name: 'مشاري راشد العفاسي',
    riwayah: 'حفص عن عاصم',
    recitationStyle: 'مرتل',
    bitrateLabel: '١٢٨ ك.ب',
    style: 'حفص عن عاصم • مرتل',
    everyAyahFolder: 'Alafasy_128kbps',
  };

  updateMediaSessionMetadata(sampleAyah, sampleReciter);
  assert.equal(mockMediaSession.metadata.title, 'سورة الفاتحة — آية ١');
  assert.equal(mockMediaSession.metadata.artist, 'مشاري راشد العفاسي (حفص عن عاصم)');
  assert.equal(mockMediaSession.metadata.album, 'القرآن الكريم • مرتل');
  assert.equal(
    mockMediaSession.metadata.artwork[0].src,
    'https://ahmanwar.github.io/quran-reader/favicon.svg',
  );

  updateMediaSessionPlaybackState('playing');
  assert.equal(mockMediaSession.playbackState, 'playing');

  updateMediaSessionPosition(12, 5.5, 1.25);
  assert.deepEqual(lastPositionState, {
    duration: 12,
    playbackRate: 1.25,
    position: 5.5,
  });

  let nextTriggered = false;
  let seekedTo = null;
  bindMediaSessionHandlers({
    onPlay: () => {},
    onPause: () => {},
    onNext: () => {
      nextTriggered = true;
    },
    onPrevious: () => {},
    onSeekTo: (t) => {
      seekedTo = t;
    },
  });

  registeredHandlers.get('nexttrack')?.();
  registeredHandlers.get('seekto')?.({ seekTime: 4.2 });
  assert.equal(nextTriggered, true);
  assert.equal(seekedTo, 4.2);

  clearMediaSessionHandlers();
  assert.equal(registeredHandlers.size, 0);

  updateMediaSessionMetadata(null, sampleReciter);
  assert.equal(mockMediaSession.metadata, null);

  console.log('✅ [validateMediaSession] Verified Media Session metadata, state, position, and action handlers.');
} finally {
  if (fs.existsSync(tmpBundlePath)) {
    fs.unlinkSync(tmpBundlePath);
  }
}
