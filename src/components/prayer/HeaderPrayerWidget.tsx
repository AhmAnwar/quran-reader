import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Clock, Compass, Loader2, MapPin, RefreshCw, X } from 'lucide-react';
import { usePrayer } from '../../hooks/usePrayer';
import { formatCountdownCompact } from '../../utils/prayerFormatting';

interface HeaderPrayerWidgetProps {
  onNavigateToPrayer: () => void;
}

export function HeaderPrayerWidget({ onNavigateToPrayer }: HeaderPrayerWidgetProps) {
  const {
    sessionLocation,
    prayerResult,
    countdown,
    loadingTimings,
    timingsError,
    retryFetchTimings,
  } = usePrayer();

  const [popoverOpen, setPopoverOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close popover on outside click or Escape
  useEffect(() => {
    if (!popoverOpen) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setPopoverOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPopoverOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  const handleGoToPrayer = () => {
    setPopoverOpen(false);
    onNavigateToPrayer();
  };

  // Case 1: No session location chosen yet (privacy-first: never stored in localStorage)
  if (!sessionLocation) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2">
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)] min-w-0">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
          <span className="truncate">حدد موقعك لعرض الصلاة القادمة</span>
        </div>

        <button
          type="button"
          onClick={handleGoToPrayer}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-primary)]/10 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer"
        >
          <Compass className="h-3.5 w-3.5" />
          <span>تحديد الموقع</span>
        </button>
      </div>
    );
  }

  // Case 2: Initial loading for chosen session location
  if (loadingTimings && !countdown) {
    return (
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-1.5">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
          <span>جاري حساب مواقيت الصلاة...</span>
        </div>
        <button
          type="button"
          onClick={handleGoToPrayer}
          className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
        >
          الصلاة والقبلة
        </button>
      </div>
    );
  }

  // Case 3: Fetch failed without existing timings
  if (timingsError && (!prayerResult || !countdown)) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2 text-xs">
        <span className="text-rose-600 dark:text-rose-400">تعذر جلب المواقيت للعدّ التنازلي</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={retryFetchTimings}
            className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-canvas)] cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" />
            <span>إعادة المحاولة</span>
          </button>
          <button
            type="button"
            onClick={handleGoToPrayer}
            className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
          >
            تغيير الموقع
          </button>
        </div>
      </div>
    );
  }

  if (!countdown || !prayerResult) {
    return null;
  }

  const compactTime = formatCountdownCompact(countdown);

  return (
    <div
      ref={containerRef}
      className="relative flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/60 pt-2"
    >
      <button
        type="button"
        onClick={() => setPopoverOpen((prev) => !prev)}
        aria-expanded={popoverOpen}
        aria-haspopup="dialog"
        aria-label={`الصلاة القادمة ${countdown.nextPrayer.nameAr} بعد ${compactTime}. اضغط لعرض مواقيت اليوم`}
        className="inline-flex items-center gap-2 rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--bg-elevated)] px-3 py-1 text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
      >
        <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
        <span className="font-bold text-[var(--accent-primary)]">
          {countdown.nextPrayer.nameAr}
        </span>
        <span dir="ltr" className="font-bold tabular-nums text-[var(--text-primary)]">
          {compactTime}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform ${
            popoverOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <button
        type="button"
        onClick={handleGoToPrayer}
        className="inline-flex shrink-0 items-center gap-1 text-[11px] sm:text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
      >
        <MapPin className="h-3.5 w-3.5" />
        <span className="max-w-[140px] sm:max-w-[240px] truncate">{sessionLocation.label}</span>
      </button>

      {popoverOpen && (
        <div
          role="dialog"
          aria-label="مواقيت الصلاة اليوم"
          className="absolute top-full mt-2 start-0 end-0 sm:end-auto sm:w-[22rem] z-50 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xl space-y-3"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[var(--border-subtle)]/70 pb-2.5">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                مواقيت الصلاة اليوم
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {sessionLocation.label} • {prayerResult.hijriDateAr}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPopoverOpen(false)}
              aria-label="إغلاق مواقيت اليوم"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            {prayerResult.entries.map((entry) => {
              const isNext = countdown.nextPrayer.key === entry.key;
              return (
                <div
                  key={entry.key}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs sm:text-sm ${
                    isNext
                      ? 'border border-[var(--accent-primary)]/40 bg-[var(--bg-active-ayah)] font-bold'
                      : 'bg-[var(--bg-canvas)]/70'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--text-primary)]">{entry.nameAr}</span>
                    {isNext && (
                      <span className="rounded-md bg-[var(--accent-primary)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-primary)]">
                        القادمة
                      </span>
                    )}
                  </div>
                  <span className="tabular-nums font-semibold text-[var(--accent-primary)]">
                    {entry.time12}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleGoToPrayer}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
          >
            <Compass className="h-4 w-4" />
            <span>فتح صفحة الصلاة والقبلة</span>
          </button>
        </div>
      )}
    </div>
  );
}
