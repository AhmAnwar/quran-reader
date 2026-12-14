import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Loader2,
  Moon,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import { fetchAyahTafsir } from '../../services/quranApi';
import type { ShareCardTheme, SharePayload } from '../../types/share';
import { formatShareText, renderShareCard } from '../../utils/shareCardCanvas';

interface ShareModalProps {
  payload: SharePayload | null;
  onClose: () => void;
}

export function ShareModal({ payload, onClose }: ShareModalProps) {
  const { settings } = useSettings();
  const [cardTheme, setCardTheme] = useState<ShareCardTheme>(settings.theme);
  const [includeTafsir, setIncludeTafsir] = useState(false);
  const [tafsirText, setTafsirText] = useState<string>('');
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [cardDataUrl, setCardDataUrl] = useState<string | null>(null);
  const [cardRendering, setCardRendering] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);

  // Reset modal options when a new payload opens
  useEffect(() => {
    if (!payload) return;
    setCardTheme(settings.theme);
    setIncludeTafsir(false);
    setTafsirText('');
    setCopied(false);
    setShareError(null);
  }, [payload, settings.theme]);

  // Close on Escape
  useEffect(() => {
    if (!payload) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [payload, onClose]);

  // Fetch Al-Muyassar Tafsir if requested for an Ayah
  useEffect(() => {
    if (!payload || payload.kind !== 'ayah' || !includeTafsir) {
      return;
    }
    let active = true;
    setTafsirLoading(true);

    fetchAyahTafsir(payload.surahNumber, payload.ayahNumber)
      .then((res) => {
        if (!active) return;
        setTafsirText(res.muyassar);
        setTafsirLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setTafsirText('');
        setTafsirLoading(false);
      });

    return () => {
      active = false;
    };
  }, [payload, includeTafsir]);

  // Render PNG card on local Canvas whenever payload, theme, or tafsir changes
  useEffect(() => {
    if (!payload) {
      setCardDataUrl(null);
      return;
    }
    let active = true;
    setCardRendering(true);

    const activeTafsir =
      payload.kind === 'ayah' && includeTafsir && !tafsirLoading ? tafsirText : undefined;

    renderShareCard(payload, cardTheme, { tafsirText: activeTafsir })
      .then((result) => {
        if (!active) return;
        setCardDataUrl(result.dataUrl);
        setCardRendering(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setShareError(err instanceof Error ? err.message : 'تعذر توليد بطاقة الصورة.');
        setCardRendering(false);
      });

    return () => {
      active = false;
    };
  }, [payload, cardTheme, includeTafsir, tafsirLoading, tafsirText]);

  if (!payload) return null;

  const formattedText = formatShareText(
    payload,
    payload.kind === 'ayah' && includeTafsir ? tafsirText : undefined,
  );

  const fileName = (() => {
    if (payload.kind === 'ayah') {
      return `quran-${payload.surahNumber}-${payload.ayahNumber}.png`;
    }
    if (payload.kind === 'hadith') {
      return `nawawi-hadith-${payload.number}.png`;
    }
    return 'adhkar-card.png';
  })();

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(formattedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setShareError('تعذر النسخ التلقائي. يمكنك نسخ النص يدويًا من المعاينة.');
    }
  };

  const handleDownloadPng = () => {
    if (!cardDataUrl) return;
    const link = document.createElement('a');
    link.href = cardDataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const canWebShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function';

  const handleNativeShare = async () => {
    if (!cardDataUrl) return;
    try {
      const response = await fetch(cardDataUrl);
      const blob = await response.blob();
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'مشاركة بطاقة',
          text: formattedText,
        });
      } else if (navigator.share) {
        await navigator.share({
          title: 'مشاركة نص',
          text: formattedText,
        });
      }
    } catch {
      // User cancelled share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div
        className="my-auto flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <div className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 id="share-modal-title" className="text-base font-bold">
              مشاركة نصية أو بطاقة صورة
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المشاركة"
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Card Theme & Optional Ayah Tafsir Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="مظهر بطاقة الصورة">
              <span className="text-xs font-semibold text-[var(--text-secondary)] me-1">
                مظهر البطاقة:
              </span>
              <button
                type="button"
                onClick={() => setCardTheme('light')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cardTheme === 'light'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 text-[var(--accent-gold)]" />
                <span>نهاري</span>
              </button>
              <button
                type="button"
                onClick={() => setCardTheme('dark')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  cardTheme === 'dark'
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>ليلي</span>
              </button>
            </div>

            {payload.kind === 'ayah' && (
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeTafsir}
                  onChange={(e) => setIncludeTafsir(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent-primary)] cursor-pointer"
                />
                <span>إرفاق التفسير الميسر المختصر</span>
              </label>
            )}
          </div>

          {/* Card Image Preview */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3">
            {cardRendering || tafsirLoading ? (
              <div className="flex flex-col items-center justify-center py-12 gap-2.5 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-6 w-6 animate-spin text-[var(--accent-primary)]" />
                <span>جاري تجهيز بطاقة الصورة...</span>
              </div>
            ) : cardDataUrl ? (
              <div className="max-h-80 overflow-y-auto rounded-xl">
                <img
                  src={cardDataUrl}
                  alt="معاينة بطاقة المشاركة"
                  className="w-full h-auto rounded-xl shadow-xs"
                />
              </div>
            ) : null}
          </div>

          {/* Formatted Text Preview */}
          <div className="space-y-1.5">
            <label htmlFor="share-formatted-text" className="block text-xs font-bold text-[var(--text-secondary)]">
              النص المنسق الجاهز للمشاركة
            </label>
            <textarea
              id="share-formatted-text"
              readOnly
              rows={4}
              value={formattedText}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs sm:text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          {shareError && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400">
              {shareError}
            </p>
          )}
        </div>

        {/* Action Buttons Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-4 py-3">
          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs sm:text-sm font-semibold hover:border-[var(--accent-primary)]/45 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>تم نسخ النص</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[var(--accent-primary)]" />
                <span>نسخ النص المنسق</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            {canWebShareFiles && (
              <button
                type="button"
                disabled={!cardDataUrl || cardRendering}
                onClick={() => void handleNativeShare()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs sm:text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/45 transition-colors cursor-pointer"
              >
                <Share2 className="h-4 w-4" />
                <span>مشاركة</span>
              </button>
            )}

            <button
              type="button"
              disabled={!cardDataUrl || cardRendering}
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs sm:text-sm font-semibold text-white disabled:opacity-40 hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>تحميل البطاقة (PNG)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
