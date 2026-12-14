import type { PrayerCalculationMethodInfo } from '../types/prayer';

export const DEFAULT_PRAYER_METHOD_ID = 5;
export const DEFAULT_ASR_SCHOOL = 0 as const;

export const PRAYER_CALCULATION_METHODS: readonly PrayerCalculationMethodInfo[] = [
  {
    id: 5,
    name: 'الهيئة المصرية العامة للمساحة',
    description: 'مصر والدول العربية المجاورة (الفجر ١٩.٥° / العشاء ١٧.٥°)',
  },
  {
    id: 4,
    name: 'جامعة أم القرى — مكة المكرمة',
    description: 'المملكة العربية السعودية (الفجر ١٨.٥° / العشاء ٩٠ دقيقة بعد المغرب)',
  },
  {
    id: 3,
    name: 'رابطة العالم الإسلامي',
    description: 'أوروبا والشرق الأقصى ودول متعددة (الفجر ١٨° / العشاء ١٧°)',
  },
  {
    id: 2,
    name: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    description: 'الولايات المتحدة وكندا (الفجر ١٥° / العشاء ١٥°)',
  },
  {
    id: 1,
    name: 'جامعة العلوم الإسلامية — كراتشي',
    description: 'باكستان والهند وبنغلاديش (الفجر ١٨° / العشاء ١٨°)',
  },
  {
    id: 8,
    name: 'منطقة الخليج',
    description: 'الإمارات والبحرين وعمان',
  },
  {
    id: 9,
    name: 'وزارة الأوقاف والشؤون الإسلامية — الكويت',
    description: 'دولة الكويت (الفجر ١٨° / العشاء ١٧.٥°)',
  },
  {
    id: 10,
    name: 'قطر',
    description: 'دولة قطر (الفجر ١٨° / العشاء ٩٠ دقيقة)',
  },
  {
    id: 11,
    name: 'المجلس الإسلامي السنغافوري (MUIS)',
    description: 'سنغافورة وجنوب شرق آسيا',
  },
  {
    id: 12,
    name: 'اتحاد المنظمات الإسلامية في فرنسا (UOIF)',
    description: 'فرنسا (الفجر ١٢° / العشاء ١٢°)',
  },
  {
    id: 13,
    name: 'رئاسة الشؤون الدينية التركية (Diyanet)',
    description: 'تركيا (الفجر ١٨° / العشاء ١٧°)',
  },
  {
    id: 15,
    name: 'لجنة رؤية الهلال العالمية (Moonsighting)',
    description: 'مناطق خطوط العرض العليا والعالم',
  },
] as const;

export function isValidPrayerMethodId(id: number): boolean {
  return PRAYER_CALCULATION_METHODS.some((m) => m.id === id);
}
