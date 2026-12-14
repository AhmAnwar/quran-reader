export type ShareCardTheme = 'light' | 'dark';

export type SharePayload =
  | {
      kind: 'ayah';
      surahNumber: number;
      surahName: string;
      ayahNumber: number;
      pageNumber: number;
      text: string;
    }
  | {
      kind: 'hadith';
      number: number;
      title: string;
      text: string;
      narrator: string;
      sourceOrGrade: string;
    }
  | {
      kind: 'dhikr';
      categoryName: string;
      text: string;
      repeatLabel: string;
      sourceOrVirtue?: string;
    };
