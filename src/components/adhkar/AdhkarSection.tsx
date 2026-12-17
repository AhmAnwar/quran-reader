import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Minus, Plus, Search, X } from 'lucide-react';
import { useSettings } from '../../hooks/useSettings';
import {
  getAdhkarByCategory,
  getAdhkarCategories,
  getAdhkarCategoryMeta,
  searchAdhkar,
} from '../../services/adhkarService';
import type { AdhkarCategoryId, AdhkarItem } from '../../types/adhkar';
import { toArabicDigits } from '../../utils/arabicNumbers';
import { AdhkarCard } from './AdhkarCard';
import { AdhkarIndex } from './AdhkarIndex';

interface AdhkarSectionProps {
  isSidebarOpenMobile: boolean;
  onCloseSidebarMobile: () => void;
  hasBottomAudioBar: boolean;
  onShareDhikr: (item: AdhkarItem) => void;
}

export function AdhkarSection({
  isSidebarOpenMobile,
  onCloseSidebarMobile,
  hasBottomAudioBar,
  onShareDhikr,
}: AdhkarSectionProps) {
  const { settings, increaseFontSize, decreaseFontSize } = useSettings();
  const categories = getAdhkarCategories();
  const [activeCategory, setActiveCategory] = useState<AdhkarCategoryId>(categories[0].id);
  const [searchQuery, setSearchQuery] = useState('');

  const activeCategoryIndex = categories.findIndex((cat) => cat.id === activeCategory);
  const activeCategoryMeta = getAdhkarCategoryMeta(activeCategory) ?? categories[0];
  const categoryItems = useMemo(
    () => getAdhkarByCategory(activeCategoryMeta.id),
    [activeCategoryMeta.id],
  );

  const trimmedQuery = searchQuery.trim();
  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return searchAdhkar(trimmedQuery);
  }, [trimmedQuery]);

  const handleSelectCategory = (categoryId: AdhkarCategoryId) => {
    setActiveCategory(categoryId);
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1">
      <AdhkarIndex
        activeCategory={activeCategoryMeta.id}
        isOpenMobile={isSidebarOpenMobile}
        onCloseMobile={onCloseSidebarMobile}
        onSelectCategory={handleSelectCategory}
      />

      <main
        style={
          hasBottomAudioBar
            ? {
                paddingBottom: 'calc(var(--audio-bar-height, 6.5rem) + 1.25rem)',
                scrollPaddingBottom: 'calc(var(--audio-bar-height, 6.5rem) + 1.25rem)',
              }
            : undefined
        }
        className={`min-w-0 flex-1 px-3 py-5 sm:px-6 lg:px-8 ${
          hasBottomAudioBar ? '' : 'pb-12'
        }`}
      >
        {/* Quick Category Chips (quick switching on mobile & tablet) */}
        <div
          aria-label="فئات الأذكار"
          className="mb-4 flex items-center gap-1.5 overflow-x-auto pb-1.5 lg:hidden"
        >
          {categories.map((cat) => {
            const isActive = !trimmedQuery && cat.id === activeCategoryMeta.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Lightweight Search Input */}
        <div className="mb-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-xs">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="البحث السريع في الأذكار"
              placeholder="ابحث في الأذكار أو الفئات (بالتشكيل أو بدونه، مثل: الصباح / آية الكرسي / المسجد)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 ps-10 pe-9 text-xs sm:text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="مسح البحث"
                className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {trimmedQuery ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-xs">
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                نتائج البحث عن «{trimmedQuery}»:{' '}
                <strong className="text-[var(--text-primary)]">
                  {toArabicDigits(searchResults.length)}
                </strong>{' '}
                ذكر
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                العودة إلى {activeCategoryMeta.name}
              </button>
            </div>

            {searchResults.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
                لا توجد أذكار مطابقة لعبارة «{trimmedQuery}».
              </div>
            ) : (
              <div className="space-y-3.5">
                {searchResults.map((item, idx) => (
                  <AdhkarCard
                    key={item.id}
                    item={item}
                    indexInView={idx + 1}
                    showCategoryBadge
                    onShare={onShareDhikr}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Active Category Header & Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 shadow-xs">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--accent-primary)]">
                  الأذكار المأثورة • {toArabicDigits(categoryItems.length)} ذكر
                </p>
                <h2 className="text-base sm:text-lg font-bold truncate">
                  {activeCategoryMeta.name}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {activeCategoryMeta.description}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex sm:hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-1">
                  <button
                    type="button"
                    onClick={decreaseFontSize}
                    aria-label="تصغير حجم الخط"
                    className="rounded-lg p-1 cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-1 text-xs font-semibold">
                    {toArabicDigits(settings.fontSize)}
                  </span>
                  <button
                    type="button"
                    onClick={increaseFontSize}
                    aria-label="تكبير حجم الخط"
                    className="rounded-lg p-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={activeCategoryIndex <= 0}
                  onClick={() => handleSelectCategory(categories[activeCategoryIndex - 1].id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span className="hidden sm:inline">الفئة السابقة</span>
                </button>

                <button
                  type="button"
                  disabled={activeCategoryIndex >= categories.length - 1}
                  onClick={() => handleSelectCategory(categories[activeCategoryIndex + 1].id)}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <span className="hidden sm:inline">الفئة التالية</span>
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Adhkar Cards List */}
            <div className="space-y-3.5">
              {categoryItems.map((item, idx) => (
                <AdhkarCard
                  key={item.id}
                  item={item}
                  indexInView={idx + 1}
                  onShare={onShareDhikr}
                />
              ))}
            </div>

            {/* Bottom Category Pagination */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={activeCategoryIndex <= 0}
                onClick={() => handleSelectCategory(categories[activeCategoryIndex - 1].id)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
                <span>الفئة السابقة</span>
              </button>

              <button
                type="button"
                disabled={activeCategoryIndex >= categories.length - 1}
                onClick={() => handleSelectCategory(categories[activeCategoryIndex + 1].id)}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold disabled:opacity-40 hover:border-[var(--accent-primary)]/40 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <span>الفئة التالية</span>
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
