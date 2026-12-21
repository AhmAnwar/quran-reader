import { useEffect, useRef } from 'react';
import { History, Info, X } from 'lucide-react';
import { ASBAB_SOURCE_TITLE, getAsbabForAyah } from '../../services/asbabService';
import { stripLeadingBismillah } from '../../services/quranApi';
import type { AyahData } from '../../types/quran';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface AsbabModalProps {
  ayah: AyahData | null;
  onClose: () => void;
}

export function AsbabModal({ ayah, onClose }: AsbabModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const prevFocusedRef = useRef<HTMLElement | null>(null);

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

  const entries = getAsbabForAyah(ayah.surahNumber, ayah.numberInSurah);
  const cleanText = stripLeadingBismillah(ayah.text, ayah.surahNumber, ayah.numberInSurah);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="asbab-modal-title"
    >
      <div
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
        className="flex max-h-[90dvh] sm:max-h-[86dvh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[var(--accent-gold)]" />
            <div>
              <h2 id="asbab-modal-title" className="text-base font-bold">
                سبب النزول الموثق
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
            aria-label="إغلاق نافذة سبب النزول"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="rounded-2xl border border-[var(--accent-gold)]/35 bg-[var(--bg-elevated)]/60 p-4">
            <p className="font-quran text-xl sm:text-2xl leading-[2.4] text-[var(--text-primary)]">
              {cleanText}
              <span className="ayah-marker">{toArabicDigits(ayah.numberInSurah)}</span>
            </p>
          </div>

          {entries.length === 0 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-sm text-[var(--text-secondary)]">
              <Info className="h-5 w-5 shrink-0 text-[var(--accent-primary)] mt-0.5" />
              <p>لا يوجد سبب نزول مسجل لهذه الآية في المصدر المعتمد.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {entries.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 space-y-3"
                >
                  {entry.ayahs.length > 1 && (
                    <p className="text-xs font-semibold text-[var(--accent-primary)]">
                      يتعلق بالآيات:{' '}
                      {entry.ayahs.map((a) => toArabicDigits(a)).join('، ')}
                    </p>
                  )}

                  {entry.occasions.map((text, idx) => (
                    <div
                      key={`${entry.id}-${idx}`}
                      className="space-y-2 border-b last:border-b-0 border-[var(--border-subtle)]/60 pb-3 last:pb-0"
                    >
                      {entry.occasions.length > 1 && (
                        <span className="inline-block rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-gold-text)]">
                          الرواية {toArabicDigits(idx + 1)}
                        </span>
                      )}
                      <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line text-[var(--text-primary)]">
                        {text}
                      </p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[var(--text-secondary)] border-t border-[var(--border-subtle)]/70 pt-3">
            المصدر: {ASBAB_SOURCE_TITLE}
          </p>
        </div>
      </div>
    </div>
  );
}
