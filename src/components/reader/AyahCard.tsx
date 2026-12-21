import { useState, type CSSProperties } from 'react';
import {
  Bookmark,
  BookMarked,
  BookOpenText,
  Check,
  Copy,
  History,
  Pause,
  Play,
  Pin,
  Share2,
} from 'lucide-react';
import { useBookmarks } from '../../hooks/useBookmarks';
import { useSettings } from '../../hooks/useSettings';
import { hasAsbabForAyah } from '../../services/asbabService';
import { stripLeadingBismillah } from '../../services/quranApi';
import { THEMATIC_PALETTE } from '../../services/thematicService';
import type { AyahData } from '../../types/quran';
import type { ThematicSection } from '../../types/thematic';
import type { WordMeaningPair } from '../../types/wordMeanings';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { WordMeaningsPanel } from './WordMeaningsPanel';

interface AyahCardProps {
  ayah: AyahData;
  isActive: boolean;
  isPlaying: boolean;
  isHighlighted: boolean;
  wordMeanings: WordMeaningPair[] | null;
  wordMeaningsSource: string;
  thematicSection: ThematicSection | null;
  onPlayToggle: (ayah: AyahData) => void;
  onOpenTafsir: (ayah: AyahData) => void;
  onOpenAsbab: (ayah: AyahData) => void;
  onSetProgress: (ayah: AyahData) => void;
  onShare: (ayah: AyahData) => void;
}

export function AyahCard({
  ayah,
  isActive,
  isPlaying,
  isHighlighted,
  wordMeanings,
  wordMeaningsSource,
  thematicSection,
  onPlayToggle,
  onOpenTafsir,
  onOpenAsbab,
  onSetProgress,
  onShare,
}: AyahCardProps) {
  const { settings } = useSettings();
  const { isBookmarked, toggleBookmark, readingProgress } = useBookmarks();
  const [copied, setCopied] = useState(false);
  const [showWords, setShowWords] = useState(false);

  const bookmarked = isBookmarked(ayah.surahNumber, ayah.numberInSurah);
  const isSavedStop =
    readingProgress?.surahNumber === ayah.surahNumber &&
    readingProgress?.ayahNumber === ayah.numberInSurah;
  const hasAsbab = hasAsbabForAyah(ayah.surahNumber, ayah.numberInSurah);
  const hasWords = Boolean(wordMeanings && wordMeanings.length > 0);
  const isDark = settings.theme === 'dark';
  const thematicToken = thematicSection ? THEMATIC_PALETTE[thematicSection.colorKey] : null;

  const displayText = stripLeadingBismillah(
    ayah.text,
    ayah.surahNumber,
    ayah.numberInSurah,
  );

  const hasSajda = Boolean(ayah.sajda);

  const handleCopy = async () => {
    const formatted = `${displayText} ﴿${toArabicDigits(ayah.numberInSurah)}﴾ — [${ayah.surahName}: ${toArabicDigits(ayah.numberInSurah)}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const thematicCardStyle: CSSProperties | undefined =
    thematicToken && !isActive && !isHighlighted
      ? {
          backgroundColor: isDark ? thematicToken.darkBg : thematicToken.lightBg,
          borderColor: isDark ? thematicToken.darkBorder : thematicToken.lightBorder,
          borderInlineStartWidth: '4px',
        }
      : thematicToken
        ? {
            backgroundColor: isDark ? thematicToken.darkBg : thematicToken.lightBg,
            borderInlineStartWidth: '4px',
          }
        : undefined;

  return (
    <article
      id={`ayah-${ayah.surahNumber}-${ayah.numberInSurah}`}
      data-ayah-key={`${ayah.surahNumber}:${ayah.numberInSurah}`}
      data-thematic-color={thematicSection?.colorKey}
      style={thematicCardStyle}
      className={`group rounded-2xl border p-4 sm:p-6 transition-all ${
        isActive || isHighlighted
          ? 'border-[var(--accent-primary)] bg-[var(--bg-active-ayah)] shadow-sm ring-2 ring-[var(--accent-primary)]/25'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-gold)]/45'
      }`}
    >
      {/* Top metadata & action bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-bold text-[var(--accent-primary)]">
            {ayah.surahName} • آية {toArabicDigits(ayah.numberInSurah)}
          </span>
          <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-1">
            صفحة {toArabicDigits(ayah.page)}
          </span>
          <span className="rounded-lg bg-[var(--bg-elevated)] px-2 py-1">
            الجزء {toArabicDigits(ayah.juz)}
          </span>
          {hasSajda && (
            <span className="rounded-lg bg-amber-500/15 px-2 py-1 font-semibold text-amber-700 dark:text-amber-300">
              سجدة تلاوة
            </span>
          )}
          {thematicSection && thematicToken && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-surface)]/85 px-2 py-1 text-[10px] font-bold text-[var(--text-primary)] border border-[var(--border-subtle)]/60">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: thematicToken.swatchHex }}
              />
              <span className="max-w-[170px] sm:max-w-[260px] truncate">{thematicSection.themeTitle}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPlayToggle(ayah)}
            aria-label={isPlaying ? 'إيقاف التلاوة مؤقتًا' : 'تشغيل تلاوة الآية'}
            title={isPlaying ? 'إيقاف مؤقت' : 'استماع للآية'}
            className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              isPlaying
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:bg-[var(--accent-primary)] hover:text-white'
            }`}
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isPlaying ? 'إيقاف' : 'استماع'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenTafsir(ayah)}
            aria-label="عرض التفسير"
            title="التفسير والترجمة"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-medium hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <BookOpenText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">تفسير</span>
          </button>

          {hasAsbab && (
            <button
              type="button"
              onClick={() => onOpenAsbab(ayah)}
              aria-label="عرض سبب النزول"
              title="سبب النزول الموثق"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--accent-gold)]/35 bg-[var(--accent-gold)]/12 px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--accent-gold)]/22 transition-colors cursor-pointer"
            >
              <History className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
              <span>سبب النزول</span>
            </button>
          )}

          {hasWords && (
            <button
              type="button"
              onClick={() => setShowWords((prev) => !prev)}
              aria-expanded={showWords}
              aria-label="معاني كلمات الآية"
              title="عرض معاني كلمات الآية"
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                showWords
                  ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] font-semibold'
                  : 'bg-[var(--bg-elevated)] hover:text-[var(--accent-primary)]'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>معاني الكلمات</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => toggleBookmark(ayah)}
            aria-label={bookmarked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            title={bookmarked ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 transition-colors cursor-pointer ${
              bookmarked
                ? 'bg-[var(--accent-gold)]/20 text-[var(--accent-gold)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onSetProgress(ayah)}
            aria-label="حفظ كموضع توقف"
            title={isSavedStop ? 'موضع التوقف الحالي' : 'حفظ كموضع توقف للقراءة'}
            className={`inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg p-1.5 transition-colors cursor-pointer ${
              isSavedStop
                ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)]'
            }`}
          >
            <Pin className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label="نسخ الآية"
            title="نسخ نص الآية"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onShare(ayah)}
            aria-label="مشاركة الآية"
            title="مشاركة الآية (نص أو بطاقة)"
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quranic Ayah Text */}
      <p
        className="font-quran text-right text-[var(--text-primary)] select-text"
        style={{ fontSize: `${settings.fontSize}px` }}
      >
        {displayText}
        <span className="ayah-marker" aria-label={`الآية ${ayah.numberInSurah}`}>
          {toArabicDigits(ayah.numberInSurah)}
        </span>
      </p>

      {showWords && wordMeanings && (
        <WordMeaningsPanel words={wordMeanings} sourceTitle={wordMeaningsSource} />
      )}
    </article>
  );
}
