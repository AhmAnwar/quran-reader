import { useEffect, useRef, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import { useSearchIndex } from '../../hooks/useSearchIndex';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { ErrorState } from '../common/ErrorState';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAyah: (surahNumber: number, ayahNumber: number) => void;
}

export function SearchModal({ isOpen, onClose, onSelectAyah }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 220);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  const {
    indexReady,
    loading,
    error,
    retry,
    groupedResults,
    totalMatches,
    truncated,
  } = useSearchIndex(isOpen, debouncedQuery);

  useEffect(() => {
    if (!isOpen) return;
    prevFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      prevFocusedRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = debouncedQuery.trim();

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-modal-title"
    >
      <div
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        className="mt-2 sm:mt-4 flex max-h-[90dvh] sm:max-h-[86dvh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 id="search-modal-title" className="text-base font-bold">
              البحث الذكي في القرآن الكريم
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="اكتب كلمة أو جملة قرآنية (بالتشكيل أو بدون تشكيل، مثل: الرحمن / الحمد لله)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 ps-10 pe-9 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح البحث"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center absolute end-1.5 top-1/2 -translate-y-1/2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
            يدعم البحث التطبيع التلقائي للنص العربي (توحيد الهمزات والألف وإزالة التشكيل).
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center gap-3">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-primary)]" />
              <p className="text-sm font-medium">جاري تجهيز فهرس البحث القرآني...</p>
              <p className="text-xs text-[var(--text-secondary)]">
                يُحفظ الفهرس محليًا لتسريع البحث في المرات القادمة
              </p>
            </div>
          )}

          {!loading && error && (
            <ErrorState message={error} onRetry={retry} />
          )}

          {!loading && !error && indexReady && trimmed.length < 2 && (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              أدخل حرفين على الأقل للبحث في آيات القرآن الكريم.
            </div>
          )}

          {!loading && !error && indexReady && trimmed.length >= 2 && totalMatches === 0 && (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              لم يتم العثور على آيات مطابقة لعبارة «{trimmed}».
            </div>
          )}

          {!loading && !error && totalMatches > 0 && (
            <>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  عدد النتائج: <strong className="text-[var(--text-primary)]">{toArabicDigits(totalMatches)}</strong> آية في{' '}
                  <strong className="text-[var(--text-primary)]">{toArabicDigits(groupedResults.length)}</strong> سورة
                </span>
                {truncated && (
                  <span>عرض أول {toArabicDigits(120)} نتيجة</span>
                )}
              </div>

              <div className="space-y-4">
                {groupedResults.map((group) => (
                  <section
                    key={group.surahNumber}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 overflow-hidden"
                  >
                    <header className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-2">
                      <h3 className="text-xs font-bold text-[var(--accent-primary)]">
                        {group.surahName}
                      </h3>
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        {toArabicDigits(group.matches.length)} نتيجة
                      </span>
                    </header>

                    <div className="divide-y divide-[var(--border-subtle)]/60">
                      {group.matches.map(({ entry }) => (
                        <button
                          key={entry.key}
                          type="button"
                          onClick={() => {
                            onSelectAyah(entry.surahNumber, entry.ayahNumber);
                            onClose();
                          }}
                          className="w-full p-3.5 text-start hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer"
                        >
                          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                            <span className="font-semibold text-[var(--accent-primary)]">
                              الآية {toArabicDigits(entry.ayahNumber)}
                            </span>
                            <span>صفحة {toArabicDigits(entry.pageNumber)}</span>
                          </div>
                          <p className="font-quran text-lg leading-[2.3] text-[var(--text-primary)]">
                            {entry.uthmaniText}
                          </p>
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
