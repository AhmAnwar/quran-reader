import { useCallback, useEffect, useState } from 'react';
import { fetchCollection } from '../services/quranApi';
import type { BrowseMode, ReaderCollection } from '../types/quran';

interface UseQuranQueryResult {
  collection: ReaderCollection | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export function useQuranQuery(mode: BrowseMode, id: number): UseQuranQueryResult {
  const [collection, setCollection] = useState<ReaderCollection | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState<number>(0);

  const retry = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchCollection(mode, id)
      .then((data) => {
        if (!active) return;
        setCollection(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : 'حدث خطأ أثناء جلب الآيات. تحقق من اتصال الإنترنت وأعد المحاولة.';
        setError(message);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, id, reloadToken]);

  return { collection, loading, error, retry };
}
