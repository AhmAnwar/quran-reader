import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { TOTAL_SURAHS } from '../data/surahMeta';
import { useBookmarks } from '../hooks/useBookmarks';
import { useSettings } from '../hooks/useSettings';
import { buildAyahAudioUrls } from '../services/audioService';
import { fetchCollection } from '../services/quranApi';
import { storageService } from '../services/storage';
import type { AyahData, RepeatSettings } from '../types/quran';
import { AudioPlayerContext } from './audioPlayerStore';

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();
  const { updateProgress } = useBookmarks();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackAttemptedRef = useRef(false);
  const fallbackUrlRef = useRef<string | null>(null);
  const surahChangeCbRef = useRef<((surahNumber: number) => void) | null>(null);

  const [currentAyah, setCurrentAyah] = useState<AyahData | null>(null);
  const [queue, setQueue] = useState<AyahData[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [repeatSettings, setRepeatSettings] = useState<RepeatSettings>(() =>
    storageService.getRepeatSettings(),
  );
  const [currentRepeatIteration, setCurrentRepeatIteration] = useState(1);

  // Refs for fresh access inside HTMLAudioElement event handlers
  const currentAyahRef = useRef<AyahData | null>(null);
  const queueRef = useRef<AyahData[]>([]);
  const repeatRef = useRef<RepeatSettings>(repeatSettings);
  const repeatIterationRef = useRef<number>(1);
  const speedRef = useRef(settings.playbackSpeed);
  const reciterIdRef = useRef(settings.reciterId);

  currentAyahRef.current = currentAyah;
  queueRef.current = queue;
  repeatRef.current = repeatSettings;
  repeatIterationRef.current = currentRepeatIteration;
  speedRef.current = settings.playbackSpeed;
  reciterIdRef.current = settings.reciterId;

  useEffect(() => {
    storageService.saveRepeatSettings(repeatSettings);
  }, [repeatSettings]);

  const loadAndPlayAyah = useCallback(
    (ayah: AyahData, nextQueue?: AyahData[]) => {
      const audio = audioRef.current;
      if (!audio) return;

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
    [updateProgress],
  );

  // Apply speed dynamically
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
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

    const wasPlaying = !audio.paused;
    const urls = buildAyahAudioUrls(
      settings.reciterId,
      ayah.surahNumber,
      ayah.numberInSurah,
      ayah.number,
    );
    fallbackAttemptedRef.current = false;
    fallbackUrlRef.current = urls.fallback;
    audio.src = urls.primary;
    audio.playbackRate = speedRef.current;
    if (wasPlaying) {
      setIsBuffering(true);
      void audio.play().catch(() => {
        setIsPlaying(false);
        setIsBuffering(false);
      });
    }
  }, [settings.reciterId]);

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
        setIsPlaying(false);
        return;
      }

      try {
        setIsBuffering(true);
        const nextSurahCollection = await fetchCollection('surah', targetSurah);
        if (nextSurahCollection.ayahs.length === 0) {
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
        setAudioError('تعذر تحميل السورة التالية للتشغيل التلقائي.');
        setIsPlaying(false);
        setIsBuffering(false);
      }
    },
    [loadAndPlayAyah],
  );

  // Initialize persistent HTMLAudioElement once
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const handlePlay = () => {
      setIsPlaying(true);
      audio.playbackRate = speedRef.current;
    };
    const handlePause = () => setIsPlaying(false);
    const handleWaiting = () => setIsBuffering(true);
    const handleCanPlay = () => {
      setIsBuffering(false);
      audio.playbackRate = speedRef.current;
    };
    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      audio.playbackRate = speedRef.current;
    };

    const handleEnded = () => {
      const active = currentAyahRef.current;
      const repeat = repeatRef.current;
      const iter = repeatIterationRef.current;

      if (!active) return;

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
          // Completed range cycles
          repeatIterationRef.current = 1;
          setCurrentRepeatIteration(1);
          setIsPlaying(false);
          return;
        }
      }

      void advanceToAdjacentAyah(1);
    };

    const handleError = () => {
      if (!fallbackAttemptedRef.current && fallbackUrlRef.current) {
        fallbackAttemptedRef.current = true;
        audio.src = fallbackUrlRef.current;
        audio.playbackRate = speedRef.current;
        void audio.play().catch(() => {
          setAudioError('تعذر تشغيل ملف التلاوة لهذه الآية.');
          setIsPlaying(false);
          setIsBuffering(false);
        });
        return;
      }
      setAudioError('تعذر تشغيل ملف التلاوة لهذه الآية. تحقق من الاتصال.');
      setIsPlaying(false);
      setIsBuffering(false);
    };

    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.src = '';
    };
  }, [advanceToAdjacentAyah, loadAndPlayAyah]);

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
      setAudioError(null);
      audio.playbackRate = speedRef.current;
      void audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, []);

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
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentAyah(null);
    currentAyahRef.current = null;
    setCurrentRepeatIteration(1);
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
        playAyah,
        togglePlayAyah,
        togglePlayPause,
        playNext,
        playPrevious,
        seekTo,
        updateRepeatSettings,
        startRangePlayback,
        stopPlayback,
        registerSurahChangeCallback,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
}
