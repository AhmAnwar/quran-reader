import { useCallback, useEffect, useState } from 'react';
import {
  WORD_MEANINGS_DEFAULT_SOURCE,
  loadWordMeaningsIndex,
} from '../services/wordMeaningsService';
import type { WordMeaningPair } from '../types/wordMeanings';

export function useWordMeanings() {
  const [byKey, setByKey] = useState<Map<string, WordMeaningPair[]> | null>(null);
  const [sourceTitle, setSourceTitle] = useState(WORD_MEANINGS_DEFAULT_SOURCE);

  useEffect(() => {
    let active = true;
    void loadWordMeaningsIndex().then((loaded) => {
      if (!active) return;
      setByKey(loaded.byKey);
      setSourceTitle(loaded.sourceTitle);
    });
    return () => {
      active = false;
    };
  }, []);

  const getWordsForAyah = useCallback(
    (surahNumber: number, ayahNumber: number): WordMeaningPair[] | null => {
      if (!byKey) return null;
      const list = byKey.get(`${surahNumber}:${ayahNumber}`);
      return list && list.length > 0 ? list : null;
    },
    [byKey],
  );

  return { getWordsForAyah, wordMeaningsSource: sourceTitle };
}
