import { useCallback, useEffect, useState } from 'react';
import { Compass, Info, Navigation, RotateCw } from 'lucide-react';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { calculateQiblaInfo } from '../../utils/qiblaMath';

interface QiblaCompassProps {
  latitude: number | null;
  longitude: number | null;
  locationLabel: string;
}

type SensorStatus = 'idle' | 'listening' | 'needs-permission' | 'denied' | 'unsupported';

interface ExtendedDeviceOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function QiblaCompass({
  latitude,
  longitude,
  locationLabel,
}: QiblaCompassProps) {
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorStatus, setSensorStatus] = useState<SensorStatus>('idle');

  const hasOrientationApi =
    typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;

  const needsExplicitPermission =
    hasOrientationApi &&
    typeof (DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission)
      .requestPermission === 'function';

  const startListening = useCallback(() => {
    if (!hasOrientationApi) {
      setSensorStatus('unsupported');
      return;
    }

    setSensorStatus('listening');
    let receivedValidHeading = false;

    const handleOrientation = (rawEvent: Event) => {
      const event = rawEvent as ExtendedDeviceOrientationEvent;
      let nextHeading: number | null = null;

      if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
        nextHeading = event.webkitCompassHeading;
      } else if (typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
        // Standard alpha is counter-clockwise from North when absolute or relative
        nextHeading = (360 - event.alpha) % 360;
      }

      if (nextHeading !== null) {
        receivedValidHeading = true;
        setHeading(Math.round(nextHeading * 10) / 10);
      }
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation, true);
    window.addEventListener('deviceorientation', handleOrientation, true);

    const fallbackTimer = window.setTimeout(() => {
      if (!receivedValidHeading) {
        setSensorStatus('unsupported');
      }
    }, 2000);

    return () => {
      window.clearTimeout(fallbackTimer);
      window.removeEventListener('deviceorientationabsolute', handleOrientation, true);
      window.removeEventListener('deviceorientation', handleOrientation, true);
    };
  }, [hasOrientationApi]);

  useEffect(() => {
    if (latitude === null || longitude === null) return;
    if (!hasOrientationApi) {
      setSensorStatus('unsupported');
      return;
    }
    if (needsExplicitPermission) {
      setSensorStatus('needs-permission');
      return;
    }
    return startListening();
  }, [latitude, longitude, hasOrientationApi, needsExplicitPermission, startListening]);

  const handleRequestIosPermission = async () => {
    const devEvent = DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof devEvent.requestPermission !== 'function') {
      startListening();
      return;
    }
    try {
      const result = await devEvent.requestPermission();
      if (result === 'granted') {
        startListening();
      } else {
        setSensorStatus('denied');
      }
    } catch {
      setSensorStatus('denied');
    }
  };

  if (latitude === null || longitude === null) {
    return (
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-[var(--accent-gold)]" />
          <h3 className="text-base font-bold">اتجاه القبلة والبوصلة</h3>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          حدّد موقعك (عبر GPS أو اسم المدينة والدولة أو الإحداثيات) لعرض زاوية القبلة بدقة ورسم البوصلة التفاعلية.
        </div>
      </section>
    );
  }

  const qibla = calculateQiblaInfo(latitude, longitude);
  const dialRotation = heading !== null ? -heading : 0;
  const qiblaNeedleRotation = qibla.bearingDegrees + dialRotation;
  const angularDiff =
    heading !== null
      ? Math.abs(((qibla.bearingDegrees - heading + 540) % 360) - 180)
      : null;
  const isAligned = angularDiff !== null && angularDiff <= 5;

  return (
    <section
      aria-labelledby="qibla-heading"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-3">
        <div className="flex items-center gap-2">
          <Compass className="h-5 w-5 text-[var(--accent-gold)]" />
          <div>
            <h3 id="qibla-heading" className="text-base font-bold">
              اتجاه القبلة والبوصلة التفاعلية
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)]">
              الموقع: {locationLabel}
            </p>
          </div>
        </div>

        <span className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-bold text-[var(--accent-primary)]">
          {toArabicDigits(qibla.bearingDegrees)}° {qibla.compassDirectionAr}
        </span>
      </div>

      {/* Angle & Distance Summary */}
      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3">
          <span className="block text-[11px] text-[var(--text-secondary)]">
            الزاوية من الشمال الحقيقي
          </span>
          <strong className="text-lg font-bold text-[var(--accent-primary)] tabular-nums">
            {toArabicDigits(qibla.bearingDegrees)}°
          </strong>
          <span className="block text-xs font-semibold text-[var(--text-primary)]">
            {qibla.compassDirectionAr}
          </span>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3">
          <span className="block text-[11px] text-[var(--text-secondary)]">
            المسافة إلى الكعبة المشرفة
          </span>
          <strong className="text-lg font-bold text-[var(--accent-gold)] tabular-nums">
            {qibla.isAtKaabaVicinity ? 'في محيط الحرم' : `${toArabicDigits(qibla.distanceKm)} كم`}
          </strong>
          <span className="block text-[11px] text-[var(--text-secondary)]">
            ٢١.٤٢٢٥° ش ، ٣٩.٨٢٦٢° ق
          </span>
        </div>
      </div>

      {/* Interactive SVG Compass */}
      <div className="flex flex-col items-center justify-center py-2">
        <div
          className={`relative flex items-center justify-center rounded-full p-2 transition-shadow ${
            isAligned ? 'ring-4 ring-emerald-500/35' : ''
          }`}
        >
          <svg
            viewBox="0 0 260 260"
            className="h-56 w-56 sm:h-64 sm:w-64 select-none"
            role="img"
            aria-label={`بوصلة القبلة: ${qibla.bearingDegrees} درجة ${qibla.compassDirectionAr}`}
          >
            {/* Outer compass ring */}
            <circle
              cx="130"
              cy="130"
              r="118"
              fill="var(--bg-canvas)"
              stroke="var(--border-subtle)"
              strokeWidth="2.5"
            />
            <circle
              cx="130"
              cy="130"
              r="98"
              fill="none"
              stroke="var(--border-subtle)"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Rotating North/Cardinal Dial */}
            <g transform={`rotate(${dialRotation} 130 130)`}>
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={deg}
                  x1="130"
                  y1="14"
                  x2="130"
                  y2={deg % 90 === 0 ? '26' : '21'}
                  stroke={deg === 0 ? 'var(--accent-gold)' : 'var(--text-secondary)'}
                  strokeWidth={deg % 90 === 0 ? '2.5' : '1.2'}
                  transform={`rotate(${deg} 130 130)`}
                />
              ))}

              <text
                x="130"
                y="42"
                textAnchor="middle"
                fill="var(--accent-gold)"
                fontSize="14"
                fontWeight="700"
              >
                ش
              </text>
              <text
                x="222"
                y="135"
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="13"
                fontWeight="600"
              >
                ق
              </text>
              <text
                x="130"
                y="229"
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="13"
                fontWeight="600"
              >
                ج
              </text>
              <text
                x="38"
                y="135"
                textAnchor="middle"
                fill="var(--text-secondary)"
                fontSize="13"
                fontWeight="600"
              >
                غ
              </text>
            </g>

            {/* Qibla Bearing Needle */}
            <g transform={`rotate(${qiblaNeedleRotation} 130 130)`}>
              {/* Tail */}
              <line
                x1="130"
                y1="130"
                x2="130"
                y2="195"
                stroke="var(--text-secondary)"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.45"
              />
              {/* Main Qibla Pointer */}
              <line
                x1="130"
                y1="130"
                x2="130"
                y2="46"
                stroke="var(--accent-primary)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Arrowhead / Kaaba Marker */}
              <polygon
                points="130,30 120,52 140,52"
                fill="var(--accent-primary)"
              />
              {/* Kaaba badge */}
              <rect
                x="122"
                y="56"
                width="16"
                height="16"
                rx="3"
                fill="#1F2421"
                stroke="var(--accent-gold)"
                strokeWidth="2"
              />
            </g>

            {/* Center pivot */}
            <circle cx="130" cy="130" r="8" fill="var(--accent-gold)" />
            <circle cx="130" cy="130" r="3.5" fill="var(--bg-surface)" />
          </svg>
        </div>

        {isAligned && (
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Navigation className="h-3.5 w-3.5" />
            <span>أنت متجه نحو القبلة تقريبًا</span>
          </div>
        )}
      </div>

      {/* Sensor Status / Calibration / Permission Guidance */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3 text-xs space-y-2">
        {sensorStatus === 'needs-permission' && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[var(--text-secondary)]">
              لتدوير البوصلة حيًا مع حركة الهاتف، اسمح بالوصول إلى مستشعر الاتجاه.
            </span>
            <button
              type="button"
              onClick={() => void handleRequestIosPermission()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] cursor-pointer"
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>تفعيل مستشعر البوصلة</span>
            </button>
          </div>
        )}

        {sensorStatus === 'listening' && heading !== null && (
          <div className="flex items-start gap-2 text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-primary)]" />
            <span>
              البوصلة الحية نشطة (اتجاه الجهاز: {toArabicDigits(heading)}°). حرّك الهاتف على شكل رقم ٨ لمعايرة المستشعر عند الحاجة.
            </span>
          </div>
        )}

        {sensorStatus === 'denied' && (
          <div className="flex items-start gap-2 text-amber-700 dark:text-amber-300">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              تم رفض إذن مستشعر الاتجاه — يوضح الرسم أعلاه زاوية القبلة ({toArabicDigits(qibla.bearingDegrees)}°) بالنسبة للشمال الحقيقي.
            </span>
          </div>
        )}

        {(sensorStatus === 'unsupported' || (sensorStatus === 'listening' && heading === null)) && (
          <div className="flex items-start gap-2 text-[var(--text-secondary)]">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-gold)]" />
            <span>
              لا يتوفر مستشعر اتجاه حي على هذا الجهاز أو المتصفح؛ يعرض الرسم اتجاه القبلة ({toArabicDigits(qibla.bearingDegrees)}° {qibla.compassDirectionAr}) بالنسبة للشمال الحقيقي (ش).
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
