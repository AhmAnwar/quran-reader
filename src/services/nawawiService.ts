import nawawiData from '../data/nawawi40.json';
import type { NawawiHadith } from '../types/nawawi';
import { normalizeArabic } from '../utils/arabicNormalize';
import { toArabicDigits } from '../utils/arabicNumbers';

const HADITHS: readonly NawawiHadith[] = nawawiData as NawawiHadith[];

export const TOTAL_NAWAWI_HADITHS = HADITHS.length;

export function getAllNawawiHadiths(): readonly NawawiHadith[] {
  return HADITHS;
}

export function getNawawiHadithByNumber(number: number): NawawiHadith | undefined {
  return HADITHS.find((h) => h.number === number);
}

export interface NawawiSearchResult {
  hadith: NawawiHadith;
  matchedIn: ('title' | 'text' | 'narrator' | 'meanings')[];
}

/**
 * Searches all 42 Nawawi hadiths (title, full text, narrator, and word meanings)
 * using normalized Arabic so queries work with or without diacritics/hamza variants.
 */
export function searchNawawiHadiths(rawQuery: string): NawawiSearchResult[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const normalizedQuery = normalizeArabic(trimmed);
  const results: NawawiSearchResult[] = [];

  for (const hadith of HADITHS) {
    const matchedIn: NawawiSearchResult['matchedIn'] = [];

    const matchesNumber =
      String(hadith.number) === trimmed || toArabicDigits(hadith.number) === trimmed;

    if (matchesNumber || normalizeArabic(hadith.title).includes(normalizedQuery)) {
      matchedIn.push('title');
    }
    if (normalizeArabic(hadith.arabicText).includes(normalizedQuery)) {
      matchedIn.push('text');
    }
    if (normalizeArabic(hadith.narrator).includes(normalizedQuery)) {
      matchedIn.push('narrator');
    }
    if (
      hadith.wordMeanings.some(
        (wm) =>
          normalizeArabic(wm.term).includes(normalizedQuery) ||
          normalizeArabic(wm.meaning).includes(normalizedQuery),
      )
    ) {
      matchedIn.push('meanings');
    }

    if (matchedIn.length > 0) {
      results.push({ hadith, matchedIn });
    }
  }

  return results;
}
