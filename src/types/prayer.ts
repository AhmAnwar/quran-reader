export type AsrSchool = 0 | 1;

export type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface PrayerCalculationMethodInfo {
  id: number;
  name: string;
  description: string;
}

export interface SessionLocation {
  source: 'gps' | 'city' | 'coords';
  label: string;
  latitude: number | null;
  longitude: number | null;
  city?: string;
  country?: string;
}

export interface PrayerTimeEntry {
  key: PrayerKey;
  nameAr: string;
  time24: string;
  time12: string;
  isMandatory: boolean;
}

export interface PrayerTimesResult {
  entries: PrayerTimeEntry[];
  timezone: string;
  hijriDateAr: string;
  gregorianDate: string;
  methodName: string;
  resolvedLatitude: number | null;
  resolvedLongitude: number | null;
}

export interface NextPrayerCountdown {
  nextPrayer: PrayerTimeEntry;
  isTomorrow: boolean;
  hours: number;
  minutes: number;
  seconds: number;
  totalSecondsRemaining: number;
  activeArrivedPrayer: PrayerTimeEntry | null;
}

export interface QiblaInfo {
  bearingDegrees: number;
  compassDirectionAr: string;
  distanceKm: number;
  isAtKaabaVicinity: boolean;
}
