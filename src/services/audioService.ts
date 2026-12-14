import { getReciterById } from '../data/reciters';
import { padThreeDigits } from '../utils/arabicNumbers';

export interface AudioUrlPair {
  primary: string;
  fallback: string | null;
}

/**
 * Builds primary (EveryAyah) and fallback (Islamic Network CDN) MP3 URLs for a single ayah.
 */
export function buildAyahAudioUrls(
  reciterId: string,
  surahNumber: number,
  ayahNumberInSurah: number,
  globalAyahNumber: number,
): AudioUrlPair {
  const reciter = getReciterById(reciterId);
  const fileCode = `${padThreeDigits(surahNumber)}${padThreeDigits(ayahNumberInSurah)}.mp3`;
  const primary = `https://everyayah.com/data/${reciter.everyAyahFolder}/${fileCode}`;
  const fallback = reciter.islamicNetworkEdition
    ? `https://cdn.islamic.network/quran/audio/128/${reciter.islamicNetworkEdition}/${globalAyahNumber}.mp3`
    : null;

  return { primary, fallback };
}
