import asbabRaw from '../data/asbabAlNuzul.json';
import type { AsbabDataset, AsbabEntry } from '../types/asbab';

const dataset = asbabRaw as AsbabDataset;

export const ASBAB_SOURCE_TITLE = dataset.sourceTitle;

const asbabByAyahKey = new Map<string, AsbabEntry[]>();

for (const entry of dataset.entries) {
  for (const ayah of entry.ayahs) {
    const key = `${entry.surahNumber}:${ayah}`;
    const existing = asbabByAyahKey.get(key);
    if (existing) {
      existing.push(entry);
    } else {
      asbabByAyahKey.set(key, [entry]);
    }
  }
}

export function hasAsbabForAyah(surahNumber: number, ayahNumber: number): boolean {
  return asbabByAyahKey.has(`${surahNumber}:${ayahNumber}`);
}

export function getAsbabForAyah(surahNumber: number, ayahNumber: number): AsbabEntry[] {
  return asbabByAyahKey.get(`${surahNumber}:${ayahNumber}`) ?? [];
}
