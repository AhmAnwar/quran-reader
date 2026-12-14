import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import { TOTAL_JUZS, TOTAL_PAGES, TOTAL_SURAHS } from '../../data/surahMeta';
import { useBookmarks } from '../../hooks/useBookmarks';
import { useSettings } from '../../hooks/useSettings';
import type { AyahData, BrowseMode, ReaderCollection } from '../../types/quran';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { ErrorState } from '../common/ErrorState';
import { ReaderSkeleton } from '../common/Skeletons';
import { AyahCard } from './AyahCard';
import { SurahHeader } from './SurahHeader';

interface QuranReaderProps {
  mode: BrowseMode;
  activeId: number;
  collection: ReaderCollection | null;
  loading: boolean;
  error: string | null;
  targetAyah: { surahNumber: number; ayahNumber: number } | null;
  playingAyahKey: string | null;
  isAudioPlaying: boolean;
  onRetry: () => void;
  onNavigateCollection: (mode: BrowseMode, id: number) => void;
  onPlayToggle: (ayah: AyahData, collectionAyahs: AyahData[]) => void;
  onOpenTafsir: (ayah: AyahData) => void;
  onShareAyah: (ayah: AyahData) => void;
}

export function QuranReader({
  mode,
  activeId,
  collection,
  loading,
  error,
  targetAyah,
  playingAyahKey,
  isAudioPlaying,
  onRetry,
  onNavigateCollection,
  onPlayToggle,
  onOpenTafsir,
  onShareAyah,
}: QuranReaderProps) {
  const { settings, increaseFontSize, decreaseFontSize } = useSettings();
  const { updateProgress } = useBookmarks();

  // Auto-scroll to active playing ayah or target jumped ayah
  useEffect(() => {
    if (loading || !collection) return;
    const keyToScroll =
      playingAyahKey ??
      (targetAyah ? `${targetAyah.surahNumber}:${targetAyah.ayahNumber}` : null);

    if (!keyToScroll) return;

    const timer = window.setTimeout(() => {
      const element = document.querySelector(`[data-ayah-key="${keyToScroll}"]`);
      if (element instanceof HTMLElement) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);

    return () => window.clearTimeout(timer);
  }, [loading, collection, playingAyahKey, targetAyah]);

  const maxId =
    mode === 'surah' ? TOTAL_SURAHS : mode === 'juz' ? TOTAL_JUZS : TOTAL_PAGES;

  const prevLabel =
    mode === 'surah'
      ? 'السورة السابقة'
      : mode === 'juz'
        ? 'الجزء السابق'
        : 'الصفحة السابقة';

  const nextLabel =
    mode === 'surah'
      ? 'السورة التالية'
      : mode === 'juz'
        ? 'الجزء التالي'
        : 'الصفحة التالية';

  if (loading) {
    return <ReaderSkeleton />;
  }

  if (error || !collection) {
    return (
      <ErrorState
        message={error ?? 'تعذر تحميل الآيات.'}
        onRetry={onRetry}
      />
    );
  }

  const handleSetProgress = (ayah: AyahData) => {
    updateProgress({
      surahNumber: ayah.surahNumber,
      surahName: ayah.surahName,
      ayahNumber: ayah.numberInSurah,
      pageNumber: ayah.page,
    });
  };

  return (
    <div className="space-y-4">
      {/* Reader summary & mobile font toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold">{collection.title}</h2>
          <p className="text-xs text-[var(--text-secondary)]">{collection.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex sm:hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1">
            <button
              type="button"
              onClick={decreaseFontSize}
              aria-label="تصغير حجم الخط"
              className="rounded-lg p-1 cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1 text-xs font-semibold">{toArabicDigits(settings.fontSize)}</span>
            <button
              type="button"
              onClick={increaseFontSize}
              aria-label="تكبير حجم الخط"
              className="rounded-lg p-1 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            disabled={activeId <= 1}
            onClick={() => onNavigateCollection(mode, activeId - 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
            <span className="hidden sm:inline">{prevLabel}</span>
          </button>

          <button
            type="button"
            disabled={activeId >= maxId}
            onClick={() => onNavigateCollection(mode, activeId + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <span className="hidden sm:inline">{nextLabel}</span>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Ayahs list */}
      <div className="space-y-3.5">
        {collection.ayahs.map((ayah, idx) => {
          const prevAyah = idx > 0 ? collection.ayahs[idx - 1] : null;
          const isNewSurahStart =
            mode === 'surah'
              ? idx === 0
              : ayah.numberInSurah === 1 && prevAyah?.surahNumber !== ayah.surahNumber;

          const ayahKey = `${ayah.surahNumber}:${ayah.numberInSurah}`;
          const isActive = playingAyahKey === ayahKey;
          const isHighlighted =
            targetAyah !== null &&
            targetAyah.surahNumber === ayah.surahNumber &&
            targetAyah.ayahNumber === ayah.numberInSurah;

          return (
            <div key={ayah.number}>
              {isNewSurahStart && <SurahHeader surahNumber={ayah.surahNumber} />}
              <AyahCard
                ayah={ayah}
                isActive={isActive}
                isPlaying={isActive && isAudioPlaying}
                isHighlighted={isHighlighted}
                onPlayToggle={(selected) => onPlayToggle(selected, collection.ayahs)}
                onOpenTafsir={onOpenTafsir}
                onSetProgress={handleSetProgress}
                onShare={onShareAyah}
              />
            </div>
          );
        })}
      </div>

      {/* Bottom collection pagination */}
      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          disabled={activeId <= 1}
          onClick={() => {
            onNavigateCollection(mode, activeId - 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-4 w-4" />
          <span>{prevLabel}</span>
        </button>

        <button
          type="button"
          disabled={activeId >= maxId}
          onClick={() => {
            onNavigateCollection(mode, activeId + 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <span>{nextLabel}</span>
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
