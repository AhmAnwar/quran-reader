import { useMemo, useState } from 'react';
import { ScrollText, Search, X } from 'lucide-react';
import { getAllNawawiHadiths } from '../../services/nawawiService';
import { normalizeArabic } from '../../utils/arabicNormalize';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface NawawiIndexProps {
  activeNumber: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onSelectHadith: (number: number) => void;
}

export function NawawiIndex({
  activeNumber,
  isOpenMobile,
  onCloseMobile,
  onSelectHadith,
}: NawawiIndexProps) {
  const [filter, setFilter] = useState('');
  const allHadiths = getAllNawawiHadiths();

  const filteredHadiths = useMemo(() => {
    const trimmed = filter.trim();
    if (!trimmed) return allHadiths;
    const normalized = normalizeArabic(trimmed);
    return allHadiths.filter((hadith) => {
      if (String(hadith.number) === trimmed || toArabicDigits(hadith.number) === trimmed) {
        return true;
      }
      return (
        normalizeArabic(hadith.title).includes(normalized) ||
        normalizeArabic(hadith.narrator).includes(normalized)
      );
    });
  }, [allHadiths, filter]);

  const handleSelect = (num: number) => {
    onSelectHadith(num);
    onCloseMobile();
  };

  const content = (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <ScrollText className="h-4 w-4 text-[var(--accent-primary)]" />
          <h2 className="text-sm font-bold">فهرس الأربعين النووية</h2>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="إغلاق فهرس الأحاديث"
          className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-2.5 border-b border-[var(--border-subtle)]">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="انتقال سريع برقم الحديث أو عنوانه..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 ps-9 pe-3 text-xs focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredHadiths.map((hadith) => {
          const isActive = hadith.number === activeNumber;
          return (
            <button
              key={hadith.id}
              type="button"
              onClick={() => handleSelect(hadith.number)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-start transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                  : 'hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
                }`}
              >
                {toArabicDigits(hadith.number)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{hadith.title}</p>
                <p
                  className={`text-[11px] truncate ${
                    isActive ? 'text-white/80' : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {hadith.narrator}
                </p>
              </div>
            </button>
          );
        })}

        {filteredHadiths.length === 0 && (
          <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
            لا يوجد حديث مطابق للتصفية
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        style={{
          top: 'var(--header-height, 6.25rem)',
          height: 'calc(100vh - var(--header-height, 6.25rem) - var(--audio-bar-height, 0px))',
        }}
        className="hidden lg:block w-80 shrink-0 border-e border-[var(--border-subtle)] bg-[var(--bg-surface)] sticky"
      >
        {content}
      </aside>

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
