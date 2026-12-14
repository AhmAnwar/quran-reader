import { useCallback, useEffect, useMemo, useState } from 'react';
import { getOrBuildSearchIndex } from '../services/quranApi';
import type { GroupedSearchResult, SearchIndexEntry } from '../types/quran';
import { normalizeArabic } from '../utils/arabicNormalize';

const MAX_RESULTS = 120;

export function useSearchIndex(enabled: boolean, query: string) {
  const [entries, setEntries] = useState<SearchIndexEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (!enabled || entries !== null) return;
    let active = true;
    setLoading(true);
    setError(null);

    getOrBuildSearchIndex()
      .then((data) => {
        if (!active) return;
        setEntries(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'تعذر تحميل فهرس البحث القرآني. يرجى التحقق من الاتصال.',
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [enabled, entries, reloadToken]);

  const { groupedResults, totalMatches, truncated } = useMemo(() => {
    const normalizedQuery = normalizeArabic(query);
    if (!entries || normalizedQuery.length < 2) {
      return { groupedResults: [] as GroupedSearchResult[], totalMatches: 0, truncated: false };
    }

    const groupsMap = new Map<number, GroupedSearchResult>();
    let total = 0;

    for (const entry of entries) {
      const matchesClean = entry.normalizedText.includes(normalizedQuery);
      const matchesUthmani =
        !matchesClean && normalizeArabic(entry.uthmaniText).includes(normalizedQuery);

      if (!matchesClean && !matchesUthmani) continue;

      total += 1;
      if (total <= MAX_RESULTS) {
        let group = groupsMap.get(entry.surahNumber);
        if (!group) {
          group = {
            surahNumber: entry.surahNumber,
            surahName: entry.surahName,
            matches: [],
          };
          groupsMap.set(entry.surahNumber, group);
        }
        group.matches.push({ entry });
      }
    }

    return {
      groupedResults: Array.from(groupsMap.values()),
      totalMatches: total,
      truncated: total > MAX_RESULTS,
    };
  }, [entries, query]);

  return {
    indexReady: entries !== null,
    loading,
    error,
    retry,
    groupedResults,
    totalMatches,
    truncated,
  };
}
