import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Maximize2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Settings,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { getReciterById } from '../../data/reciters';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { useSettings } from '../../hooks/useSettings';
import type { AyahData, PlaybackSpeed } from '../../types/quran';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { formatDuration } from '../../utils/formatTime';
import { AudioSettingsModal } from './AudioSettingsModal';
import { ReciterPickerModal } from './ReciterPickerModal';
import { RepeatModal } from './RepeatModal';

const SPEED_OPTIONS: readonly PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

interface AudioPlayerBarProps {
  fallbackFirstAyah?: AyahData;
  fallbackQueue?: AyahData[];
  onNavigateToCurrentAyah: (surahNumber: number, ayahNumber: number) => void;
}

export function AudioPlayerBar({
  fallbackFirstAyah,
  fallbackQueue,
  onNavigateToCurrentAyah,
}: AudioPlayerBarProps) {
  const { settings, setReciterId, setPlaybackSpeed, toggleAudioBarCollapsed } = useSettings();
  const {
    currentAyah,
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
    togglePlayPause,
    playNext,
    playPrevious,
    seekTo,
    stopPlayback,
    resumeAfterInterruption,
    dismissResilienceNotice,
    clearWakeLockNotice,
  } = useAudioPlayer();

  const [repeatModalOpen, setRepeatModalOpen] = useState(false);
  const [reciterModalOpen, setReciterModalOpen] = useState(false);
  const [audioSettingsOpen, setAudioSettingsOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const miniPillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = settings.audioBarCollapsed ? miniPillRef.current : barRef.current;
    if (!el) return;
    const syncHeight = () => {
      document.documentElement.style.setProperty(
        '--audio-bar-height',
        `${Math.ceil(el.getBoundingClientRect().height)}px`,
      );
    };
    syncHeight();
    if (typeof ResizeObserver === 'undefined') {
      return () => {
        document.documentElement.style.setProperty('--audio-bar-height', '0px');
      };
    }
    const observer = new ResizeObserver(syncHeight);
    observer.observe(el);
    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty('--audio-bar-height', '0px');
    };
  }, [settings.audioBarCollapsed]);

  const activeReciter = getReciterById(settings.reciterId);

  const handlePrimaryPlay = () => {
    if (currentAyah) {
      togglePlayPause();
      return;
    }
    if (fallbackFirstAyah) {
      playAyah(fallbackFirstAyah, fallbackQueue);
    }
  };

  const progressRatio = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const repeatBadgeText = (() => {
    if (repeatSettings.mode === 'single') {
      return repeatSettings.singleCount === 'infinite'
        ? 'تكرار الآية ∞'
        : `آية ${toArabicDigits(currentRepeatIteration)}/${toArabicDigits(repeatSettings.singleCount)}`;
    }
    if (repeatSettings.mode === 'range') {
      const rangeLabel = `${toArabicDigits(repeatSettings.rangeStart)}-${toArabicDigits(repeatSettings.rangeEnd)}`;
      return repeatSettings.rangeCycles === 'infinite'
        ? `نطاق ${rangeLabel} ∞`
        : `نطاق ${rangeLabel} (${toArabicDigits(currentRepeatIteration)}/${toArabicDigits(repeatSettings.rangeCycles)})`;
    }
    return null;
  })();

  return (
    <>
      {settings.audioBarCollapsed ? (
        <div
          ref={miniPillRef}
          role="region"
          aria-label="المشغل الصوتي المصغر للقرآن الكريم"
          style={{
            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)',
          }}
          className="fixed end-3 z-40 flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 px-2.5 py-1.5 shadow-lg backdrop-blur-md"
        >
          <button
            type="button"
            onClick={handlePrimaryPlay}
            disabled={!currentAyah && !fallbackFirstAyah}
            aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-xs hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 transition-colors cursor-pointer"
          >
            {isBuffering ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 translate-x-[-1px]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (currentAyah) {
                onNavigateToCurrentAyah(currentAyah.surahNumber, currentAyah.numberInSurah);
              } else {
                toggleAudioBarCollapsed();
              }
            }}
            className="min-w-0 max-w-[180px] sm:max-w-[230px] text-start cursor-pointer"
            title={
              currentAyah
                ? `${currentAyah.surahName} — آية ${toArabicDigits(currentAyah.numberInSurah)} (${activeReciter.name})`
                : activeReciter.name
            }
          >
            <p className="truncate text-xs font-bold text-[var(--text-primary)]">
              {currentAyah
                ? `${currentAyah.surahName} • آية ${toArabicDigits(currentAyah.numberInSurah)}`
                : activeReciter.name}
            </p>
            {currentAyah && (
              <p className="truncate text-[10px] text-[var(--text-secondary)]">
                {activeReciter.name}
              </p>
            )}
          </button>

          <button
            type="button"
            onClick={toggleAudioBarCollapsed}
            aria-label="توسيع المشغل الصوتي"
            title="توسيع المشغل الصوتي"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/45 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          ref={barRef}
          role="region"
          aria-label="المشغل الصوتي للقرآن الكريم"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-[0_-8px_24px_-12px_rgba(0,0,0,0.18)]"
        >
        {/* Concise Background/WakeLock/Retry Status Banner */}
        {(resilienceNotice || wakeLockNotice) && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/90 px-3 py-1.5 text-xs">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {isRetrying ? (
                  <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-[var(--accent-primary)]" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]" />
                )}
                <span className="truncate font-medium text-[var(--text-primary)]">
                  {resilienceNotice ?? wakeLockNotice}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {systemPaused && currentAyah && (
                  <button
                    type="button"
                    onClick={resumeAfterInterruption}
                    className="rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
                  >
                    استئناف التلاوة
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (resilienceNotice) dismissResilienceNotice();
                    if (wakeLockNotice) clearWakeLockNotice();
                  }}
                  aria-label="إخفاء التنبيه"
                  className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Interactive Seekbar with generous touch hit area */}
        <div className="relative h-1.5 w-full bg-[var(--bg-elevated)]">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-100"
            style={{ width: `${progressRatio}%` }}
          />
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            disabled={!currentAyah || duration <= 0}
            onChange={(e) => seekTo(Number(e.target.value))}
            aria-label="شريط التقدم الصوتي"
            className="absolute inset-x-0 -top-2.5 h-6 w-full cursor-pointer opacity-0 disabled:cursor-default"
          />
        </div>

        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2.5 sm:px-5">
          {/* Current Ayah Info */}
          <div className="flex items-center gap-2.5 min-w-[150px] flex-1 overflow-hidden sm:flex-initial sm:min-w-52">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
              <Volume2 className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              {currentAyah ? (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateToCurrentAyah(currentAyah.surahNumber, currentAyah.numberInSurah)
                  }
                  className="block w-full text-start hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  <p className="text-xs sm:text-sm font-bold truncate">
                    {currentAyah.surahName} — آية {toArabicDigits(currentAyah.numberInSurah)}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] tabular-nums truncate">
                    {formatDuration(currentTime)} / {formatDuration(duration)}
                  </p>
                </button>
              ) : (
                <div>
                  <p className="text-xs sm:text-sm font-semibold truncate">جاهز للتلاوة</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    اضغط تشغيل لبدء الاستماع
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Primary Transport Controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => void playPrevious()}
              disabled={!currentAyah}
              aria-label="الآية السابقة"
              title="الآية السابقة"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handlePrimaryPlay}
              disabled={!currentAyah && !fallbackFirstAyah}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-sm hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {isBuffering ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 translate-x-[-1px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void playNext()}
              disabled={!currentAyah}
              aria-label="الآية التالية"
              title="الآية التالية"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <SkipBack className="h-4 w-4" />
            </button>
          </div>

          {/* Reciter Picker Button, Speed, Repeat, Background/WakeLock Settings & Close */}
          <div className="flex w-full sm:w-auto items-center gap-1.5 sm:gap-2 flex-nowrap sm:flex-wrap justify-between sm:justify-end">
            <button
              type="button"
              onClick={() => setReciterModalOpen(true)}
              aria-label={`اختيار القارئ: ${activeReciter.name} (${activeReciter.style})`}
              className="inline-flex min-h-[40px] flex-1 sm:flex-initial items-center gap-2 min-w-0 max-w-none sm:max-w-60 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-start hover:border-[var(--accent-primary)]/45 transition-colors cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {activeReciter.name}
                </p>
                <p className="text-[10px] text-[var(--text-secondary)] truncate">
                  {activeReciter.style}
                </p>
              </div>
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
            </button>

            <select
              aria-label="سرعة التشغيل"
              value={settings.playbackSpeed}
              onChange={(e) => setPlaybackSpeed(Number(e.target.value) as PlaybackSpeed)}
              className="min-h-[40px] shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1.5 text-xs font-semibold tabular-nums focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
            >
              {SPEED_OPTIONS.map((speed) => (
                <option key={speed} value={speed}>
                  {speed}x
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setRepeatModalOpen(true)}
              aria-label="إعدادات التكرار للحفظ"
              title="وضع التكرار للحفظ"
              className={`inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                repeatSettings.mode !== 'none'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Repeat className="h-4 w-4" />
              <span className="hidden md:inline">{repeatBadgeText ?? 'تكرار'}</span>
            </button>

            <button
              type="button"
              onClick={() => setAudioSettingsOpen(true)}
              aria-label="إعدادات الصوت والخلفية والشاشة"
              title="إعدادات التشغيل في الخلفية وإبقاء الشاشة مضاءة"
              className={`relative inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border p-2 text-xs font-semibold transition-colors cursor-pointer ${
                wakeLockStatus === 'active' || settings.wakeLockMode !== 'off'
                  ? 'border-[var(--accent-gold)]/50 bg-[var(--accent-gold)]/12 text-[var(--accent-gold)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Settings className="h-4 w-4" />
              {wakeLockStatus === 'active' && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -end-0.5 h-2 w-2 rounded-full bg-emerald-500"
                />
              )}
            </button>

            {currentAyah && (
              <button
                type="button"
                onClick={stopPlayback}
                aria-label="إيقاف وإغلاق التلاوة الحالية"
                title="إيقاف"
                className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={toggleAudioBarCollapsed}
              aria-label="تصغير المشغل الصوتي"
              title="تصغير المشغل الصوتي إلى كبسولة عائمة"
              className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/45 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        {audioError && !resilienceNotice && (
          <div className="border-t border-rose-500/20 bg-rose-500/10 px-4 py-1 text-center text-xs font-medium text-rose-700 dark:text-rose-300">
            {audioError}
          </div>
        )}
      </div>
      )}

      <ReciterPickerModal
        isOpen={reciterModalOpen}
        selectedReciterId={settings.reciterId}
        onSelectReciter={setReciterId}
        onClose={() => setReciterModalOpen(false)}
      />

      <RepeatModal
        isOpen={repeatModalOpen}
        fallbackSurahNumber={fallbackFirstAyah?.surahNumber}
        onClose={() => setRepeatModalOpen(false)}
      />

      <AudioSettingsModal
        isOpen={audioSettingsOpen}
        onClose={() => setAudioSettingsOpen(false)}
      />
    </>
  );
}
