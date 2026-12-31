import { useState } from 'react';
import { ChevronDown, Info, Layers, Palette } from 'lucide-react';
import {
  THEMATIC_COVERAGE,
  THEMATIC_PALETTE,
  THEMATIC_SOURCE,
  getSurahThematicData,
} from '../../services/thematicService';
import type { ThematicColorKey } from '../../types/thematic';
import { toArabicDigits } from '../../utils/arabicNumbers';

interface ThematicOverviewPanelProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  primarySurahNumber: number;
  isDarkTheme: boolean;
  onJumpToAyah: (surahNumber: number, ayahNumber: number) => void;
}

export function ThematicOverviewPanel({
  enabled,
  onToggle,
  primarySurahNumber,
  isDarkTheme,
  onJumpToAyah,
}: ThematicOverviewPanelProps) {
  const [legendExpanded, setLegendExpanded] = useState(false);

  const surahThematic = getSurahThematicData(primarySurahNumber);
  const paletteEntries = Object.entries(THEMATIC_PALETTE) as Array<
    [ThematicColorKey, (typeof THEMATIC_PALETTE)[ThematicColorKey]]
  >;

  return (
    <section
      aria-label="التفصيل الموضوعي لتسهيل الحفظ"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
            <Palette className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                التفصيل الموضوعي لتسهيل الحفظ
              </h3>
              <span
                title="البقرة وآل عمران والنساء والمائدة والأنعام والأعراف والأنفال والتوبة ويونس وهود ويوسف والرعد وإبراهيم والحجر والنحل والإسراء والكهف ومريم وطه والأنبياء والحج والمؤمنون والنور والفرقان والشعراء والنمل والقصص والعنكبوت والروم ولقمان والسجدة والأحزاب"
                className="inline-flex items-center rounded-md border border-[var(--border-subtle)]/80 bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-primary)]"
              >
                السور ٢–٣٣ • ٣٢ سورة
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              تمييز لوني موحد للآيات المشتركة في الموضوع مع شرح الرابط الموضوعي في الهامش.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => onToggle(!enabled)}
          className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
            enabled
              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/40'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          <span>{enabled ? 'التفصيل الموضوعي: مُفعّل' : 'تفعيل التفصيل الموضوعي'}</span>
        </button>
      </div>

      {enabled && !surahThematic && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3 text-xs text-[var(--text-secondary)]">
          <Info className="h-4 w-4 shrink-0 text-[var(--accent-gold)] mt-0.5" />
          <span>
            {THEMATIC_COVERAGE.note} انتقل إلى <strong>سورة البقرة</strong> (١–٢٨٦) أو{' '}
            <strong>سورة آل عمران</strong> (١–٢٠٠) أو <strong>سورة النساء</strong> (١–١٧٦) أو{' '}
            <strong>سورة المائدة</strong> (١–١٢٠) أو <strong>سورة الأنعام</strong> (١–١٦٥) أو{' '}
            <strong>سورة الأعراف</strong> (١–٢٠٦) أو <strong>سورة الأنفال</strong> (١–٧٥) أو{' '}
            <strong>سورة التوبة</strong> (١–١٢٩) أو <strong>سورة يونس</strong> (١–١٠٩) أو{' '}
            <strong>سورة هود</strong> (١–١٢٣) أو <strong>سورة يوسف</strong> (١–١١١) أو{' '}
            <strong>سورة الرعد</strong> (١–٤٣) أو <strong>سورة إبراهيم</strong> (١–٥٢) أو{' '}
            <strong>سورة الحجر</strong> (١–٩٩) أو <strong>سورة النحل</strong> (١–١٢٨) أو{' '}
            <strong>سورة الإسراء</strong> (١–١١١) أو <strong>سورة الكهف</strong> (١–١١٠) أو{' '}
            <strong>سورة مريم</strong> (١–٩٨) أو <strong>سورة طه</strong> (١–١٣٥) أو{' '}
            <strong>سورة الأنبياء</strong> (١–١١٢) أو <strong>سورة الحج</strong> (١–٧٨) أو{' '}
            <strong>سورة المؤمنون</strong> (١–١١٨) أو <strong>سورة النور</strong> (١–٦٤) أو{' '}
            <strong>سورة الفرقان</strong> (١–٧٧) أو <strong>سورة الشعراء</strong> (١–٢٢٧) أو{' '}
            <strong>سورة النمل</strong> (١–٩٣) أو <strong>سورة القصص</strong> (١–٨٨) أو{' '}
            <strong>سورة العنكبوت</strong> (١–٦٩) أو <strong>سورة الروم</strong> (١–٦٠) أو{' '}
            <strong>سورة لقمان</strong> (١–٣٤) أو <strong>سورة السجدة</strong> (١–٣٠) أو{' '}
            <strong>سورة الأحزاب</strong> (١–٧٣) لمعاينة التفصيل الموضوعي الكامل.
          </span>
        </div>
      )}

      {enabled && surahThematic && (
        <div className="space-y-3 border-t border-[var(--border-subtle)]/70 pt-3">
          {/* Compact Color Key Swatches */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[var(--text-secondary)]">
                دليل الألوان:
              </span>
              {paletteEntries.map(([key, token]) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                  style={{
                    backgroundColor: isDarkTheme ? token.darkBg : token.lightBg,
                    borderColor: isDarkTheme ? token.darkBorder : token.lightBorder,
                  }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: token.swatchHex }}
                  />
                  <span>{token.labelAr}</span>
                </span>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setLegendExpanded((prev) => !prev)}
              aria-expanded={legendExpanded}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-canvas)] cursor-pointer"
            >
              <span>
                {legendExpanded
                  ? 'إخفاء فهرس المواضيع'
                  : `عرض جميع المواضيع (${toArabicDigits(surahThematic.sections.length)})`}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  legendExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {legendExpanded && (
            <div className="max-h-[45dvh] sm:max-h-80 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2.5 space-y-2">
              {surahThematic.sections.map((sec) => {
                const token = THEMATIC_PALETTE[sec.colorKey];
                const rangeText =
                  sec.startAyah === sec.endAyah
                    ? `آية ${toArabicDigits(sec.startAyah)}`
                    : `آية ${toArabicDigits(sec.startAyah)}–${toArabicDigits(sec.endAyah)}`;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => onJumpToAyah(surahThematic.surahNumber, sec.startAyah)}
                    className="w-full text-start rounded-xl border p-2.5 transition-opacity hover:opacity-90 cursor-pointer"
                    style={{
                      backgroundColor: isDarkTheme ? token.darkBg : token.lightBg,
                      borderColor: isDarkTheme ? token.darkBorder : token.lightBorder,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {sec.themeTitle}
                      </span>
                      <span className="rounded-md bg-[var(--bg-surface)]/90 px-2 py-0.5 text-[11px] font-bold text-[var(--accent-primary)]">
                        {rangeText}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {sec.marginLink}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          <p className="text-[11px] text-[var(--text-secondary)]">
            المصدر: {THEMATIC_SOURCE.title} — {THEMATIC_SOURCE.editor}
          </p>
        </div>
      )}
    </section>
  );
}
