import { createContext } from 'react';
import type { WakeLockStatus } from '../hooks/usePlaybackResilience';
import type { AyahData, RepeatSettings } from '../types/quran';

export interface AudioPlayerContextValue {
  currentAyah: AyahData | null;
  queue: AyahData[];
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  audioError: string | null;
  repeatSettings: RepeatSettings;
  currentRepeatIteration: number;
  wakeLockStatus: WakeLockStatus;
  wakeLockNotice: string | null;
  systemPaused: boolean;
  isRetrying: boolean;
  resilienceNotice: string | null;
  playAyah: (ayah: AyahData, queueAyahs?: AyahData[]) => void;
  togglePlayAyah: (ayah: AyahData, queueAyahs?: AyahData[]) => void;
  togglePlayPause: () => void;
  playNext: () => Promise<void>;
  playPrevious: () => Promise<void>;
  seekTo: (timeSeconds: number) => void;
  updateRepeatSettings: (next: RepeatSettings) => void;
  startRangePlayback: (
    startAyah: number,
    endAyah: number,
    cycles: RepeatSettings['rangeCycles'],
    fallbackSurahNumber?: number,
  ) => Promise<void>;
  stopPlayback: () => void;
  resumeAfterInterruption: () => void;
  dismissResilienceNotice: () => void;
  clearWakeLockNotice: () => void;
  registerSurahChangeCallback: (cb: ((surahNumber: number) => void) | null) => void;
}

export const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);
