import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  BellRing,
  Clock,
  Crosshair,
  Globe,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { PRAYER_CALCULATION_METHODS } from '../../data/prayerMethods';
import { useSettings } from '../../hooks/useSettings';
import {
  computeNextPrayerCountdown,
  fetchPrayerTimesByCity,
  fetchPrayerTimesByCoords,
} from '../../services/prayerTimesService';
import type {
  AsrSchool,
  NextPrayerCountdown,
  PrayerTimesResult,
  SessionLocation,
} from '../../types/prayer';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { ErrorState } from '../common/ErrorState';
import { QiblaCompass } from './QiblaCompass';

interface PrayerSectionProps {
  hasBottomAudioBar: boolean;
}

export function PrayerSection({ hasBottomAudioBar }: PrayerSectionProps) {
  const { settings, setPrayerCalculationMethod, setAsrSchool } = useSettings();

  // Session-only location state (NEVER persisted to localStorage)
  const [sessionLocation, setSessionLocation] = useState<SessionLocation | null>(null);
  const [manualMode, setManualMode] = useState<'city' | 'coords'>('city');
  const [cityInput, setCityInput] = useState('');
  const [countryInput, setCountryInput] = useState('');
  const [latInput, setLatInput] = useState('');
  const [lonInput, setLonInput] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [prayerResult, setPrayerResult] = useState<PrayerTimesResult | null>(null);
  const [loadingTimings, setLoadingTimings] = useState(false);
  const [timingsError, setTimingsError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<NextPrayerCountdown | null>(null);

  const loadTimings = useCallback(
    async (loc: SessionLocation, method: number, school: AsrSchool) => {
      setLoadingTimings(true);
      setTimingsError(null);

      try {
        const result =
          loc.latitude !== null && loc.longitude !== null
            ? await fetchPrayerTimesByCoords(loc.latitude, loc.longitude, method, school)
            : await fetchPrayerTimesByCity(loc.city ?? '', loc.country ?? '', method, school);

        setPrayerResult(result);
        setCountdown(computeNextPrayerCountdown(result.entries, result.timezone));
      } catch (err: unknown) {
        setTimingsError(
          err instanceof Error ? err.message : 'تعذر جلب مواقيت الصلاة. حاول مرة أخرى.',
        );
      } finally {
        setLoadingTimings(false);
      }
    },
    [],
  );

  // Re-fetch automatically when calculation method or Asr school changes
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

  // Live 1-second countdown ticker
  useEffect(() => {
    if (!prayerResult) return;
    setCountdown(computeNextPrayerCountdown(prayerResult.entries, prayerResult.timezone));
    const timer = window.setInterval(() => {
      setCountdown(computeNextPrayerCountdown(prayerResult.entries, prayerResult.timezone));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [prayerResult]);

  const handleRequestGps = () => {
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
          setLocationError('تم رفض إذن الموقع الجغرافي. يمكنك إدخال المدينة والدولة أو الإحداثيات يدويًا أدناه.');
        } else {
          setLocationError('تعذر تحديد موقعك تلقائيًا حاليًا. استخدم الإدخال اليدوي أدناه.');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    setLocationError(null);

    if (manualMode === 'city') {
      const city = cityInput.trim();
      const country = countryInput.trim();
      if (!city || !country) {
        setLocationError('يرجى إدخال اسم المدينة واسم الدولة معًا.');
        return;
      }
      setSessionLocation({
        source: 'city',
        label: `${city}، ${country}`,
        latitude: null,
        longitude: null,
        city,
        country,
      });
      return;
    }

    const lat = Number(latInput);
    const lon = Number(lonInput);
    if (
      latInput.trim() === '' ||
      lonInput.trim() === '' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      lat < -90 ||
      lat > 90 ||
      lon < -180 ||
      lon > 180
    ) {
      setLocationError('يرجى إدخال إحداثيات صحيحة (خط العرض بين 90- و90، وخط الطول بين 180- و180).');
      return;
    }

    setSessionLocation({
      source: 'coords',
      label: `إحداثيات (${toArabicDigits(lat.toFixed(4))}°، ${toArabicDigits(lon.toFixed(4))}°)`,
      latitude: lat,
      longitude: lon,
    });
  };

  const resolvedLat = sessionLocation?.latitude ?? prayerResult?.resolvedLatitude ?? null;
  const resolvedLon = sessionLocation?.longitude ?? prayerResult?.resolvedLongitude ?? null;

  const formatCountdownPart = (val: number) => toArabicDigits(String(val).padStart(2, '0'));

  return (
    <main
      className={`mx-auto w-full max-w-7xl flex-1 px-3 py-5 sm:px-6 lg:px-8 space-y-5 ${
        hasBottomAudioBar ? 'pb-32' : 'pb-12'
      }`}
    >
      {/* Top Location & Fiqh Method Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Session Location Card */}
        <section
          aria-labelledby="location-card-title"
          className="lg:col-span-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-[var(--accent-primary)]" />
              <h2 id="location-card-title" className="text-base font-bold">
                الموقع الجغرافي (للجلسة الحالية فقط)
              </h2>
            </div>

            <button
              type="button"
              disabled={gpsLoading}
              onClick={handleRequestGps}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {gpsLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Crosshair className="h-4 w-4" />
              )}
              <span>تحديد موقعي تلقائيًا (GPS)</span>
            </button>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs text-[var(--text-secondary)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
            <span>
              خصوصية الموقع: لا تُحفظ إحداثياتك أو مدينتك في المتصفح وتُمسح تلقائيًا عند إغلاق الصفحة.
            </span>
          </div>

          {/* Manual Entry Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => {
                setManualMode('city');
                setLocationError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                manualMode === 'city'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              المدينة والدولة
            </button>
            <button
              type="button"
              onClick={() => {
                setManualMode('coords');
                setLocationError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                manualMode === 'coords'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              خط العرض والطول
            </button>
          </div>

          <form onSubmit={handleManualSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            {manualMode === 'city' ? (
              <>
                <div className="sm:col-span-5">
                  <label htmlFor="prayer-city" className="block text-[11px] font-semibold mb-1">
                    المدينة
                  </label>
                  <input
                    id="prayer-city"
                    type="text"
                    value={cityInput}
                    onChange={(e) => setCityInput(e.target.value)}
                    placeholder="مثال: Cairo أو القاهرة"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:text-sm focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="prayer-country" className="block text-[11px] font-semibold mb-1">
                    الدولة
                  </label>
                  <input
                    id="prayer-country"
                    type="text"
                    value={countryInput}
                    onChange={(e) => setCountryInput(e.target.value)}
                    placeholder="مثال: Egypt أو مصر"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:text-sm focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </>
            ) : (
              <>
                <div className="sm:col-span-5">
                  <label htmlFor="prayer-lat" className="block text-[11px] font-semibold mb-1">
                    خط العرض (Latitude)
                  </label>
                  <input
                    id="prayer-lat"
                    dir="ltr"
                    type="number"
                    step="any"
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                    placeholder="30.0444"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:text-sm text-start focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="prayer-lon" className="block text-[11px] font-semibold mb-1">
                    خط الطول (Longitude)
                  </label>
                  <input
                    id="prayer-lon"
                    dir="ltr"
                    type="number"
                    step="any"
                    value={lonInput}
                    onChange={(e) => setLonInput(e.target.value)}
                    placeholder="31.2357"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:text-sm text-start focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 px-3 py-2 text-xs sm:text-sm font-bold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer"
              >
                عرض
              </button>
            </div>
          </form>

          {locationError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {locationError}
            </p>
          )}
        </section>

        {/* Calculation Method & Asr School Settings (Persisted in localStorage) */}
        <section
          aria-labelledby="fiqh-settings-title"
          className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-[var(--accent-gold)]" />
            <div>
              <h2 id="fiqh-settings-title" className="text-base font-bold">
                إعدادات الحساب الفقهي
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                تُحفظ هذه التفضيلات محليًا في متصفحك
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="prayer-method-select" className="block text-xs font-semibold mb-1.5">
              طريقة الحساب
            </label>
            <select
              id="prayer-method-select"
              value={settings.prayerCalculationMethod}
              onChange={(e) => setPrayerCalculationMethod(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs sm:text-sm font-medium focus:border-[var(--accent-primary)] focus:outline-none cursor-pointer"
            >
              {PRAYER_CALCULATION_METHODS.map((method) => (
                <option key={method.id} value={method.id}>
                  {method.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold mb-1.5">مذهب صلاة العصر</p>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="مذهب صلاة العصر">
              <button
                type="button"
                role="radio"
                aria-checked={settings.asrSchool === 0}
                onClick={() => setAsrSchool(0)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  settings.asrSchool === 0
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                الجمهور (الشافعي/المالكي/الحنبلي)
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={settings.asrSchool === 1}
                onClick={() => setAsrSchool(1)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  settings.asrSchool === 1
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                المذهب الحنفي
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Gentle In-Page Prayer Arrival Alert */}
      {countdown?.activeArrivedPrayer && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border border-[var(--accent-gold)]/45 bg-[var(--accent-gold)]/12 px-4 py-3 text-sm font-bold text-[var(--text-primary)] shadow-xs"
        >
          <BellRing className="h-5 w-5 shrink-0 text-[var(--accent-gold)]" />
          <span>
            حان الآن وقت صلاة {countdown.activeArrivedPrayer.nameAr} (
            {countdown.activeArrivedPrayer.time12})
          </span>
        </div>
      )}

      {/* Main Content: Prayer Times & Qibla Compass */}
      {!sessionLocation ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-2 shadow-xs">
          <Clock className="mx-auto h-8 w-8 text-[var(--accent-primary)] opacity-80" />
          <h3 className="text-base font-bold">اختر موقعك لعرض المواقيت واتجاه القبلة</h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-lg mx-auto">
            اضغط على «تحديد موقعي تلقائيًا (GPS)» أو أدخل مدينتك ودولتك (أو الإحداثيات) أعلاه لجلب مواقيت الصلاة من AlAdhan API وحساب زاوية القبلة بدقة.
          </p>
        </div>
      ) : loadingTimings ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center space-y-3 shadow-xs">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[var(--accent-primary)]" />
          <p className="text-sm font-medium">جاري جلب مواقيت الصلاة لـ {sessionLocation.label}...</p>
        </div>
      ) : timingsError || !prayerResult ? (
        <ErrorState
          message={timingsError ?? 'تعذر جلب مواقيت الصلاة.'}
          onRetry={() =>
            void loadTimings(
              sessionLocation,
              settings.prayerCalculationMethod,
              settings.asrSchool,
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Prayer Times Column */}
          <div className="lg:col-span-7 space-y-4">
            {/* Next Prayer Countdown Banner */}
            {countdown && (
              <section
                aria-label="الصلاة القادمة والعد التنازلي"
                className="rounded-2xl border border-[var(--accent-primary)]/35 bg-gradient-to-l from-[var(--bg-surface)] to-[var(--bg-elevated)] p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[var(--accent-primary)]">
                      الصلاة القادمة {countdown.isTomorrow ? '(غدًا)' : ''}
                    </p>
                    <h3 className="text-2xl font-bold mt-0.5">
                      {countdown.nextPrayer.nameAr} — {countdown.nextPrayer.time12}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {prayerResult.hijriDateAr} • {prayerResult.timezone}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-center min-w-40">
                    <span className="block text-[11px] text-[var(--text-secondary)] mb-0.5">
                      الوقت المتبقي
                    </span>
                    <p
                      dir="ltr"
                      className="text-xl sm:text-2xl font-bold tabular-nums text-[var(--accent-primary)]"
                    >
                      {formatCountdownPart(countdown.hours)}:
                      {formatCountdownPart(countdown.minutes)}:
                      {formatCountdownPart(countdown.seconds)}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* 6 Prayer Cards Grid */}
            <section
              aria-labelledby="prayer-times-list-title"
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-3">
                <div>
                  <h3 id="prayer-times-list-title" className="text-base font-bold">
                    مواقيت الصلاة اليوم
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {sessionLocation.label} • {prayerResult.gregorianDate}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    void loadTimings(
                      sessionLocation,
                      settings.prayerCalculationMethod,
                      settings.asrSchool,
                    )
                  }
                  aria-label="تحديث مواقيت الصلاة"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>تحديث</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {prayerResult.entries.map((entry) => {
                  const isNext = countdown?.nextPrayer.key === entry.key;
                  return (
                    <div
                      key={entry.key}
                      className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors ${
                        isNext
                          ? 'border-[var(--accent-primary)] bg-[var(--bg-active-ayah)] ring-1 ring-[var(--accent-primary)]/20'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-[var(--text-primary)]">
                          {entry.nameAr}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {isNext ? 'الصلاة القادمة' : entry.isMandatory ? 'صلاة مفروضة' : 'وقت الشروق'}
                        </p>
                      </div>

                      <div className="text-end">
                        <p className="text-base font-bold text-[var(--accent-primary)] tabular-nums">
                          {entry.time12}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {toArabicDigits(entry.time24)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Qibla Compass Column */}
          <div className="lg:col-span-5">
            <QiblaCompass
              latitude={resolvedLat}
              longitude={resolvedLon}
              locationLabel={sessionLocation.label}
            />
          </div>
        </div>
      )}
    </main>
  );
}
