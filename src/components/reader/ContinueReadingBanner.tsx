import { ArrowLeft, BookmarkCheck } from 'lucide-react';
import { useBookmarks } from '../../hooks/useBookmarks';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface ContinueReadingBannerProps {
  onContinue: (surahNumber: number, ayahNumber: number) => void;
}

export function ContinueReadingBanner({ onContinue }: ContinueReadingBannerProps) {
  const { readingProgress } = useBookmarks();

  if (!readingProgress) {
    return null;
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent-primary)]/25 bg-[var(--bg-surface)] px-4 py-3.5 shadow-xs">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
          <BookmarkCheck className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">آخر موضع قراءة محفوظ</p>
          <p className="text-sm font-bold">
            {readingProgress.surahName} — الآية {toArabicDigits(readingProgress.ayahNumber)}{' '}
            <span className="font-normal text-xs text-[var(--text-secondary)]">
              (صفحة {toArabicDigits(readingProgress.pageNumber)})
            </span>
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onContinue(readingProgress.surahNumber, readingProgress.ayahNumber)}
        className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
      >
        <span>متابعة القراءة من حيث توقفت</span>
        <ArrowLeft className="h-4 w-4" />
      </button>
    </div>
  );
}
