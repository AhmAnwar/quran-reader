import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { storageService } from '../services/storage';
import type { AyahData, BookmarkItem, ReadingProgress } from '../types/quran';
import { BookmarksContext } from './bookmarksStore';

export function BookmarksProvider({ children }: { children: ReactNode }) {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => storageService.getBookmarks());
  const [readingProgress, setReadingProgress] = useState<ReadingProgress | null>(() =>
    storageService.getReadingProgress(),
  );

  useEffect(() => {
    storageService.saveBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    if (readingProgress) {
      storageService.saveReadingProgress(readingProgress);
    } else {
      storageService.clearReadingProgress();
    }
  }, [readingProgress]);

  const isBookmarked = useCallback(
    (surahNumber: number, ayahNumber: number) => {
      const key = `${surahNumber}:${ayahNumber}`;
      return bookmarks.some((item) => item.key === key);
    },
    [bookmarks],
  );

  const toggleBookmark = useCallback((ayah: AyahData) => {
    const key = `${ayah.surahNumber}:${ayah.numberInSurah}`;
    setBookmarks((prev) => {
      const exists = prev.some((item) => item.key === key);
      if (exists) {
        return prev.filter((item) => item.key !== key);
      }
      const next: BookmarkItem = {
        key,
        surahNumber: ayah.surahNumber,
        surahName: ayah.surahName,
        ayahNumber: ayah.numberInSurah,
        globalNumber: ayah.number,
        pageNumber: ayah.page,
        textPreview: ayah.text,
        createdAt: Date.now(),
      };
      return [next, ...prev];
    });
  }, []);

  const removeBookmark = useCallback((key: string) => {
    setBookmarks((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const updateProgress = useCallback((progress: Omit<ReadingProgress, 'updatedAt'>) => {
    setReadingProgress({
      ...progress,
      updatedAt: Date.now(),
    });
  }, []);

  const replaceBookmarksState = useCallback(
    (nextBookmarks: BookmarkItem[], nextProgress: ReadingProgress | null) => {
      setBookmarks(nextBookmarks);
      setReadingProgress(nextProgress);
    },
    [],
  );

  return (
    <BookmarksContext.Provider
      value={{
        bookmarks,
        readingProgress,
        isBookmarked,
        toggleBookmark,
        removeBookmark,
        updateProgress,
        replaceBookmarksState,
      }}
    >
      {children}
    </BookmarksContext.Provider>
  );
}
