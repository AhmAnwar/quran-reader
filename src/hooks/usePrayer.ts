import { useContext } from 'react';
import { PrayerContext, type PrayerContextValue } from '../context/prayerStore';

export function usePrayer(): PrayerContextValue {
  const ctx = useContext(PrayerContext);
  if (!ctx) {
    throw new Error('usePrayer must be used inside PrayerProvider');
  }
  return ctx;
}
