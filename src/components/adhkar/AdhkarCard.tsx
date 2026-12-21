import { useState } from 'react';
import { BookOpenCheck, Check, Copy, Repeat, Share2 } from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import type { AdhkarItem } from '../../types/adhkar';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface AdhkarCardProps {
  item: AdhkarItem;
  indexInView: number;
  showCategoryBadge?: boolean;
  onShare: (item: AdhkarItem) => void;
}

export function AdhkarCard({
  item,
  indexInView,
  showCategoryBadge = false,
  onShare,
}: AdhkarCardProps) {
  const { settings } = useSettings();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const parts = [
      item.text,
      `التكرار: ${item.repeatLabel}`,
      item.sourceOrVirtue ? `المصدر/الفضل: ${item.sourceOrVirtue}` : '',
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(parts.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <article className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6 shadow-xs space-y-4">
      {/* Header metadata & repeat count */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-[var(--bg-elevated)] px-2 text-xs font-bold text-[var(--accent-primary)]">
            {toArabicDigits(indexInView)}
          </span>

          {showCategoryBadge && (
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)]">
              {item.categoryName}
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/12 px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
            <Repeat className="h-3.5 w-3.5" />
            <span>{item.repeatLabel}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopy}
            aria-label="نسخ الذكر"
            className="inline-flex min-h-[36px] sm:min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>تم النسخ</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>نسخ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onShare(item)}
            aria-label="مشاركة الذكر"
            className="inline-flex min-h-[36px] sm:min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>مشاركة</span>
          </button>
        </div>
      </div>

      {/* Vocalized Dhikr Text */}
      <p
        className="font-quran text-right text-[var(--text-primary)] leading-[2.2] select-text"
        style={{ fontSize: `${settings.fontSize}px` }}
      >
        {item.text}
      </p>

      {/* Source / Short Virtue */}
      {item.sourceOrVirtue && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)]/80 bg-[var(--bg-canvas)]/70 px-3.5 py-2.5">
          <BookOpenCheck className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-gold)]" />
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            {item.sourceOrVirtue}
          </p>
        </div>
      )}
    </article>
  );
}
