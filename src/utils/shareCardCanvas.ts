import type { ShareCardTheme, SharePayload } from '../types/share';
import { toArabicDigits } from './arabicNumbers';

interface Palette {
  canvasBg: string;
  cardBg: string;
  cardBorder: string;
  innerBorder: string;
  boxBg: string;
  textPrimary: string;
  textSecondary: string;
  accentPrimary: string;
  accentGold: string;
  pillBg: string;
}

const PALETTES: Record<ShareCardTheme, Palette> = {
  light: {
    canvasBg: '#F4EDE0',
    cardBg: '#FFFDF8',
    cardBorder: '#D8C7A8',
    innerBorder: '#E9DEC8',
    boxBg: '#F6EFE2',
    textPrimary: '#1F2421',
    textSecondary: '#58615B',
    accentPrimary: '#1B5E4A',
    accentGold: '#B5893A',
    pillBg: 'rgba(27, 94, 74, 0.10)',
  },
  dark: {
    canvasBg: '#09100E',
    cardBg: '#121C19',
    cardBorder: '#2C423B',
    innerBorder: '#21332D',
    boxBg: '#182621',
    textPrimary: '#EAE6DC',
    textSecondary: '#A4B5AE',
    accentPrimary: '#47B893',
    accentGold: '#D6AE60',
    pillBg: 'rgba(71, 184, 147, 0.14)',
  },
};

export function formatShareText(payload: SharePayload, tafsirText?: string): string {
  if (payload.kind === 'ayah') {
    const base = `﴿${payload.text}﴾\n— [${payload.surahName}: آية ${toArabicDigits(payload.ayahNumber)}]`;
    if (tafsirText && tafsirText.trim().length > 0) {
      return `${base}\n\nالتفسير الميسر:\n${tafsirText.trim()}`;
    }
    return base;
  }

  if (payload.kind === 'hadith') {
    return [
      `الأربعون النووية — الحديث ${toArabicDigits(payload.number)}: ${payload.title}`,
      '',
      payload.text,
      '',
      `الراوي: ${payload.narrator}`,
      `المصدر / الدرجة: ${payload.sourceOrGrade}`,
    ].join('\n');
  }

  const lines = [
    `[${payload.categoryName}]`,
    '',
    payload.text,
    '',
    `التكرار المأثور: ${payload.repeatLabel}`,
  ];
  if (payload.sourceOrVirtue && payload.sourceOrVirtue.trim().length > 0) {
    lines.push(`المصدر / الفضل: ${payload.sourceOrVirtue.trim()}`);
  }
  return lines.join('\n');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font: string,
): string[] {
  ctx.font = font;
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        if (currentLine) {
          lines.push(currentLine);
        }
        // Guard against a single ultra-long token exceeding maxWidth
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            const nextChunk = chunk + ch;
            if (ctx.measureText(nextChunk).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk = nextChunk;
            }
          }
          currentLine = chunk;
        } else {
          currentLine = word;
        }
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }
  }

  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.closePath();
}

export interface RenderedShareCard {
  dataUrl: string;
  width: number;
  height: number;
}

/**
 * Generates an RTL Arabic shareable PNG card on a local HTMLCanvasElement using
 * two-pass measurement so long texts never clip or overlap the bottom reference footer.
 */
export async function renderShareCard(
  payload: SharePayload,
  theme: ShareCardTheme,
  options?: { tafsirText?: string },
): Promise<RenderedShareCard> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    await document.fonts.ready;
  }

  const palette = PALETTES[theme];
  const width = 1080;
  const outerMargin = 44;
  const cardX = outerMargin;
  const cardWidth = width - outerMargin * 2;
  const innerInset = 18;
  const contentPadX = 64;
  const contentXLeft = cardX + contentPadX;
  const contentXRight = cardX + cardWidth - contentPadX;
  const maxTextWidth = cardWidth - contentPadX * 2;

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('تعذر تهيئة Canvas لإنشاء بطاقة الصورة.');
  }
  mCtx.direction = 'rtl';

  // Determine section header labels
  let badgeLabel = 'القرآن الكريم';
  let titleLabel = '';
  let mainText = '';
  let secondaryBoxTitle = '';
  let secondaryLinesRaw: string[] = [];
  let footerLeft = '';
  const footerRight = 'مصحف ويب — القرآن والأربعون النووية والأذكار';

  if (payload.kind === 'ayah') {
    badgeLabel = 'القرآن الكريم';
    titleLabel = `${payload.surahName} • الآية ${toArabicDigits(payload.ayahNumber)}`;
    mainText = `﴿ ${payload.text} ﴾`;
    if (options?.tafsirText && options.tafsirText.trim().length > 0) {
      secondaryBoxTitle = 'التفسير الميسر';
      secondaryLinesRaw = [options.tafsirText.trim()];
    }
    footerLeft = `صفحة ${toArabicDigits(payload.pageNumber)}`;
  } else if (payload.kind === 'hadith') {
    badgeLabel = 'الأربعون النووية';
    titleLabel = `الحديث ${toArabicDigits(payload.number)}: ${payload.title}`;
    mainText = payload.text;
    secondaryBoxTitle = 'التخريج والراوي';
    secondaryLinesRaw = [
      `الراوي: ${payload.narrator}`,
      `المصدر / الدرجة: ${payload.sourceOrGrade}`,
    ];
    footerLeft = `الحديث ${toArabicDigits(payload.number)} من ٤٢`;
  } else {
    badgeLabel = 'الأذكار المأثورة';
    titleLabel = `${payload.categoryName} • ${payload.repeatLabel}`;
    mainText = payload.text;
    if (payload.sourceOrVirtue && payload.sourceOrVirtue.trim().length > 0) {
      secondaryBoxTitle = 'المصدر والفضل';
      secondaryLinesRaw = [payload.sourceOrVirtue.trim()];
    }
    footerLeft = `التكرار: ${payload.repeatLabel}`;
  }

  // Dynamic typography scaling for long texts while preserving high legibility
  const textLen = mainText.length;
  const mainFontSize = textLen > 950 ? 32 : textLen > 500 ? 36 : textLen > 240 ? 40 : 46;
  const mainLineHeight = Math.round(mainFontSize * 2.05);
  const mainFont = `400 ${mainFontSize}px "Scheherazade New", "Amiri Quran", serif`;

  const titleFont = '700 28px "IBM Plex Sans Arabic", sans-serif';
  const badgeFont = '700 22px "IBM Plex Sans Arabic", sans-serif';
  const secondaryTitleFont = '700 22px "IBM Plex Sans Arabic", sans-serif';
  const secondaryFont = '400 24px "IBM Plex Sans Arabic", sans-serif';
  const secondaryLineHeight = 40;
  const footerFont = '600 20px "IBM Plex Sans Arabic", sans-serif';

  // Pass 1: Measure every block's wrapped lines and exact vertical offsets
  const titleLines = wrapText(mCtx, titleLabel, maxTextWidth, titleFont);
  const mainLines = wrapText(mCtx, mainText, maxTextWidth, mainFont);

  const secondaryBoxPadX = 32;
  const secondaryBoxPadY = 24;
  const secondaryMaxWidth = maxTextWidth - secondaryBoxPadX * 2;
  const wrappedSecondaryLines: string[] = [];
  for (const rawLine of secondaryLinesRaw) {
    wrappedSecondaryLines.push(...wrapText(mCtx, rawLine, secondaryMaxWidth, secondaryFont));
  }

  const topPad = 56;
  const badgeHeight = 46;
  const gapBadgeToTitle = 22;
  const titleLineHeight = 44;
  const titleBlockHeight = titleLines.length * titleLineHeight;
  const gapTitleToDivider = 24;
  const gapDividerToMain = 36;
  const mainBlockHeight = mainLines.length * mainLineHeight;

  const hasSecondaryBox = wrappedSecondaryLines.length > 0;
  const gapMainToSecondary = hasSecondaryBox ? 34 : 0;
  const secondaryTitleHeight = hasSecondaryBox ? 34 : 0;
  const secondaryBoxHeight = hasSecondaryBox
    ? secondaryBoxPadY * 2 + secondaryTitleHeight + wrappedSecondaryLines.length * secondaryLineHeight
    : 0;

  const gapBeforeFooter = 40;
  const footerHeight = 48;
  const bottomPad = 48;

  const totalContentHeight =
    topPad +
    badgeHeight +
    gapBadgeToTitle +
    titleBlockHeight +
    gapTitleToDivider +
    gapDividerToMain +
    mainBlockHeight +
    gapMainToSecondary +
    secondaryBoxHeight +
    gapBeforeFooter +
    footerHeight +
    bottomPad;

  const cardHeight = Math.max(620, totalContentHeight);
  const height = cardHeight + outerMargin * 2;

  // Pass 2: Allocate final canvas and render
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر الرسم على Canvas.');
  }

  // Background
  ctx.fillStyle = palette.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Outer Card Surface
  drawRoundedRect(ctx, cardX, outerMargin, cardWidth, cardHeight, 32);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = palette.cardBorder;
  ctx.stroke();

  // Inner ornamental border
  drawRoundedRect(
    ctx,
    cardX + innerInset,
    outerMargin + innerInset,
    cardWidth - innerInset * 2,
    cardHeight - innerInset * 2,
    22,
  );
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.innerBorder;
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  let cursorY = outerMargin + topPad;

  // Badge Pill (centered)
  ctx.font = badgeFont;
  const badgeTextWidth = ctx.measureText(badgeLabel).width;
  const pillWidth = badgeTextWidth + 48;
  const pillX = (width - pillWidth) / 2;
  drawRoundedRect(ctx, pillX, cursorY, pillWidth, badgeHeight, 999);
  ctx.fillStyle = palette.pillBg;
  ctx.fill();
  ctx.fillStyle = palette.accentPrimary;
  ctx.textAlign = 'center';
  ctx.fillText(badgeLabel, width / 2, cursorY + badgeHeight / 2 + 1);
  cursorY += badgeHeight + gapBadgeToTitle;

  // Title lines (centered)
  ctx.font = titleFont;
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = 'center';
  for (const line of titleLines) {
    ctx.fillText(line, width / 2, cursorY + titleLineHeight / 2);
    cursorY += titleLineHeight;
  }

  // Ornamental gold divider
  cursorY += gapTitleToDivider / 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, cursorY);
  ctx.lineTo(width / 2 + 140, cursorY);
  ctx.lineWidth = 2;
  ctx.strokeStyle = palette.accentGold;
  ctx.stroke();
  cursorY += gapTitleToDivider / 2 + gapDividerToMain;

  // Main Arabic text (center short texts <= 4 lines, right-align longer passages)
  const useCenteredMain = mainLines.length <= 4;
  ctx.font = mainFont;
  ctx.fillStyle = palette.textPrimary;
  ctx.textAlign = useCenteredMain ? 'center' : 'right';
  const mainAnchorX = useCenteredMain ? width / 2 : contentXRight;

  for (const line of mainLines) {
    ctx.fillText(line, mainAnchorX, cursorY + mainLineHeight / 2);
    cursorY += mainLineHeight;
  }

  // Secondary Metadata / Tafsir Box
  if (hasSecondaryBox) {
    cursorY += gapMainToSecondary;
    drawRoundedRect(ctx, contentXLeft, cursorY, maxTextWidth, secondaryBoxHeight, 20);
    ctx.fillStyle = palette.boxBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = palette.innerBorder;
    ctx.stroke();

    let boxY = cursorY + secondaryBoxPadY;
    ctx.font = secondaryTitleFont;
    ctx.fillStyle = palette.accentPrimary;
    ctx.textAlign = 'right';
    ctx.fillText(secondaryBoxTitle, contentXRight - secondaryBoxPadX, boxY + secondaryTitleHeight / 2);
    boxY += secondaryTitleHeight;

    ctx.font = secondaryFont;
    ctx.fillStyle = palette.textSecondary;
    for (const sLine of wrappedSecondaryLines) {
      ctx.fillText(sLine, contentXRight - secondaryBoxPadX, boxY + secondaryLineHeight / 2);
      boxY += secondaryLineHeight;
    }
    cursorY += secondaryBoxHeight;
  }

  // Bottom attribution footer pinned safely below all blocks
  const footerDividerY = outerMargin + cardHeight - bottomPad - footerHeight;
  ctx.beginPath();
  ctx.moveTo(contentXLeft, footerDividerY);
  ctx.lineTo(contentXRight, footerDividerY);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = palette.innerBorder;
  ctx.stroke();

  const footerTextY = footerDividerY + footerHeight / 2 + 6;
  ctx.font = footerFont;
  ctx.fillStyle = palette.accentGold;
  ctx.textAlign = 'right';
  ctx.fillText(footerLeft, contentXRight, footerTextY);

  ctx.fillStyle = palette.textSecondary;
  ctx.textAlign = 'left';
  ctx.fillText(footerRight, contentXLeft, footerTextY);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width,
    height,
  };
}
