import { useEffect, useRef } from 'react';
import { ArrowLeft, Bookmark, Trash2, X } from 'lucide-react';
import { useBookmarks } from '../../hooks/useBookmarks';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface BookmarksDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectAyah: (surahNumber: number, ayahNumber: number) => void;
}

export function BookmarksDrawer({
  isOpen,
  onClose,
  onSelectAyah,
}: BookmarksDrawerProps) {
  const { bookmarks, removeBookmark } = useBookmarks();
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    prevFocusedRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      prevFocusedRef.current?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="bookmarks-drawer-title"
    >
      <aside
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        className="flex h-dvh w-full max-w-md flex-col border-s border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[var(--accent-gold)] fill-current" />
            <div>
              <h2 id="bookmarks-drawer-title" className="text-base font-bold">
                الآيات المفضلة
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {toArabicDigits(bookmarks.length)} آية محفوظة
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق المفضلة"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {bookmarks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                <Bookmark className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold mb-1">لا توجد آيات محفوظة بعد</p>
              <p className="text-xs text-[var(--text-secondary)] max-w-xs">
                اضغط على أيقونة المفضلة في أي آية لحفظها هنا والعودة إليها سريعًا.
              </p>
            </div>
          ) : (
            bookmarks.map((item) => (
              <div
                key={item.key}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--accent-primary)]">
                    {item.surahName} — آية {toArabicDigits(item.ayahNumber)}
                  </span>

                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-[var(--text-secondary)] me-1">
                      ص {toArabicDigits(item.pageNumber)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeBookmark(item.key)}
                      aria-label={`إزالة ${item.surahName} آية ${item.ayahNumber} من المفضلة`}
                      className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="font-quran text-lg leading-[2.3] line-clamp-2 text-[var(--text-primary)]">
                  {item.textPreview}
                </p>

                <button
                  type="button"
                  onClick={() => {
                    onSelectAyah(item.surahNumber, item.ayahNumber);
                    onClose();
                  }}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  <span>الانتقال إلى الآية</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
