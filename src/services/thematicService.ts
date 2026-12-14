import thematicRaw from '../data/thematicDetails.json';
import type {
  SurahThematicData,
  ThematicColorKey,
  ThematicDetailsDataset,
  ThematicPaletteToken,
  ThematicSection,
} from '../types/thematic';

const dataset = thematicRaw as ThematicDetailsDataset;

export const THEMATIC_SOURCE = dataset.source;
export const THEMATIC_COVERAGE = dataset.coverage;
export const THEMATIC_PALETTE: Record<ThematicColorKey, ThematicPaletteToken> = dataset.palette;

const sectionByAyahKey = new Map<string, ThematicSection>();

for (const surahData of Object.values(dataset.surahs)) {
  for (const section of surahData.sections) {
    for (let ayah = section.startAyah; ayah <= section.endAyah; ayah++) {
      sectionByAyahKey.set(`${surahData.surahNumber}:${ayah}`, section);
    }
  }
}

export function hasThematicSurah(surahNumber: number): boolean {
  return THEMATIC_COVERAGE.extractedSurahs.includes(surahNumber);
}

export function getSurahThematicData(surahNumber: number): SurahThematicData | null {
  return dataset.surahs[String(surahNumber)] ?? null;
}

export function getThematicSectionForAyah(
  surahNumber: number,
  ayahNumber: number,
): ThematicSection | null {
  return sectionByAyahKey.get(`${surahNumber}:${ayahNumber}`) ?? null;
}
