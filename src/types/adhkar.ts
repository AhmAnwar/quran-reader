export type AdhkarCategoryId =
  | 'morning'
  | 'evening'
  | 'sleep'
  | 'wakeup'
  | 'after-prayer'
  | 'mosque'
  | 'exit-home'
  | 'enter-home'
  | 'food'
  | 'travel'
  | 'distress'
  | 'daily-sunan';

export interface AdhkarCategoryMeta {
  id: AdhkarCategoryId;
  name: string;
  description: string;
}

export interface AdhkarItem {
  id: number;
  categoryId: AdhkarCategoryId;
  categoryName: string;
  text: string;
  repeatCount: number;
  repeatLabel: string;
  sourceOrVirtue?: string;
}

export interface AdhkarDataset {
  categories: AdhkarCategoryMeta[];
  items: AdhkarItem[];
}
