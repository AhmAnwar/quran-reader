import { useContext } from 'react';
import { BookmarksContext, type BookmarksContextValue } from '../context/bookmarksStore';

export function useBookmarks(): BookmarksContextValue {
  const ctx = useContext(BookmarksContext);
  if (!ctx) {
    throw new Error('useBookmarks must be used inside BookmarksProvider');
  }
  return ctx;
}
