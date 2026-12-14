import { createContext } from 'react';
import type {
  NextPrayerCountdown,
  PrayerTimeEntry,
  PrayerTimesResult,
  SessionLocation,
} from '../types/prayer';

export interface PrayerArrivalAlert {
  key: string;
  prayer: PrayerTimeEntry;
  triggeredAt: number;
}

export interface PrayerContextValue {
  sessionLocation: SessionLocation | null;
  prayerResult: PrayerTimesResult | null;
  countdown: NextPrayerCountdown | null;
  loadingTimings: boolean;
  timingsError: string | null;
  gpsLoading: boolean;
  locationError: string | null;
  arrivedPrayerAlert: PrayerArrivalAlert | null;
  requestGpsLocation: () => void;
  setManualCityLocation: (city: string, country: string) => boolean;
  setManualCoordsLocation: (latRaw: string, lonRaw: string) => boolean;
  clearLocationError: () => void;
  retryFetchTimings: () => void;
  dismissPrayerAlert: () => void;
}

export const PrayerContext = createContext<PrayerContextValue | null>(null);
