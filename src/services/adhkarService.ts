import adhkarRaw from '../data/adhkar.json';
import type {
  AdhkarCategoryId,
  AdhkarCategoryMeta,
  AdhkarDataset,
  AdhkarItem,
} from '../types/adhkar';
import { normalizeArabic } from '../utils/arabicNormalize';

const DATASET: AdhkarDataset = adhkarRaw as AdhkarDataset;

export function getAdhkarCategories(): readonly AdhkarCategoryMeta[] {
  return DATASET.categories;
}

export function getAdhkarCategoryMeta(
  categoryId: AdhkarCategoryId,
): AdhkarCategoryMeta | undefined {
  return DATASET.categories.find((cat) => cat.id === categoryId);
}

export function getAdhkarByCategory(categoryId: AdhkarCategoryId): readonly AdhkarItem[] {
  return DATASET.items.filter((item) => item.categoryId === categoryId);
}

export function getAdhkarCountByCategory(categoryId: AdhkarCategoryId): number {
  return DATASET.items.reduce(
    (count, item) => (item.categoryId === categoryId ? count + 1 : count),
    0,
  );
}

/**
 * Searches Adhkar items across text, category name, and source/virtue
 * using normalized Arabic so queries match with or without diacritics.
 */
export function searchAdhkar(rawQuery: string): AdhkarItem[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return [];

  const normalizedQuery = normalizeArabic(trimmed);
  if (!normalizedQuery) return [];

  return DATASET.items.filter((item) => {
    if (normalizeArabic(item.text).includes(normalizedQuery)) return true;
    if (normalizeArabic(item.categoryName).includes(normalizedQuery)) return true;
    if (item.sourceOrVirtue && normalizeArabic(item.sourceOrVirtue).includes(normalizedQuery)) {
      return true;
    }
    return false;
  });
}
