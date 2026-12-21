import { useMemo, useState } from 'react';
import { ArrowLeft, Search, X } from 'lucide-react';
import {
  getNawawiHadithByNumber,
  searchNawawiHadiths,
} from '../../services/nawawiService';
import type { NawawiHadith } from '../../types/nawawi';
import { normalizeArabic } from '../../utils/arabicNormalize';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { HadithReader } from './HadithReader';
import { NawawiIndex } from './NawawiIndex';

interface NawawiSectionProps {
  isSidebarOpenMobile: boolean;
  onCloseSidebarMobile: () => void;
  hasBottomAudioBar: boolean;
  onShareHadith: (hadith: NawawiHadith) => void;
}

const MATCH_LABELS: Record<'title' | 'text' | 'narrator' | 'meanings', string> = {
  title: 'العنوان',
  text: 'نص الحديث',
  narrator: 'الراوي',
  meanings: 'معاني الكلمات',
};

export function NawawiSection({
  isSidebarOpenMobile,
  onCloseSidebarMobile,
  hasBottomAudioBar,
  onShareHadith,
}: NawawiSectionProps) {
  const [activeNumber, setActiveNumber] = useState<number>(1);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const activeHadith = getNawawiHadithByNumber(activeNumber) ?? getNawawiHadithByNumber(1)!;
  const trimmedQuery = searchQuery.trim();
  const normalizedQuery = normalizeArabic(trimmedQuery);

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchNawawiHadiths(trimmedQuery);
  }, [trimmedQuery]);

  const handleOpenSearchResult = (hadithNumber: number) => {
    setActiveNumber(hadithNumber);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1">
      <NawawiIndex
        activeNumber={activeHadith.number}
        isOpenMobile={isSidebarOpenMobile}
        onCloseMobile={onCloseSidebarMobile}
        onSelectHadith={(num) => {
          setActiveNumber(num);
          setSearchQuery('');
        }}
      />

      <main
        style={
          hasBottomAudioBar
            ? {
                paddingBottom: 'calc(var(--audio-bar-height, 6.5rem) + 1.25rem)',
                scrollPaddingBottom: 'calc(var(--audio-bar-height, 6.5rem) + 1.25rem)',
              }
            : undefined
        }
        className={`min-w-0 flex-1 px-3 py-5 sm:px-6 lg:px-8 ${
          hasBottomAudioBar ? '' : 'pb-12'
        }`}
      >
        {/* Instant Normalized Search Bar for Nawawi 40 */}
        <div className="mb-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-xs">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="البحث في الأربعين النووية ومعاني الكلمات"
              placeholder="ابحث في الأحاديث أو معاني الكلمات (بالتشكيل أو بدونه، مثل: النيات / أمارة / سلامى)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 ps-10 pe-9 text-xs sm:text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center absolute end-1.5 top-1/2 -translate-y-1/2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {trimmedQuery.length > 0 && (
            <div className="mt-3 border-t border-[var(--border-subtle)]/70 pt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                <span>
                  نتائج البحث عن «{trimmedQuery}»:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {toArabicDigits(searchResults.length)}
                  </strong>{' '}
                  حديث
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[var(--accent-primary)] font-semibold hover:underline cursor-pointer"
                >
                  إغلاق النتائج
                </button>
              </div>

              {searchResults.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--text-secondary)]">
                  لا توجد نتائج مطابقة في نصوص الأحاديث أو معاني الكلمات.
                </p>
              ) : (
                <div className="max-h-[55dvh] sm:max-h-96 overflow-y-auto space-y-2 pe-1">
                  {searchResults.map(({ hadith, matchedIn }) => {
                    const matchingMeanings = hadith.wordMeanings.filter(
                      (wm) =>
                        normalizedQuery.length > 0 &&
                        (normalizeArabic(wm.term).includes(normalizedQuery) ||
                          normalizeArabic(wm.meaning).includes(normalizedQuery)),
                    );

                    return (
                      <button
                        key={hadith.id}
                        type="button"
                        onClick={() => handleOpenSearchResult(hadith.number)}
                        className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5 text-start hover:border-[var(--accent-primary)]/50 hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs sm:text-sm font-bold text-[var(--accent-primary)]">
                            الحديث {toArabicDigits(hadith.number)}: {hadith.title}
                          </span>
                          <div className="flex flex-wrap items-center gap-1">
                            {matchedIn.map((loc) => (
                              <span
                                key={loc}
                                className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]"
                              >
                                {MATCH_LABELS[loc]}
                              </span>
                            ))}
                          </div>
                        </div>

                        <p className="font-quran text-base sm:text-lg leading-[2.25] line-clamp-2 text-[var(--text-primary)]">
                          {hadith.arabicText}
                        </p>

                        {matchingMeanings.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {matchingMeanings.map((wm, idx) => (
                              <span
                                key={`${hadith.id}-wm-${idx}`}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-gold)]/30 bg-[var(--bg-surface)] px-2 py-1 text-[11px]"
                              >
                                <strong className="text-[var(--accent-primary)]">{wm.term}</strong>
                                <ArrowLeft className="h-3 w-3 text-[var(--accent-gold)]" />
                                <span>{wm.meaning}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <HadithReader
          hadith={activeHadith}
          onSelectHadith={setActiveNumber}
          onShare={onShareHadith}
        />
      </main>
    </div>
  );
}
