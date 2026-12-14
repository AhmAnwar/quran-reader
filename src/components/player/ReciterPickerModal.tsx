import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Mic2, Search, Star, X } from 'lucide-react';
import {
  ALPHABETICAL_RECITERS,
  FEATURED_RECITERS,
  RECITERS,
  STYLES_LIST,
} from '../../data/reciters';
import type { RecitationStyle, Reciter } from '../../types/quran';
import { normalizeArabic } from '../../utils/arabicNormalize';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface ReciterPickerModalProps {
  isOpen: boolean;
  selectedReciterId: string;
  onSelectReciter: (reciterId: string) => void;
  onClose: () => void;
}

type StyleFilter = 'all' | RecitationStyle;

export function ReciterPickerModal({
  isOpen,
  selectedReciterId,
  onSelectReciter,
  onClose,
}: ReciterPickerModalProps) {
  const [query, setQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState<StyleFilter>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const normalizedQuery = normalizeArabic(query);

  const matchesFilters = useMemo(() => {
    return (reciter: Reciter) => {
      if (styleFilter !== 'all' && reciter.recitationStyle !== styleFilter) return false;
      if (!normalizedQuery) return true;
      return (
        normalizeArabic(reciter.name).includes(normalizedQuery) ||
        normalizeArabic(reciter.recitationStyle).includes(normalizedQuery)
      );
    };
  }, [styleFilter, normalizedQuery]);

  const filteredFeatured = useMemo(
    () => FEATURED_RECITERS.filter(matchesFilters),
    [matchesFilters],
  );

  const filteredAlphabetical = useMemo(
    () => ALPHABETICAL_RECITERS.filter(matchesFilters),
    [matchesFilters],
  );

  if (!isOpen) return null;

  const renderReciterButton = (reciter: Reciter, keyPrefix: string) => {
    const isSelected = reciter.id === selectedReciterId;
    return (
      <button
        key={`${keyPrefix}-${reciter.id}`}
        type="button"
        onClick={() => {
          onSelectReciter(reciter.id);
          onClose();
        }}
        className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-start transition-colors cursor-pointer ${
          isSelected
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 shadow-xs'
            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:border-[var(--accent-primary)]/40 hover:bg-[var(--bg-elevated)]/60'
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-[var(--text-primary)] truncate">
              {reciter.name}
            </p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-semibold text-[var(--accent-primary)]">
              {reciter.riwayah}
            </span>
            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 font-medium text-[var(--text-secondary)]">
              {reciter.recitationStyle}
            </span>
            <span className="text-[var(--text-secondary)] tabular-nums">
              {reciter.bitrateLabel}
            </span>
          </div>
        </div>

        {isSelected && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white">
            <Check className="h-4 w-4" />
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reciter-picker-title"
    >
      <div
        className="mt-3 flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Mic2 className="h-5 w-5 text-[var(--accent-primary)]" />
            <div>
              <h2 id="reciter-picker-title" className="text-base font-bold">
                اختيار القارئ
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                تلاوات مصحف المدينة آية بآية ({toArabicDigits(RECITERS.length)} قارئًا)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة القراء"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filters */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="البحث عن قارئ بالاسم"
              placeholder="ابحث باسم القارئ (مثل: المنشاوي / أحمد العجمي / الحصري)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 ps-10 pe-9 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح البحث"
                className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Fixed Madinah Mushaf Riwayah Badge (no alternate edition switching) */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent-primary)]/25 bg-[var(--bg-surface)] px-3 py-1.5 text-xs">
            <span className="font-semibold text-[var(--accent-primary)]">
              مصحف المدينة المنورة — برواية حفص عن عاصم
            </span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              متطابق آية بآية ({toArabicDigits(RECITERS.length)} تلاوة)
            </span>
          </div>

          {/* Style Filter */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="تصفية حسب نوع التلاوة">
            <span className="text-[11px] font-semibold text-[var(--text-secondary)] me-1">
              نوع التلاوة:
            </span>
            <button
              type="button"
              onClick={() => setStyleFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                styleFilter === 'all'
                  ? 'bg-[var(--accent-gold)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              الكل
            </button>
            {STYLES_LIST.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setStyleFilter(style)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                  styleFilter === style
                    ? 'bg-[var(--accent-gold)] text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* Reciters List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {filteredAlphabetical.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--text-secondary)]">
              لم يتم العثور على قارئ مطابق لمعايير البحث أو التصفية.
            </div>
          ) : (
            <>
              {filteredFeatured.length > 0 && (
                <section aria-labelledby="featured-reciters-heading" className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-gold)]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <h3 id="featured-reciters-heading">القراء البارزون والأكثر استماعًا</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredFeatured.map((r) => renderReciterButton(r, 'featured'))}
                  </div>
                </section>
              )}

              <section aria-labelledby="all-reciters-heading" className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 id="all-reciters-heading" className="text-xs font-bold text-[var(--text-secondary)]">
                    القائمة الكاملة (مرتبة أبجديًا)
                  </h3>
                  <span className="text-[11px] text-[var(--text-secondary)]">
                    {toArabicDigits(filteredAlphabetical.length)} قارئ
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredAlphabetical.map((r) => renderReciterButton(r, 'alpha'))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
