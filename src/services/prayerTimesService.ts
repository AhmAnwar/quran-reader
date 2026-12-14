import type {
  AsrSchool,
  NextPrayerCountdown,
  PrayerKey,
  PrayerTimeEntry,
  PrayerTimesResult,
} from '../types/prayer';
import { toArabicDigits } from '../utils/arabicNumbers';

const ALADHAN_BASE = 'https://api.aladhan.com/v1';
const OPEN_METEO_GEOCODE_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const REQUEST_TIMEOUT_MS = 15000;

const PRAYER_META: readonly { key: PrayerKey; nameAr: string; isMandatory: boolean }[] = [
  { key: 'Fajr', nameAr: 'الفجر', isMandatory: true },
  { key: 'Sunrise', nameAr: 'الشروق', isMandatory: false },
  { key: 'Dhuhr', nameAr: 'الظهر', isMandatory: true },
  { key: 'Asr', nameAr: 'العصر', isMandatory: true },
  { key: 'Maghrib', nameAr: 'المغرب', isMandatory: true },
  { key: 'Isha', nameAr: 'العشاء', isMandatory: true },
];

interface AlAdhanResponse {
  code: number;
  status: string;
  data: {
    timings: Record<string, string>;
    date: {
      readable: string;
      hijri: {
        day: string;
        year: string;
        weekday: { ar: string };
        month: { ar: string };
      };
      gregorian: {
        date: string;
      };
    };
    meta: {
      latitude?: number;
      longitude?: number;
      timezone: string;
      method: {
        id: number;
        name: string;
      };
    };
  };
}

interface GeocodeResponse {
  results?: Array<{
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
  }>;
}

async function fetchJsonWithTimeout<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`تعذر جلب المواقيت (رمز الحالة: ${response.status})`);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('انتهت مهلة الاتصال بخدمة المواقيت، يرجى المحاولة مرة أخرى.');
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function cleanTime24(raw: string): string {
  // AlAdhan may append "(EET)" or "(+03)" in some endpoints; strip timezone suffix cleanly
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function formatTime12Ar(time24: string): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'م' : 'ص';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${toArabicDigits(hour12)}:${toArabicDigits(mStr)} ${period}`;
}

function isDummyAlAdhanCoords(lat?: number, lon?: number): boolean {
  if (typeof lat !== 'number' || typeof lon !== 'number') return true;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return true;
  // AlAdhan timingsByCity sometimes returns dummy 8.8888888, 7.7777777 in meta
  return Math.abs(lat - 8.8888888) < 0.001 && Math.abs(lon - 7.7777777) < 0.001;
}

function mapAlAdhanResult(
  json: AlAdhanResponse,
  overrideLat: number | null,
  overrideLon: number | null,
): PrayerTimesResult {
  if (json.code !== 200 || !json.data?.timings) {
    throw new Error('تعذر قراءة مواقيت الصلاة من AlAdhan API.');
  }

  const entries: PrayerTimeEntry[] = PRAYER_META.map((meta) => {
    const raw = json.data.timings[meta.key] ?? '00:00';
    const time24 = cleanTime24(raw);
    return {
      key: meta.key,
      nameAr: meta.nameAr,
      time24,
      time12: formatTime12Ar(time24),
      isMandatory: meta.isMandatory,
    };
  });

  const hijri = json.data.date.hijri;
  const hijriDateAr = `${hijri.weekday.ar} ${toArabicDigits(hijri.day)} ${hijri.month.ar} ${toArabicDigits(hijri.year)} هـ`;

  const metaLat = json.data.meta.latitude;
  const metaLon = json.data.meta.longitude;
  const hasValidMetaCoords = !isDummyAlAdhanCoords(metaLat, metaLon);

  return {
    entries,
    timezone: json.data.meta.timezone,
    hijriDateAr,
    gregorianDate: json.data.date.gregorian.date,
    methodName: json.data.meta.method.name,
    resolvedLatitude: overrideLat ?? (hasValidMetaCoords ? (metaLat ?? null) : null),
    resolvedLongitude: overrideLon ?? (hasValidMetaCoords ? (metaLon ?? null) : null),
  };
}

export async function geocodeCityCoordinates(
  city: string,
  country: string,
): Promise<{ latitude: number; longitude: number } | null> {
  const trimmedCity = city.trim();
  const trimmedCountry = country.trim().toLowerCase();
  if (!trimmedCity) return null;

  try {
    const url = `${OPEN_METEO_GEOCODE_BASE}?name=${encodeURIComponent(trimmedCity)}&count=5&language=ar`;
    const json = await fetchJsonWithTimeout<GeocodeResponse>(url);
    const list = json.results ?? [];
    if (list.length === 0) return null;

    if (trimmedCountry) {
      const matched = list.find(
        (item) =>
          item.country?.toLowerCase().includes(trimmedCountry) ||
          item.country_code?.toLowerCase() === trimmedCountry,
      );
      if (matched) {
        return { latitude: matched.latitude, longitude: matched.longitude };
      }
    }

    return { latitude: list[0].latitude, longitude: list[0].longitude };
  } catch {
    return null;
  }
}

export async function fetchPrayerTimesByCoords(
  latitude: number,
  longitude: number,
  method: number,
  school: AsrSchool,
): Promise<PrayerTimesResult> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    method: String(method),
    school: String(school),
  });
  const json = await fetchJsonWithTimeout<AlAdhanResponse>(
    `${ALADHAN_BASE}/timings?${params.toString()}`,
  );
  return mapAlAdhanResult(json, latitude, longitude);
}

export async function fetchPrayerTimesByCity(
  city: string,
  country: string,
  method: number,
  school: AsrSchool,
): Promise<PrayerTimesResult> {
  const params = new URLSearchParams({
    city: city.trim(),
    country: country.trim(),
    method: String(method),
    school: String(school),
  });

  const [alAdhanOutcome, geocoded] = await Promise.allSettled([
    fetchJsonWithTimeout<AlAdhanResponse>(`${ALADHAN_BASE}/timingsByCity?${params.toString()}`),
    geocodeCityCoordinates(city, country),
  ]);

  const coords = geocoded.status === 'fulfilled' ? geocoded.value : null;

  if (alAdhanOutcome.status === 'fulfilled') {
    return mapAlAdhanResult(
      alAdhanOutcome.value,
      coords?.latitude ?? null,
      coords?.longitude ?? null,
    );
  }

  // Fallback: if timingsByCity rejects a localized city spelling while geocoding succeeded, query by coords
  if (coords) {
    return fetchPrayerTimesByCoords(coords.latitude, coords.longitude, method, school);
  }

  throw alAdhanOutcome.reason instanceof Error
    ? alAdhanOutcome.reason
    : new Error('تعذر جلب مواقيت الصلاة لهذه المدينة. تأكد من اسم المدينة والدولة.');
}

function getCurrentTimeInTimezoneSeconds(timezone: string, now: Date): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    const h = Number(parts.find((p) => p.type === 'hour')?.value ?? now.getHours()) % 24;
    const m = Number(parts.find((p) => p.type === 'minute')?.value ?? now.getMinutes());
    const s = Number(parts.find((p) => p.type === 'second')?.value ?? now.getSeconds());
    return h * 3600 + m * 60 + s;
  } catch {
    return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  }
}

function time24ToSeconds(time24: string): number {
  const [hStr, mStr] = time24.split(':');
  return Number(hStr) * 3600 + Number(mStr) * 60;
}

/**
 * Computes the next prayer, live H:M:S countdown in the location's timezone,
 * and whether a mandatory prayer has just entered (within the first 60 seconds).
 */
export function computeNextPrayerCountdown(
  entries: readonly PrayerTimeEntry[],
  timezone: string,
  now: Date = new Date(),
): NextPrayerCountdown {
  const nowSeconds = getCurrentTimeInTimezoneSeconds(timezone, now);

  let activeArrivedPrayer: PrayerTimeEntry | null = null;
  for (const entry of entries) {
    if (!entry.isMandatory) continue;
    const entrySeconds = time24ToSeconds(entry.time24);
    const diffFromEntry = nowSeconds - entrySeconds;
    if (diffFromEntry >= 0 && diffFromEntry < 60) {
      activeArrivedPrayer = entry;
      break;
    }
  }

  let nextPrayer = entries[0];
  let isTomorrow = true;
  let totalSecondsRemaining = 86400 - nowSeconds + time24ToSeconds(entries[0].time24);

  for (const entry of entries) {
    const entrySeconds = time24ToSeconds(entry.time24);
    if (entrySeconds > nowSeconds) {
      nextPrayer = entry;
      isTomorrow = false;
      totalSecondsRemaining = entrySeconds - nowSeconds;
      break;
    }
  }

  const hours = Math.floor(totalSecondsRemaining / 3600);
  const minutes = Math.floor((totalSecondsRemaining % 3600) / 60);
  const seconds = totalSecondsRemaining % 60;

  return {
    nextPrayer,
    isTomorrow,
    hours,
    minutes,
    seconds,
    totalSecondsRemaining,
    activeArrivedPrayer,
  };
}
