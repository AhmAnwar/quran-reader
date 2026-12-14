import type { Reciter } from '../types/quran';

export const RECITERS: readonly Reciter[] = [
  {
    id: 'alafasy',
    name: 'مشاري راشد العفاسي',
    style: 'مرتل — ١٢٨ ك.ب',
    everyAyahFolder: 'Alafasy_128kbps',
    islamicNetworkEdition: 'ar.alafasy',
  },
  {
    id: 'abdulbasit',
    name: 'عبد الباسط عبد الصمد',
    style: 'مرتل — ١٩٢ ك.ب',
    everyAyahFolder: 'Abdul_Basit_Murattal_192kbps',
    islamicNetworkEdition: 'ar.abdulbasitmurattal',
  },
  {
    id: 'husary',
    name: 'محمود خليل الحصري',
    style: 'مرتل — ١٢٨ ك.ب',
    everyAyahFolder: 'Husary_128kbps',
    islamicNetworkEdition: 'ar.husary',
  },
  {
    id: 'muaiqly',
    name: 'ماهر المعيقلي',
    style: 'مرتل — ١٢٨ ك.ب',
    everyAyahFolder: 'MaherAlMuaiqly128kbps',
    islamicNetworkEdition: 'ar.mahermuaiqly',
  },
  {
    id: 'ghamadi',
    name: 'سعد الغامدي',
    style: 'مرتل — ٤٠ ك.ب',
    everyAyahFolder: 'Ghamadi_40kbps',
  },
  {
    id: 'dussary',
    name: 'ياسر الدوسري',
    style: 'مرتل — ١٢٨ ك.ب',
    everyAyahFolder: 'Yasser_Ad-Dussary_128kbps',
  },
] as const;

export const DEFAULT_RECITER_ID = RECITERS[0].id;

export function getReciterById(id: string): Reciter {
  return RECITERS.find((r) => r.id === id) ?? RECITERS[0];
}
