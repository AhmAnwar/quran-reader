import type { WordMeaningPair, WordMeaningsDataset } from '../types/wordMeanings';
import { idbCache } from './idbCache';

const CACHE_KEY = 'word_meanings:madinah:v1';

export const WORD_MEANINGS_DEFAULT_SOURCE = 'تفسير كلمات القرآن الكريم (الشيخ حسنين محمد مخلوف)';

interface LoadedWordMeanings {
  sourceTitle: string;
  byKey: Map<string, WordMeaningPair[]>;
}

let inMemoryLoaded: LoadedWordMeanings | null = null;
let inflightPromise: Promise<LoadedWordMeanings> | null = null;

function buildMapFromDataset(dataset: WordMeaningsDataset): LoadedWordMeanings {
  const byKey = new Map<string, WordMeaningPair[]>();
  for (const [key, rawPairs] of Object.entries(dataset.meanings)) {
    if (!Array.isArray(rawPairs) || rawPairs.length === 0) continue;
    byKey.set(
      key,
      rawPairs.map(([term, meaning]) => ({ term, meaning })),
    );
  }
  return {
    sourceTitle: dataset.sourceTitle || WORD_MEANINGS_DEFAULT_SOURCE,
    byKey,
  };
}

/**
 * Loads the Madinah-aligned Quranic word meanings index once from the static
 * public/data/wordMeanings.json bundle and caches it in IndexedDB + memory.
 */
export async function loadWordMeaningsIndex(): Promise<LoadedWordMeanings> {
  if (inMemoryLoaded) return inMemoryLoaded;
  if (inflightPromise) return inflightPromise;

  inflightPromise = (async () => {
    try {
      const cached = await idbCache.get<WordMeaningsDataset>(CACHE_KEY);
      if (cached && cached.meanings) {
        inMemoryLoaded = buildMapFromDataset(cached);
        return inMemoryLoaded;
      }

      const base = import.meta.env.BASE_URL || '/';
      const normalizedBase = base.endsWith('/') ? base : `${base}/`;
      const response = await fetch(`${normalizedBase}data/wordMeanings.json`);
      if (!response.ok) {
        throw new Error(`تعذر تحميل معاني الكلمات (${response.status})`);
      }
      const json = (await response.json()) as WordMeaningsDataset;
      await idbCache.set(CACHE_KEY, json);
      inMemoryLoaded = buildMapFromDataset(json);
      return inMemoryLoaded;
    } catch {
      return {
        sourceTitle: WORD_MEANINGS_DEFAULT_SOURCE,
        byKey: new Map<string, WordMeaningPair[]>(),
      };
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}
