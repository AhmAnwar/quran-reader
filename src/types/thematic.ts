export type ThematicColorKey = 'lavender' | 'mint' | 'amber' | 'rose' | 'sky' | 'peach';

export interface ThematicPaletteToken {
  labelAr: string;
  swatchHex: string;
  lightBg: string;
  lightBorder: string;
  darkBg: string;
  darkBorder: string;
}

export interface ThematicSection {
  id: string;
  startAyah: number;
  endAyah: number;
  mushafPageStart: number;
  colorKey: ThematicColorKey;
  themeTitle: string;
  marginLink: string;
}

export interface SurahThematicData {
  surahNumber: number;
  surahName: string;
  totalAyahs: number;
  sections: ThematicSection[];
}

export interface ThematicDetailsDataset {
  source: {
    title: string;
    editor: string;
    mushafEdition: string;
    extractionMethod: string;
  };
  coverage: {
    extractedSurahs: number[];
    totalSurahs: number;
    note: string;
  };
  palette: Record<ThematicColorKey, ThematicPaletteToken>;
  surahs: Record<string, SurahThematicData>;
}
