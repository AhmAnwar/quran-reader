import { MADINAH_MUSHAF_LABEL } from '../../services/quranApi';
import { getSurahMeta } from '../../data/surahMeta';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface SurahHeaderProps {
  surahNumber: number;
}

export function SurahHeader({ surahNumber }: SurahHeaderProps) {
  const meta = getSurahMeta(surahNumber);
  if (!meta) return null;

  const revelationLabel = meta.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
  const showBismillah = surahNumber !== 1 && surahNumber !== 9;

  return (
    <div className="mb-4 rounded-2xl border border-[var(--accent-gold)]/35 bg-gradient-to-b from-[var(--bg-elevated)] to-[var(--bg-surface)] px-4 py-4 sm:px-6 sm:py-5 text-center shadow-xs">
      <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[var(--accent-gold)]/30 bg-[var(--bg-surface)] px-3.5 py-1 text-[11px] font-semibold text-[var(--accent-gold-text)] mb-2">
        <span>السورة {toArabicDigits(meta.number)}</span>
        <span>•</span>
        <span>{revelationLabel}</span>
        <span>•</span>
        <span>{toArabicDigits(meta.numberOfAyahs)} آية</span>
      </div>

      <h2 className="font-quran text-2xl sm:text-3xl font-normal text-[var(--text-primary)]">
        {meta.name}
      </h2>

      <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
        {MADINAH_MUSHAF_LABEL}
      </p>

      {showBismillah && (
        <p className="font-quran mt-3 text-xl sm:text-2xl text-[var(--accent-primary)]">
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </p>
      )}
    </div>
  );
}
