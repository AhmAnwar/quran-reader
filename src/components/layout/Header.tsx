import { useEffect, useRef } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  Database,
  Menu,
  Minus,
  Moon,
  PanelTopClose,
  PanelTopOpen,
  Plus,
  ScrollText,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useBookmarks } from '../../hooks/useBookmarks';
import { useSettings } from '../../hooks/useSettings';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { ShareAppButton } from '../common/ShareAppButton';
import { HeaderPrayerWidget } from '../prayer/HeaderPrayerWidget';

export type AppSection = 'quran' | 'nawawi' | 'adhkar' | 'prayer';

interface HeaderProps {
  activeSection: AppSection;
  onChangeSection: (section: AppSection) => void;
  onOpenSidebar: () => void;
  onOpenQuickJump: () => void;
  onOpenSearch: () => void;
  onOpenBookmarks: () => void;
  onOpenBackup: () => void;
}

const SECTION_META: Record<AppSection, { title: string; subtitle: string }> = {
  quran: {
    title: 'القرآن الكريم',
    subtitle: 'قراءة بالرسم العثماني وتلاوة وتفسير',
  },
  nawawi: {
    title: 'الأربعون النووية',
    subtitle: 'الأحاديث الـ ٤٢ مضبوطة بالشكل ومعاني الكلمات',
  },
  adhkar: {
    title: 'الأذكار',
    subtitle: 'أذكار الصباح والمساء والنوم والصلاة وسائر اليوم',
  },
  prayer: {
    title: 'الصلاة والقبلة',
    subtitle: 'مواقيت الصلاة اليومية وحساب اتجاه القبلة بدقة',
  },
};

export function Header({
  activeSection,
  onChangeSection,
  onOpenSidebar,
  onOpenQuickJump,
  onOpenSearch,
  onOpenBookmarks,
  onOpenBackup,
}: HeaderProps) {
  const { settings, toggleTheme, increaseFontSize, decreaseFontSize, toggleHeaderCollapsed } =
    useSettings();
  const { bookmarks } = useBookmarks();
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (settings.headerCollapsed) {
      document.documentElement.style.setProperty('--header-height', '0px');
      return;
    }
    const el = headerRef.current;
    if (!el) return;
    const syncHeight = () => {
      document.documentElement.style.setProperty(
        '--header-height',
        `${Math.ceil(el.getBoundingClientRect().height)}px`,
      );
    };
    syncHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(syncHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [settings.headerCollapsed]);

  const meta = SECTION_META[activeSection];
  const hasSidebar = activeSection !== 'prayer';

  return (
    <>
      <div
        aria-hidden={settings.headerCollapsed}
        className={`sticky top-0 z-30 transition-[max-height,opacity] duration-300 ease-in-out ${
          settings.headerCollapsed
            ? 'max-h-0 opacity-0 overflow-hidden pointer-events-none invisible'
            : 'max-h-[420px] opacity-100 overflow-visible'
        }`}
      >
        <header
          ref={headerRef}
          style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
          className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur"
        >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-5">
        <div className="flex items-center gap-2 sm:gap-3">
          {hasSidebar && (
            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label="فتح الفهرس"
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-sm">
              {activeSection === 'quran' ? (
                <BookOpen className="h-5 w-5" />
              ) : activeSection === 'nawawi' ? (
                <ScrollText className="h-5 w-5" />
              ) : activeSection === 'adhkar' ? (
                <Sparkles className="h-5 w-5" />
              ) : (
                <Compass className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold leading-tight truncate">
                {meta.title}
              </h1>
              <p className="hidden xl:block text-xs text-[var(--text-secondary)]">
                {meta.subtitle}
              </p>
            </div>
          </div>

          {/* Primary section switcher (desktop inline) */}
          <nav
            aria-label="الأقسام الرئيسية"
            className="hidden md:flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 ms-2"
          >
            <button
              type="button"
              onClick={() => onChangeSection('quran')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'quran'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>القرآن الكريم</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSection('nawawi')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'nawawi'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <ScrollText className="h-3.5 w-3.5" />
              <span>الأربعون النووية</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSection('adhkar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'adhkar'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>الأذكار</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSection('prayer')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeSection === 'prayer'
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>الصلاة والقبلة</span>
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {activeSection === 'quran' && (
            <>
              <button
                type="button"
                onClick={onOpenQuickJump}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 sm:px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
                title="الانتقال السريع إلى سورة أو آية أو صفحة"
              >
                <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
                <span className="hidden xl:inline">انتقال سريع</span>
              </button>

              <button
                type="button"
                onClick={onOpenSearch}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 sm:px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
                title="البحث في آيات القرآن الكريم"
              >
                <Search className="h-4 w-4 text-[var(--accent-primary)]" />
                <span className="hidden xl:inline">بحث</span>
              </button>

              <button
                type="button"
                onClick={onOpenBookmarks}
                className="relative inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 sm:px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
                title="الآيات المفضلة"
              >
                <Bookmark className="h-4 w-4 text-[var(--accent-gold)]" />
                <span className="hidden xl:inline">المفضلة</span>
                {bookmarks.length > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1.5 text-[11px] font-bold text-white">
                    {toArabicDigits(bookmarks.length)}
                  </span>
                )}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenBackup}
            aria-label="النسخة الاحتياطية للبيانات"
            title="تصدير واستيراد النسخة الاحتياطية (JSON)"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 sm:px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
          >
            <Database className="h-4 w-4 text-[var(--accent-primary)]" />
            <span className="hidden xl:inline">نسخة احتياطية</span>
          </button>

          <ShareAppButton />

          {activeSection !== 'prayer' && (
            <div
              className="hidden sm:flex items-center gap-0.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1"
              aria-label="التحكم في حجم الخط"
            >
              <button
                type="button"
                onClick={decreaseFontSize}
                aria-label="تصغير حجم الخط"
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
                aria-label="تكبير حجم الخط"
                className="rounded-lg p-1.5 hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={settings.theme === 'light' ? 'تفعيل الوضع الليلي' : 'تفعيل الوضع النهاري'}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-xs sm:text-sm font-medium hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer"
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

          <button
            type="button"
            onClick={toggleHeaderCollapsed}
            aria-label="طيّ الشريط العلوي"
            title="طيّ الشريط العلوي لتوسيع مساحة القراءة"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--accent-primary)] transition-colors cursor-pointer"
          >
            <PanelTopClose className="h-4 w-4" />
          </button>
        </div>

        {/* Mobile/tablet section switcher row (2x2 grid fits 390px cleanly) */}
        <nav
          aria-label="التبديل بين أقسام التطبيق"
          className="grid w-full grid-cols-2 gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-1 md:hidden"
        >
          <button
            type="button"
            onClick={() => onChangeSection('quran')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'quran'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>القرآن الكريم</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSection('nawawi')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'nawawi'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5 shrink-0" />
            <span>الأربعون النووية</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSection('adhkar')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'adhkar'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>الأذكار</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSection('prayer')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeSection === 'prayer'
                ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <Compass className="h-3.5 w-3.5 shrink-0" />
            <span>الصلاة والقبلة</span>
          </button>
        </nav>

        <div className="w-full">
          <HeaderPrayerWidget onNavigateToPrayer={() => onChangeSection('prayer')} />
        </div>
      </div>
    </header>
      </div>

      {settings.headerCollapsed && (
        <button
          type="button"
          onClick={toggleHeaderCollapsed}
          aria-label="إظهار الشريط العلوي"
          title="إظهار الشريط العلوي"
          style={{
            top: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)',
          }}
          className="fixed end-3 z-40 inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-md hover:bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/50 hover:text-[var(--accent-primary)] transition-all cursor-pointer"
        >
          <PanelTopOpen className="h-4 w-4 text-[var(--accent-primary)]" />
          <span className="hidden sm:inline">إظهار الشريط العلوي</span>
        </button>
      )}
    </>
  );
}
