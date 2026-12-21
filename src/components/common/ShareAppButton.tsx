import { useEffect, useState } from 'react';
import { Check, Share2 } from 'lucide-react';

const APP_SHARE_TITLE = 'مصحف ويب — تطبيق القرآن الكريم';
const APP_SHARE_URL = 'https://ahmanwar.github.io/quran-reader/';
const APP_SHARE_DESCRIPTION =
  'تطبيق ويب عربي لقراءة القرآن الكريم وفق مصحف المدينة المنورة، التلاوة آية بآية، التفسير، أسباب النزول، معاني الكلمات، التفصيل الموضوعي، الأربعين النووية، الأذكار، ومواقيت الصلاة والقبلة.';

async function copyShareText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea copy below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ShareAppButton() {
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleShareApp = async () => {
    const fullMessage = `${APP_SHARE_TITLE}\n${APP_SHARE_DESCRIPTION}\n${APP_SHARE_URL}`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: APP_SHARE_TITLE,
          text: `${APP_SHARE_TITLE} — ${APP_SHARE_DESCRIPTION}`,
          url: APP_SHARE_URL,
        });
        setNotice('تمت مشاركة التطبيق بنجاح');
        return;
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // If native Web Share fails for any non-cancel reason, fall through to clipboard copy
      }
    }

    const copied = await copyShareText(fullMessage);
    setNotice(copied ? 'تم نسخ رابط ورسالة مشاركة التطبيق' : 'تعذر نسخ رابط التطبيق تلقائيًا');
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void handleShareApp()}
        aria-label="مشاركة التطبيق"
        title="مشاركة رابط ووصف التطبيق"
        className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 sm:px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
      >
        {notice ? (
          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <Share2 className="h-4 w-4 text-[var(--accent-primary)]" />
        )}
        <span className="hidden xl:inline">مشاركة التطبيق</span>
      </button>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          style={{
            top: 'calc(var(--header-height, 6.25rem) + env(safe-area-inset-top, 0px) + 0.75rem)',
          }}
          className="fixed inset-x-3 sm:inset-x-auto sm:end-4 z-50 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)] shadow-lg"
        >
          <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
}
