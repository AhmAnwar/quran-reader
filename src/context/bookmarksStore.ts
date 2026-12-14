import { createContext } from 'react';
import type { AyahData, BookmarkItem, ReadingProgress } from '../types/quran';

export interface BookmarksContextValue {
  bookmarks: BookmarkItem[];
  readingProgress: ReadingProgress | null;
  isBookmarked: (surahNumber: number, ayahNumber: number) => boolean;
  toggleBookmark: (ayah: AyahData) => void;
  removeBookmark: (key: string) => void;
  updateProgress: (progress: Omit<ReadingProgress, 'updatedAt'>) => void;
  replaceBookmarksState: (
    nextBookmarks: BookmarkItem[],
    nextProgress: ReadingProgress | null,
  ) => void;
}

export const BookmarksContext = createContext<BookmarksContextValue | null>(null);
