import { BookMarked } from 'lucide-react';
import type { WordMeaningPair } from '../../types/wordMeanings';

interface WordMeaningsPanelProps {
  words: WordMeaningPair[];
  sourceTitle: string;
}

/**
 * Displays structured Ayah word meanings (الكلمة ← معناها) cleanly underneath
 * the ayah text only when meanings are available for that ayah.
 */
export function WordMeaningsPanel({ words, sourceTitle }: WordMeaningsPanelProps) {
  if (words.length === 0) return null;

  return (
    <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
          <BookMarked className="h-3.5 w-3.5" />
          <span>معاني كلمات الآية</span>
        </div>
        <span className="text-[10px] text-[var(--text-secondary)]">{sourceTitle}</span>
      </div>

      <ul className="space-y-1.5">
        {words.map((item, idx) => (
          <li
            key={`${item.term}-${idx}`}
            className="flex flex-wrap items-baseline gap-1.5 rounded-lg bg-[var(--bg-surface)]/80 px-2.5 py-1.5 text-xs sm:text-sm"
          >
            <span className="font-bold text-[var(--accent-primary)]">{item.term}</span>
            <span aria-hidden="true" className="text-[var(--text-secondary)]">
              ←
            </span>
            <span className="text-[var(--text-primary)] leading-relaxed">{item.meaning}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
