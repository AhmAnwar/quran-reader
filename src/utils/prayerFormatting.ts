import type { NextPrayerCountdown, PrayerKey } from '../types/prayer';
import { toArabicDigits } from './arabicNumbers';

/**
 * Formats remaining time until next prayer as compact HH:MM:SS (when >= 1h)
 * or MM:SS (when < 1h) using Arabic-Indic digits.
 */
export function formatCountdownCompact(countdown: NextPrayerCountdown): string {
  const pad2 = (val: number) => toArabicDigits(String(val).padStart(2, '0'));
  if (countdown.hours > 0) {
    return `${pad2(countdown.hours)}:${pad2(countdown.minutes)}:${pad2(countdown.seconds)}`;
  }
  return `${pad2(countdown.minutes)}:${pad2(countdown.seconds)}`;
}

/**
 * Builds a unique per-day per-timezone key for a prayer arrival event
 * so an in-page arrival notification fires at most once per prayer occurrence.
 */
export function getPrayerArrivalEventKey(
  timezone: string,
  gregorianDate: string,
  prayerKey: PrayerKey,
): string {
  return `${timezone}:${gregorianDate}:${prayerKey}`;
}
