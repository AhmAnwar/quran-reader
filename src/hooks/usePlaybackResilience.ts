import { useCallback, useEffect, useRef, useState } from 'react';
import type { WakeLockMode } from '../types/quran';

export type WakeLockStatus = 'idle' | 'active' | 'unsupported' | 'blocked';

interface UsePlaybackResilienceOptions {
  wakeLockMode: WakeLockMode;
  isPlaying: boolean;
}

export interface UsePlaybackResilienceResult {
  wakeLockStatus: WakeLockStatus;
  wakeLockNotice: string | null;
  clearWakeLockNotice: () => void;
}

/**
 * Manages Screen Wake Lock API lifecycle safely across playback state and tab visibility.
 */
export function usePlaybackResilience({
  wakeLockMode,
  isPlaying,
}: UsePlaybackResilienceOptions): UsePlaybackResilienceResult {
  const sentinelRef = useRef<WakeLockSentinel | null>(null);
  const [wakeLockStatus, setWakeLockStatus] = useState<WakeLockStatus>('idle');
  const [wakeLockNotice, setWakeLockNotice] = useState<string | null>(null);

  const shouldHoldLock =
    wakeLockMode === 'always-reading' ||
    (wakeLockMode === 'during-audio' && isPlaying);

  const releaseWakeLock = useCallback(async () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel) {
      try {
        await sentinel.release();
      } catch {
        // Ignore already-released sentinel errors
      }
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
      return;
    }

    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      setWakeLockStatus('unsupported');
      setWakeLockNotice(
        'متصفحك الحالي لا يدعم إبقاء الشاشة مضاءة تلقائيًا (Screen Wake Lock).',
      );
      return;
    }

    if (sentinelRef.current && !sentinelRef.current.released) {
      setWakeLockStatus('active');
      setWakeLockNotice(null);
      return;
    }

    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinelRef.current = sentinel;
      setWakeLockStatus('active');
      setWakeLockNotice(null);

      sentinel.addEventListener('release', () => {
        if (sentinelRef.current === sentinel) {
          sentinelRef.current = null;
        }
      });
    } catch {
      setWakeLockStatus('blocked');
      setWakeLockNotice(
        'تعذر إبقاء الشاشة مضاءة (قد يكون بسبب وضع توفير البطارية أو قيود المتصفح).',
      );
    }
  }, []);

  useEffect(() => {
    if (!shouldHoldLock) {
      void releaseWakeLock().then(() => {
        setWakeLockStatus('idle');
        if (wakeLockMode === 'off') {
          setWakeLockNotice(null);
        }
      });
      return;
    }

    void requestWakeLock();
  }, [shouldHoldLock, wakeLockMode, requestWakeLock, releaseWakeLock]);

  // Re-acquire Wake Lock when returning to the visible page
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && shouldHoldLock) {
        void requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [shouldHoldLock, requestWakeLock]);

  // Release Wake Lock cleanly on unmount
  useEffect(() => {
    return () => {
      void releaseWakeLock();
    };
  }, [releaseWakeLock]);

  const clearWakeLockNotice = useCallback(() => {
    setWakeLockNotice(null);
  }, []);

  return {
    wakeLockStatus,
    wakeLockNotice,
    clearWakeLockNotice,
  };
}
