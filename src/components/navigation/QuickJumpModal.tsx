import { useEffect, useState, type FormEvent } from 'react';
import { Compass, X } from 'lucide-react';
import { SURAH_META, TOTAL_PAGES, getSurahMeta } from '../../data/surahMeta';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface QuickJumpModalProps {
  isOpen: boolean;
  initialSurah?: number;
  initialPage?: number;
  onClose: () => void;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
  onJumpToPage: (pageNumber: number) => void;
}

export function QuickJumpModal({
  isOpen,
  initialSurah = 1,
  initialPage = 1,
  onClose,
  onJumpToAyah,
  onJumpToPage,
}: QuickJumpModalProps) {
  const [jumpType, setJumpType] = useState<'ayah' | 'page'>('ayah');
  const [surahNumber, setSurahNumber] = useState<number>(initialSurah);
  const [ayahNumber, setAyahNumber] = useState<string>('1');
  const [pageNumber, setPageNumber] = useState<string>(String(initialPage));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSurahNumber(initialSurah);
      setPageNumber(String(initialPage));
      setError(null);
    }
  }, [isOpen, initialSurah, initialPage]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedSurah = getSurahMeta(surahNumber) ?? SURAH_META[0];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (jumpType === 'ayah') {
      const ayah = Number(ayahNumber);
      if (!Number.isInteger(ayah) || ayah < 1 || ayah > selectedSurah.numberOfAyahs) {
        setError(
          `رقم الآية في ${selectedSurah.name} يجب أن يكون بين ١ و ${toArabicDigits(selectedSurah.numberOfAyahs)}.`,
        );
        return;
      }
      onJumpToAyah(selectedSurah.number, ayah);
      onClose();
      return;
    }

    const page = Number(pageNumber);
    if (!Number.isInteger(page) || page < 1 || page > TOTAL_PAGES) {
      setError(`رقم الصفحة يجب أن يكون بين ١ و ${toArabicDigits(TOTAL_PAGES)}.`);
      return;
    }
    onJumpToPage(page);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-jump-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 id="quick-jump-title" className="text-base font-bold">
              الانتقال السريع
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1 mb-4">
          <button
            type="button"
            onClick={() => {
              setJumpType('ayah');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              jumpType === 'ayah'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            سورة + آية
          </button>
          <button
            type="button"
            onClick={() => {
              setJumpType('page');
              setError(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
              jumpType === 'page'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            رقم الصفحة (١ - ٦٠٤)
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {jumpType === 'ayah' ? (
            <>
              <div>
                <label htmlFor="qj-surah" className="block text-xs font-semibold mb-1.5">
                  السورة
                </label>
                <select
                  id="qj-surah"
                  value={surahNumber}
                  onChange={(e) => {
                    setSurahNumber(Number(e.target.value));
                    setAyahNumber('1');
                    setError(null);
                  }}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  {SURAH_META.map((surah) => (
                    <option key={surah.number} value={surah.number}>
                      {toArabicDigits(surah.number)}. {surah.name} ({toArabicDigits(surah.numberOfAyahs)} آية)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="qj-ayah" className="block text-xs font-semibold mb-1.5">
                  رقم الآية (١ إلى {toArabicDigits(selectedSurah.numberOfAyahs)})
                </label>
                <input
                  id="qj-ayah"
                  type="number"
                  min={1}
                  max={selectedSurah.numberOfAyahs}
                  value={ayahNumber}
                  onChange={(e) => {
                    setAyahNumber(e.target.value);
                    setError(null);
                  }}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="qj-page" className="block text-xs font-semibold mb-1.5">
                رقم الصفحة (١ إلى ٦٠٤)
              </label>
              <input
                id="qj-page"
                type="number"
                min={1}
                max={TOTAL_PAGES}
                value={pageNumber}
                onChange={(e) => {
                  setPageNumber(e.target.value);
                  setError(null);
                }}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              انتقال الآن
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
