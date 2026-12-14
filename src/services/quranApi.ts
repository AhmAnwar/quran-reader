import { JUZ_META, TOTAL_JUZS, TOTAL_PAGES, TOTAL_SURAHS, getSurahMeta } from '../data/surahMeta';
import type {
  AyahData,
  BrowseMode,
  ReaderCollection,
  RevelationType,
  SearchIndexEntry,
  TafsirResult,
} from '../types/quran';
import { normalizeArabic } from '../utils/arabicNormalize';
import { toArabicDigits } from '../utils/arabicNumbers';
import { idbCache } from './idbCache';

const API_BASE = 'https://api.alquran.cloud/v1';
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Exclusive Quran edition identifier pinned to King Fahd Complex Madinah Mushaf
 * (Hafs 'an 'Asim: 114 Surahs, 6,236 Ayahs, 30 Juzs, 604 Pages).
 * Alternate Mushaf editions/riwayat are intentionally disallowed to keep
 * verse division, page numbers, and ayah-by-ayah audio strictly aligned.
 */
export const MADINAH_MUSHAF_EDITION = 'quran-uthmani' as const;
export const MADINAH_MUSHAF_LABEL = 'مصحف المدينة المنورة — برواية حفص عن عاصم' as const;

interface ApiResponse<T> {
  code: number;
  status: string;
  data: T;
}

interface RawSurahInfo {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: RevelationType;
  numberOfAyahs: number;
}

interface RawAyah {
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  manzil: number;
  page: number;
  ruku: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
  surah?: RawSurahInfo;
}

interface RawSurahResponse extends RawSurahInfo {
  ayahs: RawAyah[];
}

interface RawCollectionResponse {
  number: number;
  ayahs: RawAyah[];
}

interface RawFullQuranResponse {
  surahs: RawSurahResponse[];
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`تعذر الاتصال بالخادم (رمز الحالة: ${response.status})`);
    }
    const json = (await response.json()) as ApiResponse<T>;
    if (json.code !== 200 || !json.data) {
      throw new Error('استجابة غير صالحة من واجهة القرآن الكريم');
    }
    return json.data;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('انتهت مهلة الاتصال بالخادم، يرجى المحاولة مرة أخرى.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function mapRawAyah(raw: RawAyah, fallbackSurah?: RawSurahInfo): AyahData {
  const surah = raw.surah ?? fallbackSurah;
  if (!surah) {
    throw new Error('بيانات السورة مفقودة في استجابة الـ API');
  }
  return {
    number: raw.number,
    numberInSurah: raw.numberInSurah,
    text: raw.text,
    juz: raw.juz,
    manzil: raw.manzil,
    page: raw.page,
    ruku: raw.ruku,
    hizbQuarter: raw.hizbQuarter,
    sajda: raw.sajda,
    surahNumber: surah.number,
    surahName: surah.name,
    surahEnglishName: surah.englishName,
    revelationType: surah.revelationType,
  };
}

/**
 * Strips the prepended Bismillah from Ayah 1 in Al-Quran Cloud Uthmani responses
 * (for Surahs other than Al-Fatihah and At-Tawbah), since the UI renders Bismillah in the Surah header.
 */
export function stripLeadingBismillah(
  text: string,
  surahNumber: number,
  ayahNumberInSurah: number,
): string {
  if (surahNumber === 1 || surahNumber === 9 || ayahNumberInSurah !== 1) {
    return text;
  }
  const tokens = text.trim().split(/\s+/);
  if (tokens.length <= 4) {
    return text;
  }
  const firstFourNormalized = normalizeArabic(tokens.slice(0, 4).join(' '));
  if (firstFourNormalized === 'بسم الله الرحمن الرحيم') {
    return tokens.slice(4).join(' ').trim();
  }
  return text;
}

export async function fetchCollection(
  mode: BrowseMode,
  id: number,
): Promise<ReaderCollection> {
  if (mode === 'surah' && (id < 1 || id > TOTAL_SURAHS)) {
    throw new Error('رقم السورة يجب أن يكون بين 1 و 114');
  }
  if (mode === 'juz' && (id < 1 || id > TOTAL_JUZS)) {
    throw new Error('رقم الجزء يجب أن يكون بين 1 و 30');
  }
  if (mode === 'page' && (id < 1 || id > TOTAL_PAGES)) {
    throw new Error('رقم الصفحة يجب أن يكون بين 1 و 604');
  }

  const cacheKey = `collection:${mode}:${id}:v1`;
  const cached = await idbCache.get<ReaderCollection>(cacheKey);
  if (cached) {
    return cached;
  }

  let collection: ReaderCollection;

  if (mode === 'surah') {
    const data = await fetchJsonWithTimeout<RawSurahResponse>(
      `${API_BASE}/surah/${id}/${MADINAH_MUSHAF_EDITION}`,
    );
    const meta = getSurahMeta(id);
    const revelationLabel = data.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
    collection = {
      mode,
      id,
      title: data.name,
      subtitle: `${revelationLabel} • ${toArabicDigits(data.numberOfAyahs)} آية • صفحة ${toArabicDigits(meta?.startPage ?? data.ayahs[0]?.page ?? 1)}`,
      ayahs: data.ayahs.map((ayah) => mapRawAyah(ayah, data)),
    };
  } else if (mode === 'page') {
    const data = await fetchJsonWithTimeout<RawCollectionResponse>(
      `${API_BASE}/page/${id}/${MADINAH_MUSHAF_EDITION}`,
    );
    const ayahs = data.ayahs.map((ayah) => mapRawAyah(ayah));
    const surahNames = Array.from(new Set(ayahs.map((a) => a.surahName))).join(' — ');
    const juzNumber = ayahs[0]?.juz ?? 1;
    collection = {
      mode,
      id,
      title: `الصفحة ${toArabicDigits(id)}`,
      subtitle: `${surahNames} • الجزء ${toArabicDigits(juzNumber)}`,
      ayahs,
    };
  } else {
    const data = await fetchJsonWithTimeout<RawCollectionResponse>(
      `${API_BASE}/juz/${id}/${MADINAH_MUSHAF_EDITION}`,
    );
    const juzMeta = JUZ_META.find((j) => j.number === id);
    const ayahs = data.ayahs.map((ayah) => mapRawAyah(ayah));
    collection = {
      mode,
      id,
      title: juzMeta?.name ?? `الجزء ${toArabicDigits(id)}`,
      subtitle: `${toArabicDigits(ayahs.length)} آية`,
      ayahs,
    };
  }

  await idbCache.set(cacheKey, collection);
  return collection;
}

interface RawAyahEditionResponse {
  number: number;
  numberInSurah: number;
  text: string;
  surah: RawSurahInfo;
  edition: {
    identifier: string;
  };
}

export async function fetchAyahTafsir(
  surahNumber: number,
  ayahNumber: number,
): Promise<TafsirResult> {
  const cacheKey = `tafsir:${surahNumber}:${ayahNumber}:v1`;
  const cached = await idbCache.get<TafsirResult>(cacheKey);
  if (cached) {
    return cached;
  }

  const editions = await fetchJsonWithTimeout<RawAyahEditionResponse[]>(
    `${API_BASE}/ayah/${surahNumber}:${ayahNumber}/editions/${MADINAH_MUSHAF_EDITION},ar.muyassar,ar.jalalayn,en.sahih`,
  );

  const byId = new Map(editions.map((item) => [item.edition.identifier, item]));
  const uthmani = byId.get(MADINAH_MUSHAF_EDITION) ?? editions[0];
  const muyassar = byId.get('ar.muyassar');
  const jalalayn = byId.get('ar.jalalayn');
  const english = byId.get('en.sahih');

  const result: TafsirResult = {
    surahNumber,
    ayahNumber,
    surahName: uthmani.surah.name,
    ayahText: uthmani.text,
    muyassar: muyassar?.text ?? 'التفسير الميسر غير متوفر حاليًا لهذه الآية.',
    jalalayn: jalalayn?.text ?? 'تفسير الجلالين غير متوفر حاليًا لهذه الآية.',
    englishTranslation: english?.text ?? '',
  };

  await idbCache.set(cacheKey, result);
  return result;
}

/**
 * Fetches and builds a normalized search index across all 6,236 Quranic ayahs,
 * cached persistently in IndexedDB so subsequent searches are instantaneous.
 */
export async function getOrBuildSearchIndex(): Promise<SearchIndexEntry[]> {
  const cacheKey = 'search_index:uthmani_clean:v1';
  const cached = await idbCache.get<SearchIndexEntry[]>(cacheKey);
  if (cached && cached.length > 6000) {
    return cached;
  }

  // Fetch Madinah Uthmani text (exclusive displayed text) alongside simple-clean
  // solely for building normalized modern-spelling search tokens against the same 6,236 ayahs.
  const [uthmaniQuran, cleanQuran] = await Promise.all([
    fetchJsonWithTimeout<RawFullQuranResponse>(`${API_BASE}/quran/${MADINAH_MUSHAF_EDITION}`),
    fetchJsonWithTimeout<RawFullQuranResponse>(`${API_BASE}/quran/quran-simple-clean`),
  ]);

  const cleanTextByGlobalNumber = new Map<number, string>();
  for (const surah of cleanQuran.surahs) {
    for (const ayah of surah.ayahs) {
      cleanTextByGlobalNumber.set(ayah.number, ayah.text);
    }
  }

  const entries: SearchIndexEntry[] = [];
  for (const surah of uthmaniQuran.surahs) {
    for (const ayah of surah.ayahs) {
      const cleanSource = cleanTextByGlobalNumber.get(ayah.number) ?? ayah.text;
      entries.push({
        key: `${surah.number}:${ayah.numberInSurah}`,
        globalNumber: ayah.number,
        surahNumber: surah.number,
        surahName: surah.name,
        ayahNumber: ayah.numberInSurah,
        pageNumber: ayah.page,
        uthmaniText: ayah.text,
        normalizedText: normalizeArabic(cleanSource),
      });
    }
  }

  await idbCache.set(cacheKey, entries);
  return entries;
}
