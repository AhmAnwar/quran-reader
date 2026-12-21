import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpenText, Languages, X } from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import { fetchAyahTafsir } from '../../services/quranApi';
import type { AyahData, TafsirResult } from '../../types/quran';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { ErrorState } from '../common/ErrorState';
import { TafsirSkeleton } from '../common/Skeletons';

interface TafsirDrawerProps {
  ayah: AyahData | null;
  onClose: () => void;
}

export function TafsirDrawer({ ayah, onClose }: TafsirDrawerProps) {
  const { settings, setShowTranslationInTafsir } = useSettings();
  const [source, setSource] = useState<'muyassar' | 'jalalayn'>('muyassar');
  const [data, setData] = useState<TafsirResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

  const retry = useCallback(() => setReloadToken((prev) => prev + 1), []);

  useEffect(() => {
    if (!ayah) return;
    let active = true;
    setLoading(true);
    setError(null);

    fetchAyahTafsir(ayah.surahNumber, ayah.numberInSurah)
      .then((res) => {
        if (!active) return;
        setData(res);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'تعذر تحميل التفسير حاليًا.',
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ayah, reloadToken]);

  useEffect(() => {
    if (!ayah) return;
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
  }, [ayah, onClose]);

  if (!ayah) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="tafsir-drawer-title"
    >
      <aside
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        className="flex h-dvh w-full max-w-lg flex-col border-s border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <BookOpenText className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 id="tafsir-drawer-title" className="text-base font-bold">
                التفسير والترجمة
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {ayah.surahName} — الآية {toArabicDigits(ayah.numberInSurah)}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق التفسير"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {loading && <TafsirSkeleton />}

          {!loading && error && <ErrorState message={error} onRetry={retry} />}

          {!loading && !error && data && (
            <>
              <div className="rounded-2xl border border-[var(--accent-gold)]/35 bg-[var(--bg-elevated)]/60 p-4">
                <p className="font-quran text-xl sm:text-2xl leading-[2.4] text-[var(--text-primary)]">
                  {data.ayahText}
                  <span className="ayah-marker">{toArabicDigits(data.ayahNumber)}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
                  <button
                    type="button"
                    onClick={() => setSource('muyassar')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      source === 'muyassar'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    التفسير الميسر
                  </button>
                  <button
                    type="button"
                    onClick={() => setSource('jalalayn')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      source === 'jalalayn'
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    تفسير الجلالين
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowTranslationInTafsir(!settings.showTranslationInTafsir)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    settings.showTranslationInTafsir
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  <Languages className="h-3.5 w-3.5" />
                  <span>ترجمة إنجليزية</span>
                </button>
              </div>

              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4">
                <h3 className="text-xs font-bold text-[var(--accent-primary)] mb-2">
                  {source === 'muyassar' ? 'التفسير الميسر' : 'تفسير الجلالين'}
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-[var(--text-primary)]">
                  {source === 'muyassar' ? data.muyassar : data.jalalayn}
                </p>
              </section>

              {settings.showTranslationInTafsir && data.englishTranslation && (
                <section
                  dir="ltr"
                  lang="en"
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4 text-left"
                >
                  <h3 className="text-xs font-bold text-[var(--accent-gold-text)] mb-2">
                    Sahih International (English)
                  </h3>
                  <p className="text-sm leading-relaxed text-[var(--text-primary)]">
                    {data.englishTranslation}
                  </p>
                </section>
              )}
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
