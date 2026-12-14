import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSettings } from '../hooks/useSettings';
import {
  computeNextPrayerCountdown,
  fetchPrayerTimesByCity,
  fetchPrayerTimesByCoords,
} from '../services/prayerTimesService';
import type {
  AsrSchool,
  NextPrayerCountdown,
  PrayerTimesResult,
  SessionLocation,
} from '../types/prayer';
import { toArabicDigits } from '../utils/arabicNumbers';
import { getPrayerArrivalEventKey } from '../utils/prayerFormatting';
import { PrayerContext, type PrayerArrivalAlert } from './prayerStore';

/**
 * Provides session-only Prayer Times, live next-prayer countdown, and in-page
 * arrival alerts across all app sections. Never stores location data in localStorage
 * and never interacts with Quran AudioPlayerContext.
 */
export function PrayerProvider({ children }: { children: ReactNode }) {
  const { settings } = useSettings();

  // Strictly in-memory session location (never written to localStorage)
  const [sessionLocation, setSessionLocation] = useState<SessionLocation | null>(null);
  const [prayerResult, setPrayerResult] = useState<PrayerTimesResult | null>(null);
  const [loadingTimings, setLoadingTimings] = useState(false);
  const [timingsError, setTimingsError] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<NextPrayerCountdown | null>(null);
  const [arrivedPrayerAlert, setArrivedPrayerAlert] = useState<PrayerArrivalAlert | null>(null);

  const fetchSeqRef = useRef(0);
  const notifiedKeysRef = useRef<Set<string>>(new Set());

  const loadTimings = useCallback(
    async (loc: SessionLocation, method: number, school: AsrSchool) => {
      const requestId = ++fetchSeqRef.current;
      setLoadingTimings(true);
      setTimingsError(null);

      try {
        const result =
          loc.latitude !== null && loc.longitude !== null
            ? await fetchPrayerTimesByCoords(loc.latitude, loc.longitude, method, school)
            : await fetchPrayerTimesByCity(loc.city ?? '', loc.country ?? '', method, school);

        if (requestId !== fetchSeqRef.current) return;
        setPrayerResult(result);
        setCountdown(computeNextPrayerCountdown(result.entries, result.timezone));
      } catch (err: unknown) {
        if (requestId !== fetchSeqRef.current) return;
        setTimingsError(
          err instanceof Error ? err.message : 'تعذر جلب مواقيت الصلاة. حاول مرة أخرى.',
        );
      } finally {
        if (requestId === fetchSeqRef.current) {
          setLoadingTimings(false);
        }
      }
    },
    [],
  );

  // Re-fetch automatically when session location or Fiqh preferences change
  useEffect(() => {
    if (!sessionLocation) return;
    void loadTimings(
      sessionLocation,
      settings.prayerCalculationMethod,
      settings.asrSchool,
    );
  }, [
    sessionLocation,
    settings.prayerCalculationMethod,
    settings.asrSchool,
    loadTimings,
  ]);

  // Global 1-second countdown ticker + one-time-per-prayer arrival detection
  useEffect(() => {
    if (!prayerResult) {
      setCountdown(null);
      return;
    }

    const updateTick = () => {
      const next = computeNextPrayerCountdown(prayerResult.entries, prayerResult.timezone);
      setCountdown(next);

      if (next.activeArrivedPrayer) {
        const eventKey = getPrayerArrivalEventKey(
          prayerResult.timezone,
          prayerResult.gregorianDate,
          next.activeArrivedPrayer.key,
        );
        if (!notifiedKeysRef.current.has(eventKey)) {
          notifiedKeysRef.current.add(eventKey);
          setArrivedPrayerAlert({
            key: eventKey,
            prayer: next.activeArrivedPrayer,
            triggeredAt: Date.now(),
          });
        }
      }
    };

    updateTick();
    const timer = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(timer);
  }, [prayerResult]);

  const requestGpsLocation = useCallback(() => {
    setLocationError(null);
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setLocationError('المتصفح لا يدعم تحديد الموقع الجغرافي. استخدم الإدخال اليدوي أدناه.');
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        setGpsLoading(false);
        setSessionLocation({
          source: 'gps',
          label: `الموقع الحالي (${toArabicDigits(lat)}°، ${toArabicDigits(lon)}°)`,
          latitude: lat,
          longitude: lon,
        });
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setLocationError(
            'تم رفض إذن الموقع الجغرافي. يمكنك إدخال المدينة والدولة أو الإحداثيات يدويًا أدناه.',
          );
        } else {
          setLocationError('تعذر تحديد موقعك تلقائيًا حاليًا. استخدم الإدخال اليدوي أدناه.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  }, []);

  const setManualCityLocation = useCallback((cityRaw: string, countryRaw: string): boolean => {
    setLocationError(null);
    const city = cityRaw.trim();
    const country = countryRaw.trim();
    if (!city || !country) {
      setLocationError('يرجى إدخال اسم المدينة واسم الدولة معًا.');
      return false;
    }
    setSessionLocation({
      source: 'city',
      label: `${city}، ${country}`,
      latitude: null,
      longitude: null,
      city,
      country,
    });
    return true;
  }, []);

  const setManualCoordsLocation = useCallback((latRaw: string, lonRaw: string): boolean => {
    setLocationError(null);
    const lat = Number(latRaw);
    const lon = Number(lonRaw);
    if (
      latRaw.trim() === '' ||
      lonRaw.trim() === '' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setLocationError('يرجى إدخال إحداثيات صحيحة (خط العرض بين 90- و90، وخط الطول بين 180- و180).');
      return false;
    }

    setSessionLocation({
      source: 'coords',
      label: `إحداثيات (${toArabicDigits(lat.toFixed(4))}°، ${toArabicDigits(lon.toFixed(4))}°)`,
      latitude: lat,
      longitude: lon,
    });
    return true;
  }, []);

  const clearLocationError = useCallback(() => {
    setLocationError(null);
  }, []);

  const retryFetchTimings = useCallback(() => {
    if (!sessionLocation) return;
    void loadTimings(
      sessionLocation,
      settings.prayerCalculationMethod,
      settings.asrSchool,
    );
  }, [sessionLocation, settings.prayerCalculationMethod, settings.asrSchool, loadTimings]);

  const dismissPrayerAlert = useCallback(() => {
    setArrivedPrayerAlert(null);
  }, []);

  return (
    <PrayerContext.Provider
      value={{
        sessionLocation,
        prayerResult,
        countdown,
        loadingTimings,
        timingsError,
        gpsLoading,
        locationError,
        arrivedPrayerAlert,
        requestGpsLocation,
        setManualCityLocation,
        setManualCoordsLocation,
        clearLocationError,
        retryFetchTimings,
        dismissPrayerAlert,
      }}
    >
      {children}
    </PrayerContext.Provider>
  );
}
