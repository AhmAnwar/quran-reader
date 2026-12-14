import recitersData from './reciters.json';
import type { RecitationRiwayah, RecitationStyle, Reciter } from '../types/quran';

export const RECITERS: readonly Reciter[] = recitersData as Reciter[];

export const DEFAULT_RECITER_ID = RECITERS[0].id;

export const FEATURED_RECITERS: readonly Reciter[] = RECITERS.filter((r) => r.featured);

export const ALPHABETICAL_RECITERS: readonly Reciter[] = [...RECITERS].sort((a, b) => {
  const nameCompare = a.name.localeCompare(b.name, 'ar');
  if (nameCompare !== 0) return nameCompare;
  const riwayahCompare = a.riwayah.localeCompare(b.riwayah, 'ar');
  if (riwayahCompare !== 0) return riwayahCompare;
  return a.recitationStyle.localeCompare(b.recitationStyle, 'ar');
});

export const RIWAYAT_LIST: readonly RecitationRiwayah[] = Array.from(
  new Set(RECITERS.map((r) => r.riwayah)),
);

export const STYLES_LIST: readonly RecitationStyle[] = Array.from(
  new Set(RECITERS.map((r) => r.recitationStyle)),
);

export function getReciterById(id: string): Reciter {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}
