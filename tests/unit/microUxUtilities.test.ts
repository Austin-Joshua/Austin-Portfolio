import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useClipboard } from '@/hooks/useClipboard';
import { useStaleWhileRevalidate } from '@/hooks/useStaleWhileRevalidate';
import { preloadCommandPaletteChunk, preloadProjectDetailChunks } from '@/utils/prefetchChunks';
import { runViewTransition } from '@/utils/viewTransitions';

describe('Micro-UX Utilities (Video 4 Audit)', () => {
  it('optimistically marks clipboard copied and rolls back cleanly on writeText failure', async () => {
    let rejectWrite!: (err: Error) => void;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn(
          () =>
            new Promise<void>((_, reject) => {
              rejectWrite = reject;
            }),
        ),
      },
    });

    const { result } = renderHook(() => useClipboard({ resetDelayMs: 0 }));

    let pendingPromise!: Promise<boolean>;
    act(() => {
      pendingPromise = result.current.copy('austinjoshuamj@gmail.com');
    });

    // Immediate optimistic confirmation before promise settles
    expect(result.current.status).toBe('copied');
    expect(result.current.announcement).toContain('copied');

    await act(async () => {
      rejectWrite(new Error('Permission denied'));
      await pendingPromise;
    });

    // Safe rollback upon failure
    expect(result.current.status).toBe('fallback');
    expect(result.current.announcement).toContain('blocked');
  });

  it('serves stale initialData immediately and revalidates in the background via SWR hook', async () => {
    const fetcher = vi.fn(() => Promise.resolve({ count: 26 }));
    const { result } = renderHook(() =>
      useStaleWhileRevalidate({
        cacheKey: 'test-swr-key',
        initialData: { count: 25 },
        fetcher,
        revalidateOnMount: true,
      }),
    );

    expect(result.current.data).toEqual({ count: 25 });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.current.data).toEqual({ count: 26 });
    expect(result.current.error).toBeNull();
  });

  it('runs View Transitions safely with instant synchronous fallback on reduced motion', () => {
    const startViewTransition = vi.fn((cb: () => void) => {
      cb();
      return { finished: Promise.resolve() };
    });
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: startViewTransition,
    });

    let count = 0;
    runViewTransition(() => {
      count += 1;
    }, false);
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(count).toBe(1);

    runViewTransition(() => {
      count += 1;
    }, true);
    // Skipped startViewTransition when prefersReducedMotion is true
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(count).toBe(2);
  });

  it('invokes chunk preloading helpers safely in browser environments', () => {
    expect(() => preloadProjectDetailChunks()).not.toThrow();
    expect(() => preloadCommandPaletteChunk()).not.toThrow();
  });
});
