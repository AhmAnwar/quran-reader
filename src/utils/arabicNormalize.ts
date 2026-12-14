/**
 * Normalizes Arabic text (including Uthmani Quranic script) for forgiving search.
 * Removes harakat, Quranic annotation marks, tatweel, and unifies Alef/Hamza/Ya/Ta-Marbuta forms.
 */
export function normalizeArabic(input: string): string {
  return (
    input
      // Remove Quranic superscript alef (dagger alef) if attached as a combining mark
      // Note: in Uthmani script some words like الرَّحْمَٰنِ use \u0670; removing \u0670 lets "الرحمن" match "الرحمٰن"
      .replace(/\u0670/g, '')
      // Remove standard Arabic diacritics (tashkeel) and extended Quranic marks
      .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED]/g, '')
      // Remove tatweel (kashida)
      .replace(/\u0640/g, '')
      // Unify Alef forms (أ, إ, آ, ٱ -> ا)
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      // Unify Alef Maksura -> Ya (ى -> ي)
      .replace(/\u0649/g, '\u064A')
      // Unify Waw with Hamza -> Waw (ؤ -> و)
      .replace(/\u0624/g, '\u0648')
      // Unify Ya with Hamza -> Ya (ئ -> ي)
      .replace(/\u0626/g, '\u064A')
      // Unify Ta Marbuta -> Ha (ة -> ه)
      .replace(/\u0629/g, '\u0647')
      // Collapse whitespace
      .replace(/\s+/g, ' ')
      .trim()
  );
}
