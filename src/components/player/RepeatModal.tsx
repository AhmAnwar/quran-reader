import { useEffect, useState, type FormEvent } from 'react';
import { Infinity as InfinityIcon, Repeat, X } from 'lucide-react';
import { getSurahMeta } from '../../data/surahMeta';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import type { RepeatCountOption } from '../../types/quran';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface RepeatModalProps {
  isOpen: boolean;
  fallbackSurahNumber?: number;
  onClose: () => void;
}

const COUNT_OPTIONS: readonly { value: RepeatCountOption; label: string }[] = [
  { value: 1, label: 'مرة واحدة' },
  { value: 3, label: '٣ مرات' },
  { value: 5, label: '٥ مرات' },
  { value: 'infinite', label: 'تكرار مستمر' },
];

export function RepeatModal({
  isOpen,
  fallbackSurahNumber = 1,
  onClose,
}: RepeatModalProps) {
  const {
    currentAyah,
    repeatSettings,
    updateRepeatSettings,
    startRangePlayback,
  } = useAudioPlayer();

  const [mode, setMode] = useState(repeatSettings.mode);
  const [singleCount, setSingleCount] = useState<RepeatCountOption>(repeatSettings.singleCount);
  const [rangeStart, setRangeStart] = useState<string>(String(repeatSettings.rangeStart));
  const [rangeEnd, setRangeEnd] = useState<string>(String(repeatSettings.rangeEnd));
  const [rangeCycles, setRangeCycles] = useState<RepeatCountOption>(repeatSettings.rangeCycles);
  const [error, setError] = useState<string | null>(null);

  const activeSurahNumber = currentAyah?.surahNumber ?? fallbackSurahNumber;
  const surahMeta = getSurahMeta(activeSurahNumber);
  const maxAyahs = surahMeta?.numberOfAyahs ?? 286;

  useEffect(() => {
    if (isOpen) {
      setMode(repeatSettings.mode);
      setSingleCount(repeatSettings.singleCount);
      setRangeStart(String(repeatSettings.rangeStart));
      setRangeEnd(String(Math.min(repeatSettings.rangeEnd, maxAyahs)));
      setRangeCycles(repeatSettings.rangeCycles);
      setError(null);
    }
  }, [isOpen, repeatSettings, maxAyahs]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'none') {
      updateRepeatSettings({
        ...repeatSettings,
        mode: 'none',
      });
      onClose();
      return;
    }

    if (mode === 'single') {
      updateRepeatSettings({
        ...repeatSettings,
        mode: 'single',
        singleCount,
      });
      onClose();
      return;
    }

    const start = Number(rangeStart);
    const end = Number(rangeEnd);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > maxAyahs) {
      setError(`يرجى إدخال أرقام آيات صحيحة بين ١ و ${toArabicDigits(maxAyahs)}.`);
      return;
    }
    if (start > end) {
      setError('يجب أن يكون رقم آية البداية أقل من أو مساويًا لآية النهاية.');
      return;
    }

    void startRangePlayback(start, end, rangeCycles, activeSurahNumber);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="repeat-modal-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Repeat className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 id="repeat-modal-title" className="text-base font-bold">
              وضع التكرار للحفظ والمراجعة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[var(--bg-elevated)] p-1">
            <button
              type="button"
              onClick={() => setMode('none')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'none'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              تلقائي
            </button>
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'single'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              تكرار آية
            </button>
            <button
              type="button"
              onClick={() => setMode('range')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'range'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              تكرار نطاق
            </button>
          </div>

          {mode === 'none' && (
            <p className="rounded-xl bg-[var(--bg-elevated)]/60 p-3.5 text-xs text-[var(--text-secondary)] leading-relaxed">
              التشغيل المتتابع: تنتقل التلاوة تلقائيًا من آية لأخرى ومن سورة إلى السورة التالية دون تكرار إضافي.
            </p>
          )}

          {mode === 'single' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold">عدد مرات تكرار الآية الحالية:</p>
              <div className="grid grid-cols-2 gap-2">
                {COUNT_OPTIONS.map((opt) => (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setSingleCount(opt.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                      singleCount === opt.value
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {opt.value === 'infinite' && <InfinityIcon className="h-3.5 w-3.5" />}
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {mode === 'range' && (
            <div className="space-y-3">
              {surahMeta && (
                <p className="text-xs text-[var(--text-secondary)]">
                  النطاق داخل <strong>{surahMeta.name}</strong> (من ١ إلى {toArabicDigits(maxAyahs)})
                </p>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="range-start" className="block text-xs font-semibold mb-1">
                    من آية
                  </label>
                  <input
                    id="range-start"
                    type="number"
                    min={1}
                    max={maxAyahs}
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="range-end" className="block text-xs font-semibold mb-1">
                    إلى آية
                  </label>
                  <input
                    id="range-end"
                    type="number"
                    min={1}
                    max={maxAyahs}
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-1.5">عدد دورات تكرار النطاق:</p>
                <div className="grid grid-cols-2 gap-2">
                  {COUNT_OPTIONS.map((opt) => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setRangeCycles(opt.value)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        rangeCycles === opt.value
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)]'
                      }`}
                    >
                      {opt.value === 'infinite' && <InfinityIcon className="h-3.5 w-3.5" />}
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              {mode === 'range' ? 'تطبيق وبدء التكرار' : 'تطبيق'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
