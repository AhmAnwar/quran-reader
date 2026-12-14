import {
  Bookmark,
  BookOpen,
  Compass,
  Menu,
  Minus,
  Moon,
  Plus,
  Search,
  Sun,
} from 'lucide-react';
import { useBookmarks } from '../../hooks/useBookmarks';
import { useSettings } from '../../hooks/useSettings';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface HeaderProps {
  onOpenSidebar: () => void;
  onOpenQuickJump: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
}

export function Header({
  onOpenSidebar,
  onOpenQuickJump,
  onOpenSearch,
  onOpenBookmarks,
}: HeaderProps) {
  const { settings, toggleTheme, increaseFontSize, decreaseFontSize } = useSettings();
  const { bookmarks } = useBookmarks();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="فتح الفهرس"
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold leading-tight truncate">
                القرآن الكريم
              </h1>
              <p className="hidden sm:block text-xs text-[var(--text-secondary)]">
                قراءة بالرسم العثماني وتلاوة وتفسير
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenQuickJump}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
            title="الانتقال السريع إلى سورة أو آية أو صفحة"
          >
            <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="hidden md:inline">انتقال سريع</span>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
            title="البحث في آيات القرآن الكريم"
          >
            <Search className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="hidden md:inline">بحث</span>
          </button>

          <button
            type="button"
            onClick={onOpenBookmarks}
            className="relative inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
            title="الآيات المفضلة"
          >
            <Bookmark className="h-4 w-4 text-[var(--accent-gold)]" />
            <span className="hidden md:inline">المفضلة</span>
            {bookmarks.length > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 text-[11px] font-bold text-white">
                {toArabicDigits(bookmarks.length)}
              </span>
            )}
          </button>

          <div
            className="hidden sm:flex items-center gap-0.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1"
            aria-label="التحكم في حجم الخط"
          >
            <button
              type="button"
              onClick={decreaseFontSize}
              aria-label="تصغير حجم خط الآيات"
              className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 text-xs font-semibold tabular-nums">
              {toArabicDigits(settings.fontSize)}
            </span>
            <button
              type="button"
              onClick={increaseFontSize}
              aria-label="تكبير حجم خط الآيات"
              className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={settings.theme === 'light' ? 'تفعيل الوضع الليلي' : 'تفعيل الوضع النهاري'}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
          >
            {settings.theme === 'light' ? (
              <>
                <Moon className="h-4 w-4 text-[var(--accent-primary)]" />
                <span className="hidden sm:inline">ليلي</span>
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 text-[var(--accent-gold)]" />
                <span className="hidden sm:inline">نهاري</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
