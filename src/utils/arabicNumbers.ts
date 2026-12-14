const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'] as const;

/**
 * Converts Western digits in a number or string into Eastern Arabic-Indic digits (٠-٩).
 */
export function toArabicDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => ARABIC_INDIC_DIGITS[Number(digit)] ?? digit);
}

/**
 * Pads a number with leading zeros to a fixed width (e.g., 1 -> "001").
 */
export function padThreeDigits(value: number): string {
  return String(value).padStart(3, '0');
}
