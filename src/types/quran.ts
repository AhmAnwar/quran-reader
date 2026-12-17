export type ThemeMode = 'light' | 'dark';

export type RevelationType = 'Meccan' | 'Medinan';

export type BrowseMode = 'surah' | 'page' | 'juz';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;

export type RepeatCountOption = 1 | 3 | 5 | 'infinite';

export type WakeLockMode = 'off' | 'during-audio' | 'always-reading';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: RevelationType;
  startPage: number;
}

export interface AyahData {
  /** Global Quran ayah index (1..6236) */
  number: number;
  /** Ayah number inside the surah (1..N) */
  numberInSurah: number;
  text: string;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
  surahNumber: number;
  surahName: string;
  surahEnglishName: string;
  revelationType: RevelationType;
}

export interface ReaderCollection {
  mode: BrowseMode;
  id: number;
  title: string;
  subtitle: string;
  ayahs: AyahData[];
}

export type RecitationRiwayah = 'حفص عن عاصم';

export type RecitationStyle = 'مرتل' | 'مجود' | 'معلم';

export interface Reciter {
  id: string;
  name: string;
  riwayah: RecitationRiwayah;
  recitationStyle: RecitationStyle;
  bitrateLabel: string;
  style: string;
  everyAyahFolder: string;
  islamicNetworkEdition?: string;
  featured?: boolean;
}

export interface ReadingProgress {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  updatedAt: number;
}

export interface BookmarkItem {
  key: string; // `${surahNumber}:${ayahNumber}`
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  globalNumber: number;
  pageNumber: number;
  textPreview: string;
  createdAt: number;
}

export interface UserSettings {
  theme: ThemeMode;
  fontSize: number;
  reciterId: string;
  playbackSpeed: PlaybackSpeed;
  showTranslationInTafsir: boolean;
  backgroundPlayback: boolean;
  wakeLockMode: WakeLockMode;
  prayerCalculationMethod: number;
  asrSchool: 0 | 1;
  showThematicDetails: boolean;
  sidebarOpen: boolean;
  headerCollapsed: boolean;
  audioBarCollapsed: boolean;
}

export interface RepeatSettings {
  mode: 'none' | 'single' | 'range';
  singleCount: RepeatCountOption;
  rangeStart: number;
  rangeEnd: number;
  rangeCycles: RepeatCountOption;
}

export interface TafsirResult {
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  ayahText: string;
  muyassar: string;
  jalalayn: string;
  englishTranslation: string;
}

export interface SearchIndexEntry {
  key: string;
  globalNumber: number;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  pageNumber: number;
  uthmaniText: string;
  normalizedText: string;
}

export interface SearchMatch {
  entry: SearchIndexEntry;
}

export interface GroupedSearchResult {
  surahNumber: number;
  surahName: string;
  matches: SearchMatch[];
}
