export interface WordMeaningPair {
  term: string;
  meaning: string;
}

export interface WordMeaningsDataset {
  sourceTitle: string;
  ayahCount: number;
  wordPairCount: number;
  meanings: Record<string, Array<[string, string]>>;
}
