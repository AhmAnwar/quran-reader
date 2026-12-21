import { useEffect } from 'react';
import { BellRing, Clock, X } from 'lucide-react';
import { usePrayer } from '../../hooks/usePrayer';
import { useSettings } from '../../hooks/useSettings';

interface PrayerArrivalToastProps {
  onOpenPrayerSection: () => void;
}

const AUTO_DISMISS_MS = 20000;

/**
 * Gentle, non-blocking in-page banner/toast shown when a mandatory prayer
 * enters during the active session. Completely decoupled from AudioPlayerContext
 * so Quran recitation continues uninterrupted.
 */
export function PrayerArrivalToast({ onOpenPrayerSection }: PrayerArrivalToastProps) {
  const { arrivedPrayerAlert, dismissPrayerAlert } = usePrayer();
  const { settings } = useSettings();

  useEffect(() => {
    if (!arrivedPrayerAlert) return;
    const timer = window.setTimeout(() => {
      dismissPrayerAlert();
    }, AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [arrivedPrayerAlert, dismissPrayerAlert]);

  if (!arrivedPrayerAlert) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        top: settings.headerCollapsed
          ? 'calc(env(safe-area-inset-top, 0px) + 3.75rem)'
          : 'calc(var(--header-height, 6.25rem) + 0.75rem)',
      }}
      className="fixed inset-x-3 sm:inset-x-auto sm:end-5 sm:w-96 z-50 rounded-2xl border border-[var(--accent-gold)]/55 bg-[var(--bg-surface)]/95 p-3.5 shadow-xl backdrop-blur transition-[top] duration-200"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]">
          <BellRing className="h-5 w-5" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-[var(--text-primary)]">
            حان الآن وقت صلاة {arrivedPrayerAlert.prayer.nameAr}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            <span>الساعة {arrivedPrayerAlert.prayer.time12}</span>
          </p>

          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dismissPrayerAlert();
                onOpenPrayerSection();
              }}
              className="inline-flex min-h-[38px] items-center rounded-lg bg-[var(--accent-primary)]/12 px-3 py-1.5 text-xs font-bold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer"
            >
              عرض مواقيت اليوم
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={dismissPrayerAlert}
          aria-label="إغلاق تنبيه وقت الصلاة"
          className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
