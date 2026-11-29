/**
 * Intent-based dynamic module prefetch helpers eliminating chunk load latency
 * when the user hovers/focuses lazy-loaded destinations like ProjectDetailModal
 * (ProjectStackChart) or CommandPalette.
 */
let prefetchedChart = false;
let prefetchedPalette = false;

export function preloadProjectDetailChunks(): void {
  if (prefetchedChart || typeof window === 'undefined') return;
  prefetchedChart = true;
  void import('@/components/ui/ProjectStackChart').catch(() => {
    prefetchedChart = false;
  });
}

export function preloadCommandPaletteChunk(): void {
  if (prefetchedPalette || typeof window === 'undefined') return;
  prefetchedPalette = true;
  void import('@/components/ui/CommandPalette').catch(() => {
    prefetchedPalette = false;
  });
}
