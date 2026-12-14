export interface WordMeaning {
  term: string;
  meaning: string;
}

export interface NawawiHadith {
  id: number;
  number: number;
  title: string;
  arabicText: string;
  narrator: string;
  sourceOrGrade: string;
  wordMeanings: WordMeaning[];
}
