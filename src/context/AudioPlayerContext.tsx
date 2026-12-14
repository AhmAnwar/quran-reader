import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getReciterById } from '../data/reciters';
import { TOTAL_SURAHS } from '../data/surahMeta';
import { useBookmarks } from '../hooks/useBookmarks';
import { usePlaybackResilience } from '../hooks/usePlaybackResilience';
import { useSettings } from '../hooks/useSettings';
import { buildAyahAudioUrls } from '../services/audioService';
import {
  bindMediaSessionHandlers,
  clearMediaSessionHandlers,
  updateMediaSessionMetadata,
  updateMediaSessionPlaybackState,
  updateMediaSessionPosition,
} from '../services/mediaSessionService';
import { fetchCollection } from '../services/quranApi';
import { storageService } from '../services/storage';
import type { AyahData, RepeatSettings } from '../types/quran';
import { AudioPlayerContext } from './audioPlayerStore';

const RETRY_DELAYS_MS = [1500, 3000, 6000] as const;

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { updateProgress } = useBookmarks();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackAttemptedRef = useRef(false);
  const fallbackUrlRef = useRef<string | null>(null);
  const primaryUrlRef = useRef<string | null>(null);
  const surahChangeCbRef = useRef<((surahNumber: number) => void) | null>(null);

  const userPausedRef = useRef(true);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef<number | null>(null);
  const waitingForOnlineRef = useRef(false);
  const isRetryingRef = useRef(false);
  const resumePositionRef = useRef(0);

  const [currentAyah, setCurrentAyah] = useState<AyahData | null>(null);
  const [queue, setQueue] = useState<AyahData[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [systemPaused, setSystemPaused] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [resilienceNotice, setResilienceNotice] = useState<string | null>(null);

  const [repeatSettings, setRepeatSettings] = useState<RepeatSettings>(() =>
    storageService.getRepeatSettings(),
  );
  const [currentRepeatIteration, setCurrentRepeatIteration] = useState(1);

  const { wakeLockStatus, wakeLockNotice, clearWakeLockNotice } =
    usePlaybackResilience({
      wakeLockMode: settings.wakeLockMode,
      isPlaying,
    });

  // Refs for fresh access inside HTMLAudioElement and window event handlers
  const currentAyahRef = useRef<AyahData | null>(null);
  const queueRef = useRef<AyahData[]>([]);
  const repeatRef = useRef<RepeatSettings>(repeatSettings);
  const repeatIterationRef = useRef<number>(1);
  const speedRef = useRef(settings.playbackSpeed);
  const reciterIdRef = useRef(settings.reciterId);
  const backgroundPlaybackRef = useRef(settings.backgroundPlayback);

  currentAyahRef.current = currentAyah;
  queueRef.current = queue;
  repeatRef.current = repeatSettings;
  repeatIterationRef.current = currentRepeatIteration;
  speedRef.current = settings.playbackSpeed;
  reciterIdRef.current = settings.reciterId;
  backgroundPlaybackRef.current = settings.backgroundPlayback;

  const clearPendingRetry = useCallback(() => {
    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    retryCountRef.current = 0;
    waitingForOnlineRef.current = false;
    isRetryingRef.current = false;
    setIsRetrying(false);
  }, []);

  useEffect(() => {
    storageService.saveRepeatSettings(repeatSettings);
  }, [repeatSettings]);

  const loadAndPlayAyah = useCallback(
    (ayah: AyahData, nextQueue?: AyahData[]) => {
      const audio = audioRef.current;
      if (!audio) return;

      clearPendingRetry();
      userPausedRef.current = false;
      resumePositionRef.current = 0;
      setSystemPaused(false);
      setResilienceNotice(null);

      if (nextQueue && nextQueue.length > 0) {
        setQueue(nextQueue);
        queueRef.current = nextQueue;
      }

      const urls = buildAyahAudioUrls(
        reciterIdRef.current,
        ayah.surahNumber,
        ayah.numberInSurah,
        ayah.number,
      );

      fallbackAttemptedRef.current = false;
      primaryUrlRef.current = urls.primary;
      fallbackUrlRef.current = urls.fallback;

      setCurrentAyah(ayah);
      currentAyahRef.current = ayah;
      setAudioError(null);
      setIsBuffering(true);
      setCurrentTime(0);
      setDuration(0);

      updateProgress({
        surahNumber: ayah.surahNumber,
        surahName: ayah.surahName,
        ayahNumber: ayah.numberInSurah,
        pageNumber: ayah.page,
      });

      audio.src = urls.primary;
      audio.playbackRate = speedRef.current;
      void audio.play().catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        setIsBuffering(false);
      });
    },
    [clearPendingRetry, updateProgress],
  );

  // Sync Media Session metadata on ayah or reciter changes
  useEffect(() => {
    if (!settings.backgroundPlayback) {
      updateMediaSessionMetadata(null, getReciterById(settings.reciterId));
      updateMediaSessionPlaybackState('none');
      return;
    }
    const reciter = getReciterById(settings.reciterId);
    updateMediaSessionMetadata(currentAyah, reciter);
  }, [currentAyah, settings.reciterId, settings.backgroundPlayback]);

  // Sync Media Session playbackState
  useEffect(() => {
    if (!settings.backgroundPlayback || !currentAyah) {
      updateMediaSessionPlaybackState('none');
      return;
    }
    updateMediaSessionPlaybackState(isPlaying ? 'playing' : 'paused');
  }, [isPlaying, currentAyah, settings.backgroundPlayback]);

  // Apply speed dynamically
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
      updateMediaSessionPosition(
        audioRef.current.duration,
        audioRef.current.currentTime,
        settings.playbackSpeed,
      );
    }
  }, [settings.playbackSpeed]);

  // Reload current ayah when reciter changes
  const previousReciterRef = useRef(settings.reciterId);
  useEffect(() => {
    if (previousReciterRef.current === settings.reciterId) return;
    previousReciterRef.current = settings.reciterId;

    const ayah = currentAyahRef.current;
    const audio = audioRef.current;
    if (!ayah || !audio) return;

    clearPendingRetry();
    const wasPlaying = !audio.paused;
    const urls = buildAyahAudioUrls(
      settings.reciterId,
      ayah.surahNumber,
      ayah.numberInSurah,
      ayah.number,
    );
    fallbackAttemptedRef.current = false;
    primaryUrlRef.current = urls.primary;
    fallbackUrlRef.current = urls.fallback;
    audio.src = urls.primary;
    audio.playbackRate = speedRef.current;
    if (wasPlaying) {
      userPausedRef.current = false;
      setIsBuffering(true);
      void audio.play().catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
      });
    }
  }, [settings.reciterId, clearPendingRetry]);

  const advanceToAdjacentAyah = useCallback(
    async (direction: 1 | -1) => {
      const active = currentAyahRef.current;
      if (!active) return;

      const list = queueRef.current;
      const idx = list.findIndex(
        (item) =>
          item.surahNumber === active.surahNumber &&
          item.numberInSurah === active.numberInSurah,
      );

      if (idx !== -1 && idx + direction >= 0 && idx + direction < list.length) {
        loadAndPlayAyah(list[idx + direction]);
        return;
      }

      // Cross surah boundary
      const targetSurah = active.surahNumber + direction;
      if (targetSurah < 1 || targetSurah > TOTAL_SURAHS) {
        userPausedRef.current = true;
        setIsPlaying(false);
        return;
      }

      try {
        setIsBuffering(true);
        const nextSurahCollection = await fetchCollection('surah', targetSurah);
        if (nextSurahCollection.ayahs.length === 0) {
          userPausedRef.current = true;
          setIsPlaying(false);
          setIsBuffering(false);
          return;
        }
        const nextAyah =
          direction === 1
            ? nextSurahCollection.ayahs[0]
            : nextSurahCollection.ayahs[nextSurahCollection.ayahs.length - 1];
        surahChangeCbRef.current?.(targetSurah);
        loadAndPlayAyah(nextAyah, nextSurahCollection.ayahs);
      } catch {
        waitingForOnlineRef.current = true;
        setAudioError('تعذر تحميل السورة التالية للتشغيل التلقائي.');
        setResilienceNotice('تعذر تحميل السورة التالية — سيتم الاستئناف عند استقرار الاتصال.');
        setIsPlaying(false);
        setIsBuffering(false);
      }
    },
    [loadAndPlayAyah],
  );

  // Bounded smart retry with exponential backoff + fallback CDN
  const scheduleSmartRetry = useCallback(() => {
    const audio = audioRef.current;
    const active = currentAyahRef.current;
    if (!audio || !active || userPausedRef.current) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      waitingForOnlineRef.current = true;
      isRetryingRef.current = false;
      setIsRetrying(false);
      setIsPlaying(false);
      setIsBuffering(false);
      setResilienceNotice('انقطع الاتصال بالإنترنت — ستُستأنف التلاوة تلقائيًا فور عودة الاتصال.');
      return;
    }

    if (retryCountRef.current >= RETRY_DELAYS_MS.length) {
      waitingForOnlineRef.current = true;
      isRetryingRef.current = false;
      setIsRetrying(false);
      setIsPlaying(false);
      setIsBuffering(false);
      setAudioError('تعذر تشغيل ملف التلاوة لهذه الآية بعد عدة محاولات.');
      setResilienceNotice('تعذر التحميل — اضغط استئناف عند استقرار الاتصال.');
      return;
    }

    if (retryTimerRef.current !== null) {
      return;
    }

    const attemptIndex = retryCountRef.current;
    const delayMs = RETRY_DELAYS_MS[attemptIndex];
    retryCountRef.current += 1;
    isRetryingRef.current = true;
    setIsRetrying(true);
    setResilienceNotice('جاري محاولة استعادة اتصال التلاوة...');

    if (Number.isFinite(audio.currentTime) && audio.currentTime > 0.5) {
      resumePositionRef.current = audio.currentTime;
    }

    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
      const currentAudio = audioRef.current;
      if (!currentAudio || userPausedRef.current || !currentAyahRef.current) {
        isRetryingRef.current = false;
        setIsRetrying(false);
        return;
      }

      // On first failure, try fallback CDN if available; otherwise retry primary URL
      if (!fallbackAttemptedRef.current && fallbackUrlRef.current) {
        fallbackAttemptedRef.current = true;
        currentAudio.src = fallbackUrlRef.current;
      } else if (primaryUrlRef.current) {
        currentAudio.src = primaryUrlRef.current;
      }

      currentAudio.playbackRate = speedRef.current;
      currentAudio.load();
      void currentAudio.play().catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        setIsBuffering(false);
      });
    }, delayMs);
  }, []);

  // Initialize persistent HTMLAudioElement once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const handlePlay = () => {
      clearPendingRetry();
      setIsPlaying(true);
      setSystemPaused(false);
      setAudioError(null);
      setResilienceNotice(null);
      audio.playbackRate = speedRef.current;
    };

    const handlePause = () => {
      setIsPlaying(false);
      // Detect unexpected pause imposed by browser/OS background rules
      if (!userPausedRef.current && !audio.ended && currentAyahRef.current && !isRetryingRef.current) {
        setSystemPaused(true);
        setResilienceNotice('أوقف المتصفح الصوت تلقائيًا في الخلفية — يمكنك الاستئناف بنقرة واحدة.');
      }
    };

    const handleWaiting = () => setIsBuffering(true);
    const handleStalled = () => {
      if (!userPausedRef.current && currentAyahRef.current) {
        setIsBuffering(true);
        scheduleSmartRetry();
      }
    };

    const handleCanPlay = () => {
      setIsBuffering(false);
      audio.playbackRate = speedRef.current;
      if (resumePositionRef.current > 0.5 && audio.duration > resumePositionRef.current) {
        audio.currentTime = resumePositionRef.current;
        resumePositionRef.current = 0;
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (backgroundPlaybackRef.current) {
        updateMediaSessionPosition(audio.duration, audio.currentTime, audio.playbackRate);
      }
    };

    const handleLoadedMetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(dur);
      audio.playbackRate = speedRef.current;
      if (backgroundPlaybackRef.current) {
        updateMediaSessionPosition(dur, audio.currentTime, audio.playbackRate);
      }
    };

    const handleEnded = () => {
      const active = currentAyahRef.current;
      const repeat = repeatRef.current;
      const iter = repeatIterationRef.current;

      if (!active) return;

      // Respect disabled backgroundPlayback if tab is hidden when an ayah finishes
      if (
        !backgroundPlaybackRef.current &&
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        userPausedRef.current = true;
        setIsPlaying(false);
        setSystemPaused(true);
        setResilienceNotice('تم إيقاف الانتقال التلقائي في الخلفية بحسب إعداداتك.');
        return;
      }

      // Single ayah repeat mode
      if (repeat.mode === 'single') {
        if (repeat.singleCount === 'infinite' || iter < repeat.singleCount) {
          const nextIter = iter + 1;
          repeatIterationRef.current = nextIter;
          setCurrentRepeatIteration(nextIter);
          audio.currentTime = 0;
          audio.playbackRate = speedRef.current;
          void audio.play().catch(() => setIsPlaying(false));
          return;
        }
        repeatIterationRef.current = 1;
        setCurrentRepeatIteration(1);
      }

      // Ayah range repeat mode
      if (repeat.mode === 'range') {
        const list = queueRef.current;
        const start = Math.min(repeat.rangeStart, repeat.rangeEnd);
        const end = Math.max(repeat.rangeStart, repeat.rangeEnd);

        if (active.numberInSurah >= start && active.numberInSurah < end) {
          const nextInRange = list.find(
            (a) =>
              a.surahNumber === active.surahNumber &&
              a.numberInSurah === active.numberInSurah + 1,
          );
          if (nextInRange) {
            loadAndPlayAyah(nextInRange);
            return;
          }
        } else if (active.numberInSurah === end) {
          if (repeat.rangeCycles === 'infinite' || iter < repeat.rangeCycles) {
            const nextIter = iter + 1;
            repeatIterationRef.current = nextIter;
            setCurrentRepeatIteration(nextIter);
            const rangeStartAyah = list.find(
              (a) => a.surahNumber === active.surahNumber && a.numberInSurah === start,
            );
            if (rangeStartAyah) {
              loadAndPlayAyah(rangeStartAyah);
              return;
            }
          }
          repeatIterationRef.current = 1;
          setCurrentRepeatIteration(1);
          userPausedRef.current = true;
          setIsPlaying(false);
          return;
        }
      }

      void advanceToAdjacentAyah(1);
    };

    const handleError = () => {
      if (!userPausedRef.current && currentAyahRef.current) {
        scheduleSmartRetry();
        return;
      }
      setAudioError('تعذر تشغيل ملف التلاوة لهذه الآية. تحقق من الاتصال.');
      setIsPlaying(false);
      setIsBuffering(false);
    };

    const handleOnline = () => {
      if (waitingForOnlineRef.current && !userPausedRef.current && currentAyahRef.current) {
        retryCountRef.current = 0;
        waitingForOnlineRef.current = false;
        setAudioError(null);
        setResilienceNotice('عاد الاتصال بالإنترنت — جاري استئناف التلاوة...');
        if (primaryUrlRef.current) {
          audio.src = primaryUrlRef.current;
        }
        audio.playbackRate = speedRef.current;
        void audio.play().catch(() => {
          setIsPlaying(false);
        });
      }
    };

    const handleOffline = () => {
      if (!userPausedRef.current && currentAyahRef.current) {
        waitingForOnlineRef.current = true;
        setResilienceNotice('انقطع الاتصال بالإنترنت — ستُستأنف التلاوة تلقائيًا فور عودته.');
      }
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('stalled', handleStalled);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      clearPendingRetry();
      audio.pause();
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('stalled', handleStalled);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      audio.src = '';
    };
  }, [advanceToAdjacentAyah, clearPendingRetry, loadAndPlayAyah, scheduleSmartRetry]);

  const playAyah = useCallback(
    (ayah: AyahData, queueAyahs?: AyahData[]) => {
      setCurrentRepeatIteration(1);
      repeatIterationRef.current = 1;
      loadAndPlayAyah(ayah, queueAyahs);
    },
    [loadAndPlayAyah],
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentAyahRef.current) return;
    if (audio.paused) {
      clearPendingRetry();
      userPausedRef.current = false;
      setSystemPaused(false);
      setAudioError(null);
      setResilienceNotice(null);
      audio.playbackRate = speedRef.current;
      void audio.play().catch(() => setIsPlaying(false));
    } else {
      clearPendingRetry();
      userPausedRef.current = true;
      setSystemPaused(false);
      audio.pause();
    }
  }, [clearPendingRetry]);

  const resumeAfterInterruption = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentAyahRef.current) return;
    clearPendingRetry();
    userPausedRef.current = false;
    setSystemPaused(false);
    setAudioError(null);
    setResilienceNotice(null);
    if (!audio.src && primaryUrlRef.current) {
      audio.src = primaryUrlRef.current;
    }
    audio.playbackRate = speedRef.current;
    void audio.play().catch(() => {
      if (primaryUrlRef.current) {
        audio.src = primaryUrlRef.current;
        void audio.play().catch(() => setIsPlaying(false));
      }
    });
  }, [clearPendingRetry]);

  const togglePlayAyah = useCallback(
    (ayah: AyahData, queueAyahs?: AyahData[]) => {
      const current = currentAyahRef.current;
      if (
        current &&
        current.surahNumber === ayah.surahNumber &&
        current.numberInSurah === ayah.numberInSurah
      ) {
        if (queueAyahs && queueAyahs.length > 0) {
          setQueue(queueAyahs);
          queueRef.current = queueAyahs;
        }
        togglePlayPause();
        return;
      }
      playAyah(ayah, queueAyahs);
    },
    [playAyah, togglePlayPause],
  );

  const playNext = useCallback(async () => {
    setCurrentRepeatIteration(1);
    repeatIterationRef.current = 1;
    await advanceToAdjacentAyah(1);
  }, [advanceToAdjacentAyah]);

  const playPrevious = useCallback(async () => {
    setCurrentRepeatIteration(1);
    repeatIterationRef.current = 1;
    await advanceToAdjacentAyah(-1);
  }, [advanceToAdjacentAyah]);

  const seekTo = useCallback((timeSeconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(timeSeconds)) return;
    audio.currentTime = Math.max(0, Math.min(timeSeconds, audio.duration || timeSeconds));
    setCurrentTime(audio.currentTime);
  }, []);

  // Bind Media Session hardware / lock-screen actions
  useEffect(() => {
    if (!settings.backgroundPlayback || !currentAyah) {
      clearMediaSessionHandlers();
      return;
    }

    bindMediaSessionHandlers({
      onPlay: () => resumeAfterInterruption(),
      onPause: () => {
        const audio = audioRef.current;
        if (!audio) return;
        clearPendingRetry();
        userPausedRef.current = true;
        setSystemPaused(false);
        audio.pause();
      },
      onNext: () => {
        void playNext();
      },
      onPrevious: () => {
        void playPrevious();
      },
      onSeekTo: (time) => seekTo(time),
    });

    return () => {
      clearMediaSessionHandlers();
    };
  }, [
    settings.backgroundPlayback,
    currentAyah,
    resumeAfterInterruption,
    clearPendingRetry,
    playNext,
    playPrevious,
    seekTo,
  ]);

  const updateRepeatSettings = useCallback((next: RepeatSettings) => {
    setRepeatSettings(next);
    repeatRef.current = next;
    setCurrentRepeatIteration(1);
    repeatIterationRef.current = 1;
  }, []);

  const startRangePlayback = useCallback(
    async (
      startAyah: number,
      endAyah: number,
      cycles: RepeatSettings['rangeCycles'],
      fallbackSurahNumber?: number,
    ) => {
      const active = currentAyahRef.current;
      const list = queueRef.current;
      const start = Math.min(startAyah, endAyah);
      const end = Math.max(startAyah, endAyah);

      const nextSettings: RepeatSettings = {
        mode: 'range',
        singleCount: repeatRef.current.singleCount,
        rangeStart: start,
        rangeEnd: end,
        rangeCycles: cycles,
      };
      updateRepeatSettings(nextSettings);

      const targetSurah =
        active?.surahNumber ?? fallbackSurahNumber ?? list[0]?.surahNumber ?? 1;

      const hasFullRangeInQueue =
        list.some((a) => a.surahNumber === targetSurah && a.numberInSurah === start) &&
        list.some((a) => a.surahNumber === targetSurah && a.numberInSurah === end);

      let workingQueue = list;
      if (!hasFullRangeInQueue) {
        try {
          setIsBuffering(true);
          const surahCollection = await fetchCollection('surah', targetSurah);
          workingQueue = surahCollection.ayahs;
        } catch {
          setAudioError('تعذر تحميل السورة لتشغيل نطاق التكرار.');
          setIsBuffering(false);
          return;
        }
      }

      const startItem = workingQueue.find(
        (a) => a.surahNumber === targetSurah && a.numberInSurah === start,
      );
      if (startItem) {
        loadAndPlayAyah(startItem, workingQueue);
      }
    },
    [loadAndPlayAyah, updateRepeatSettings],
  );

  const stopPlayback = useCallback(() => {
    clearPendingRetry();
    userPausedRef.current = true;
    setSystemPaused(false);
    setResilienceNotice(null);
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentAyah(null);
    currentAyahRef.current = null;
    setCurrentRepeatIteration(1);
    updateMediaSessionPlaybackState('none');
  }, [clearPendingRetry]);

  const dismissResilienceNotice = useCallback(() => {
    setResilienceNotice(null);
    setSystemPaused(false);
  }, []);

  const registerSurahChangeCallback = useCallback(
    (cb: ((surahNumber: number) => void) | null) => {
      surahChangeCbRef.current = cb;
    },
    [],
  );

  return (
    <AudioPlayerContext.Provider
      value={{
        currentAyah,
        queue,
        isPlaying,
        isBuffering,
        currentTime,
        duration,
        audioError,
        repeatSettings,
        currentRepeatIteration,
        wakeLockStatus,
        wakeLockNotice,
        systemPaused,
        isRetrying,
        resilienceNotice,
        playAyah,
        togglePlayAyah,
        togglePlayPause,
        playNext,
        playPrevious,
        seekTo,
        updateRepeatSettings,
        startRangePlayback,
        stopPlayback,
        resumeAfterInterruption,
        dismissResilienceNotice,
        clearWakeLockNotice,
        registerSurahChangeCallback,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
}
