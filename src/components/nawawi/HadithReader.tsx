import { useState } from 'react';
import {
  ArrowLeft,
  BookCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ListChecks,
  Minus,
  Plus,
  Share2,
  UserCheck,
} from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import { TOTAL_NAWAWI_HADITHS } from '../../services/nawawiService';
import type { NawawiHadith } from '../../types/nawawi';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface HadithReaderProps {
  hadith: NawawiHadith;
  onSelectHadith: (number: number) => void;
  onShare: (hadith: NawawiHadith) => void;
}

export function HadithReader({ hadith, onSelectHadith, onShare }: HadithReaderProps) {
  const { settings, increaseFontSize, decreaseFontSize } = useSettings();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const formatted = `الحديث ${toArabicDigits(hadith.number)}: ${hadith.title}\n${hadith.arabicText}\n[${hadith.sourceOrGrade}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar & Prev/Next controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-xs">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--accent-primary)]">
            الأربعون النووية • الحديث {toArabicDigits(hadith.number)} من{' '}
            {toArabicDigits(TOTAL_NAWAWI_HADITHS)}
          </p>
          <h2 className="text-base sm:text-lg font-bold truncate">{hadith.title}</h2>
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
            disabled={hadith.number <= 1}
            onClick={() => onSelectHadith(hadith.number - 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="h-4 w-4" />
            <span className="hidden sm:inline">الحديث السابق</span>
          </button>

          <button
            type="button"
            disabled={hadith.number >= TOTAL_NAWAWI_HADITHS}
            onClick={() => onSelectHadith(hadith.number + 1)}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <span className="hidden sm:inline">الحديث التالي</span>
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Hadith Main Card */}
      <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-gold)]/35 bg-[var(--bg-elevated)] px-3.5 py-1 text-xs font-bold text-[var(--accent-gold)]">
            <span>الحديث {toArabicDigits(hadith.number)}</span>
            <span>•</span>
            <span>{hadith.title}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>نسخ الحديث</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onShare(hadith)}
              aria-label="مشاركة الحديث"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>مشاركة</span>
            </button>
          </div>
        </div>

        <p
          className="font-quran text-right text-[var(--text-primary)] leading-[2.25] select-text"
          style={{ fontSize: `${settings.fontSize}px` }}
        >
          {hadith.arabicText}
        </p>

        {/* Narrator & Source/Grade metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5">
            <UserCheck className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">الراوي</p>
              <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                {hadith.narrator}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5">
            <BookCheck className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-gold)]" />
            <div>
              <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                المصدر / الدرجة
              </p>
              <p className="text-sm font-bold text-[var(--text-primary)] mt-0.5">
                {hadith.sourceOrGrade}
              </p>
            </div>
          </div>
        </div>
      </article>

      {/* Word Meanings Section */}
      <section
        aria-labelledby="word-meanings-heading"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-xs"
      >
        <div className="flex items-center gap-2 mb-4 pb-2.5 border-b border-[var(--border-subtle)]/70">
          <ListChecks className="h-5 w-5 text-[var(--accent-primary)]" />
          <h3 id="word-meanings-heading" className="text-base font-bold">
            معاني الكلمات
          </h3>
          <span className="ms-auto rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
            {toArabicDigits(hadith.wordMeanings.length)} مفردة
          </span>
        </div>

        <ul className="divide-y divide-[var(--border-subtle)]/60">
          {hadith.wordMeanings.map((item, idx) => (
            <li
              key={`${hadith.number}-${idx}`}
              className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3"
            >
              <span className="inline-flex items-center gap-2 shrink-0 font-bold text-sm sm:text-base text-[var(--accent-primary)]">
                <span>{item.term}</span>
                <ArrowLeft className="h-3.5 w-3.5 text-[var(--accent-gold)] shrink-0" />
              </span>
              <span className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                {item.meaning}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Bottom Prev/Next Navigation */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          disabled={hadith.number <= 1}
          onClick={() => {
            onSelectHadith(hadith.number - 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronRight className="h-4 w-4" />
          <span>الحديث السابق</span>
        </button>

        <button
          type="button"
          disabled={hadith.number >= TOTAL_NAWAWI_HADITHS}
          onClick={() => {
            onSelectHadith(hadith.number + 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <span>الحديث التالي</span>
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
