import type { AyahData, Reciter } from '../types/quran';
import { toArabicDigits } from '../utils/arabicNumbers';

export interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeekTo?: (seekTime: number) => void;
}

function isMediaSessionSupported(): boolean {
  return typeof navigator !== 'undefined' && 'mediaSession' in navigator;
}

function getAppArtworkUrl(): string {
  try {
    return new URL('favicon.svg', document.baseURI).href;
  } catch {
    return './favicon.svg';
  }
}

export function updateMediaSessionMetadata(
  ayah: AyahData | null,
  reciter: Reciter,
): void {
  if (!isMediaSessionSupported() || typeof MediaMetadata === 'undefined') {
    return;
  }

  if (!ayah) {
    navigator.mediaSession.metadata = null;
    return;
  }

  const artworkUrl = getAppArtworkUrl();

  try {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: `${ayah.surahName} — آية ${toArabicDigits(ayah.numberInSurah)}`,
      artist: `${reciter.name} (${reciter.riwayah})`,
      album: `القرآن الكريم • ${reciter.recitationStyle}`,
      artwork: [
        {
          src: artworkUrl,
          sizes: 'any',
          type: 'image/svg+xml',
        },
      ],
    });
  } catch {
    // Ignore MediaMetadata errors in restricted webviews
  }
}

export function updateMediaSessionPlaybackState(
  state: 'playing' | 'paused' | 'none',
): void {
  if (!isMediaSessionSupported()) return;
  try {
    navigator.mediaSession.playbackState = state;
  } catch {
    // Ignore unsupported playbackState updates
  }
}

export function updateMediaSessionPosition(
  duration: number,
  currentTime: number,
  playbackRate: number,
): void {
  if (
    !isMediaSessionSupported() ||
    typeof navigator.mediaSession.setPositionState !== 'function'
  ) {
    return;
  }
  if (!Number.isFinite(duration) || duration <= 0) {
    return;
  }

  const safePosition = Math.max(
    0,
    Math.min(Number.isFinite(currentTime) ? currentTime : 0, duration),
  );

  try {
    navigator.mediaSession.setPositionState({
      duration,
      playbackRate: Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1,
      position: safePosition,
    });
  } catch {
    // Ignore invalid position states during track transitions
  }
}

export function bindMediaSessionHandlers(handlers: MediaSessionHandlers): void {
  if (!isMediaSessionSupported()) return;

  const actions: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
    ['play', () => handlers.onPlay()],
    ['pause', () => handlers.onPause()],
    ['nexttrack', () => handlers.onNext()],
    ['previoustrack', () => handlers.onPrevious()],
    [
      'seekto',
      handlers.onSeekTo
        ? (details) => {
            if (typeof details.seekTime === 'number') {
              handlers.onSeekTo?.(details.seekTime);
            }
          }
        : null,
    ],
  ];

  for (const [action, handler] of actions) {
    try {
      navigator.mediaSession.setActionHandler(action, handler);
    } catch {
      // Action not supported by this browser
    }
  }
}

export function clearMediaSessionHandlers(): void {
  if (!isMediaSessionSupported()) return;

  const actions: MediaSessionAction[] = [
    'play',
    'pause',
    'nexttrack',
    'previoustrack',
    'seekto',
  ];

  for (const action of actions) {
    try {
      navigator.mediaSession.setActionHandler(action, null);
    } catch {
      // Ignore unsupported actions
    }
  }
}
