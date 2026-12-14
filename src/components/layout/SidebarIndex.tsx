import { useEffect, useMemo, useRef, useState } from 'react';
import { BookMarked, FileText, Layers, Search, X } from 'lucide-react';
import { JUZ_META, SURAH_META, TOTAL_PAGES } from '../../data/surahMeta';
import type { BrowseMode } from '../../types/quran';
import { normalizeArabic } from '../../utils/arabicNormalize';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface SidebarIndexProps {
  mode: BrowseMode;
  activeId: number;
  isOpenMobile: boolean;
  hasBottomAudioBar?: boolean;
  onCloseMobile: () => void;
  onSelectCollection: (mode: BrowseMode, id: number) => void;
}

export function SidebarIndex({
  mode,
  activeId,
  isOpenMobile,
  hasBottomAudioBar = true,
  onCloseMobile,
  onSelectCollection,
}: SidebarIndexProps) {
  const [tab, setTab] = useState<BrowseMode>(mode);
  const [surahFilter, setSurahFilter] = useState('');
  const [pageInput, setPageInput] = useState('');
  const listContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = listContainerRef.current;
    if (!container) return;
    const activeEl = container.querySelector('[data-active-item="true"]');
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [tab, activeId, mode, isOpenMobile]);

  const scrollClearanceStyle = hasBottomAudioBar
    ? {
        paddingBottom: 'calc(var(--audio-bar-height, 6.5rem) + 1.75rem)',
        scrollPaddingBottom: 'calc(var(--audio-bar-height, 6.5rem) + 1.75rem)',
      }
    : {
        paddingBottom: '1.25rem',
        scrollPaddingBottom: '1.25rem',
      };

  const filteredSurahs = useMemo(() => {
    const trimmed = surahFilter.trim();
    if (!trimmed) return SURAH_META;
    const normalizedQuery = normalizeArabic(trimmed);
    return SURAH_META.filter((surah) => {
      if (String(surah.number) === trimmed || toArabicDigits(surah.number) === trimmed) {
        return true;
      }
      const normalizedName = normalizeArabic(surah.name);
      return (
        normalizedName.includes(normalizedQuery) ||
        surah.englishName.toLowerCase().includes(trimmed.toLowerCase())
      );
    });
  }, [surahFilter]);

  const pages = useMemo(
    () => Array.from({ length: TOTAL_PAGES }, (_, index) => index + 1),
    [],
  );

  const filteredPages = useMemo(() => {
    const trimmed = pageInput.trim();
    if (!trimmed) return pages;
    const numeric = Number(trimmed);
    if (!Number.isNaN(numeric) && numeric >= 1 && numeric <= TOTAL_PAGES) {
      return [numeric];
    }
    return pages.filter((p) => String(p).startsWith(trimmed));
  }, [pageInput, pages]);

  const handleSelect = (nextMode: BrowseMode, id: number) => {
    onSelectCollection(nextMode, id);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <div>
          <h2 className="text-sm font-bold">فهرس المصحف الشريف</h2>
          <p className="text-[11px] text-[var(--text-secondary)]">مصحف المدينة المنورة</p>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="إغلاق الفهرس"
          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-1.5">
        <button
          type="button"
          onClick={() => setTab('surah')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'surah'
              ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <BookMarked className="h-3.5 w-3.5" />
          السور
        </button>
        <button
          type="button"
          onClick={() => setTab('juz')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'juz'
              ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          الأجزاء
        </button>
        <button
          type="button"
          onClick={() => setTab('page')}
          className={`flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'page'
              ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          الصفحات
        </button>
      </div>

      {tab === 'surah' && (
        <div className="flex flex-1 flex-col min-h-0">
          <div className="p-2.5 border-b border-[var(--border-subtle)]">
            <div className="relative">
              <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={surahFilter}
                onChange={(e) => setSurahFilter(e.target.value)}
                placeholder="ابحث باسم السورة أو رقمها..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 ps-9 pe-3 text-xs focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>
          </div>

          <div
            ref={listContainerRef}
            style={scrollClearanceStyle}
            className="flex-1 overflow-y-auto p-2 space-y-1"
          >
            {filteredSurahs.map((surah) => {
              const isActive = mode === 'surah' && activeId === surah.number;
              const revLabel = surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
              return (
                <button
                  key={surah.number}
                  type="button"
                  data-active-item={isActive ? 'true' : undefined}
                  onClick={() => handleSelect('surah', surah.number)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                      : 'hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                      }`}
                    >
                      {toArabicDigits(surah.number)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{surah.name}</p>
                      <p
                        className={`text-[11px] truncate ${
                          isActive ? 'text-white/80' : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {revLabel} • {toArabicDigits(surah.numberOfAyahs)} آية
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] shrink-0 ${
                      isActive ? 'text-white/80' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    ص {toArabicDigits(surah.startPage)}
                  </span>
                </button>
              );
            })}
            {filteredSurahs.length === 0 && (
              <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
                لا توجد سورة مطابقة للبحث
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'juz' && (
        <div
          ref={listContainerRef}
          style={scrollClearanceStyle}
          className="flex-1 overflow-y-auto p-2 space-y-1"
        >
          {JUZ_META.map((juz) => {
            const isActive = mode === 'juz' && activeId === juz.number;
            return (
              <button
                key={juz.number}
                type="button"
                data-juz-number={juz.number}
                data-active-item={isActive ? 'true' : undefined}
                onClick={() => handleSelect('juz', juz.number)}
                className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-start transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                    : 'hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                    }`}
                  >
                    {toArabicDigits(juz.number)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{juz.name}</p>
                    <p
                      className={`text-[11px] truncate ${
                        isActive ? 'text-white/80' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      يبدأ من {juz.startSurahName} — آية {toArabicDigits(juz.startAyah)}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'page' && (
        <div className="flex flex-1 flex-col min-h-0">
          <div className="p-2.5 border-b border-[var(--border-subtle)]">
            <input
              type="number"
              min={1}
              max={TOTAL_PAGES}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              placeholder="رقم الصفحة (١ - ٦٠٤)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div
            ref={listContainerRef}
            style={scrollClearanceStyle}
            className="flex-1 overflow-y-auto p-2.5"
          >
            <div className="grid grid-cols-4 gap-1.5">
              {filteredPages.map((page) => {
                const isActive = mode === 'page' && activeId === page;
                return (
                  <button
                    key={page}
                    type="button"
                    data-active-item={isActive ? 'true' : undefined}
                    onClick={() => handleSelect('page', page)}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    {toArabicDigits(page)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar bounded above the sticky audio bar */}
      <aside
        style={{
          top: 'var(--header-height, 6.25rem)',
          height: hasBottomAudioBar
            ? 'calc(100vh - var(--header-height, 6.25rem) - var(--audio-bar-height, 0px))'
            : 'calc(100vh - var(--header-height, 6.25rem))',
        }}
        className="hidden lg:block w-80 shrink-0 border-e border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky"
      >
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 start-0 w-80 max-w-[85vw] border-e border-[var(--border-subtle)] shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
