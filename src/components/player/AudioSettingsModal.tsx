import { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Headphones,
  MonitorSmartphone,
  Settings,
  X,
} from 'lucide-react';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { useSettings } from '../../hooks/useSettings';
import type { WakeLockMode } from '../../types/quran';

interface AudioSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const WAKE_LOCK_OPTIONS: readonly {
  value: WakeLockMode;
  label: string;
  description: string;
}[] = [
  {
    value: 'off',
    label: 'إيقاف',
    description: 'اترك سلوك إطفاء الشاشة الافتراضي للجهاز والنظام.',
  },
  {
    value: 'during-audio',
    label: 'أثناء التلاوة فقط',
    description: 'تبقى الشاشة مضاءة تلقائيًا ما دامت التلاوة الصوتية قيد التشغيل.',
  },
  {
    value: 'always-reading',
    label: 'أثناء القراءة والتلاوة',
    description: 'تبقى الشاشة مضاءة طوال وجودك في التطبيق أثناء القراءة أو الاستماع.',
  },
];

export function AudioSettingsModal({ isOpen, onClose }: AudioSettingsModalProps) {
  const { settings, setBackgroundPlayback, setWakeLockMode } = useSettings();
  const { wakeLockStatus, wakeLockNotice } = useAudioPlayer();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="audio-settings-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 id="audio-settings-title" className="text-base font-bold">
              إعدادات الصوت والخلفية والشاشة
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق إعدادات الصوت"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Background Playback Toggle */}
        <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5 space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Headphones className="h-4 w-4 shrink-0 mt-1 text-[var(--accent-primary)]" />
              <div>
                <label
                  htmlFor="bg-playback-toggle"
                  className="text-sm font-bold text-[var(--text-primary)] cursor-pointer"
                >
                  استمرار التلاوة في الخلفية وعند قفل الشاشة
                </label>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  يعرض بيانات السورة والآية والقارئ على شاشة القفل (Media Session) ويواصل الانتقال التلقائي للآية التالية ما دام المتصفح يسمح بذلك.
                </p>
              </div>
            </div>

            <input
              id="bg-playback-toggle"
              type="checkbox"
              checked={settings.backgroundPlayback}
              onChange={(e) => setBackgroundPlayback(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded accent-[var(--accent-primary)] cursor-pointer"
            />
          </div>
        </section>

        {/* Screen Wake Lock Mode */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MonitorSmartphone className="h-4 w-4 text-[var(--accent-gold)]" />
              <h3 className="text-sm font-bold">إبقاء الشاشة مضاءة (Wake Lock)</h3>
            </div>
            {wakeLockStatus === 'active' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3 w-3" />
                نشط الآن
              </span>
            )}
          </div>

          <div className="space-y-2" role="radiogroup" aria-label="وضع إبقاء الشاشة مضاءة">
            {WAKE_LOCK_OPTIONS.map((opt) => {
              const selected = settings.wakeLockMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setWakeLockMode(opt.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-start transition-colors cursor-pointer ${
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    {opt.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>

          {wakeLockNotice && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl bg-amber-500/12 px-3 py-2.5 text-xs font-medium text-amber-800 dark:text-amber-300"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{wakeLockNotice}</span>
            </div>
          )}
        </section>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
          >
            تم
          </button>
        </div>
      </div>
    </div>
  );
}
