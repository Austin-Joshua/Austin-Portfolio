import { useCallback, useEffect, useRef, useState } from 'react';

interface SwrCacheEntry<T> {
  data: T;
  updatedAt: number;
}

const memoryCache = new Map<string, SwrCacheEntry<unknown>>();

export interface UseStaleWhileRevalidateOptions<T> {
  cacheKey: string;
  initialData: T;
  fetcher?: (signal: AbortSignal) => Promise<T>;
  /** Explicit gate so offline/CI tests never trigger unsolicited network traffic unless opted in. */
  revalidateOnMount?: boolean;
  staleTimeMs?: number;
}

export interface UseStaleWhileRevalidateResult<T> {
  data: T;
  isRevalidating: boolean;
  lastUpdatedAt: number | null;
  error: Error | null;
  revalidate: () => Promise<void>;
}

/**
 * Lightweight Stale-While-Revalidate hook serving cached/verified local data synchronously
 * on initial render, revalidating cleanly in the background with abort safety and non-blocking error handling.
 */
export function useStaleWhileRevalidate<T>({
  cacheKey,
  initialData,
  fetcher,
  revalidateOnMount = false,
  staleTimeMs = 5 * 60 * 1000,
}: UseStaleWhileRevalidateOptions<T>): UseStaleWhileRevalidateResult<T> {
  const existing = memoryCache.get(cacheKey) as SwrCacheEntry<T> | undefined;
  const [data, setData] = useState<T>(existing ? existing.data : initialData);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<number | null>(
    existing ? existing.updatedAt : null,
  );
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const revalidate = useCallback(async () => {
    if (!fetcher) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setIsRevalidating(true);
    setError(null);

    try {
      const fresh = await fetcher(controller.signal);
      if (controller.signal.aborted) return;
      const now = Date.now();
      memoryCache.set(cacheKey, { data: fresh, updatedAt: now });
      setData(fresh);
      setLastUpdatedAt(now);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err : new Error('Background refresh failed'));
    } finally {
      if (!controller.signal.aborted) {
        setIsRevalidating(false);
      }
    }
  }, [cacheKey, fetcher]);

  useEffect(() => {
    if (!revalidateOnMount || !fetcher) return;
    const cached = memoryCache.get(cacheKey);
    const isFresh = cached && Date.now() - cached.updatedAt < staleTimeMs;
    if (!isFresh) {
      queueMicrotask(() => {
        void revalidate();
      });
    }
    return () => {
      abortRef.current?.abort();
    };
  }, [cacheKey, fetcher, revalidate, revalidateOnMount, staleTimeMs]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  return {
    data,
    isRevalidating,
    lastUpdatedAt,
    error,
    revalidate,
  };
}
