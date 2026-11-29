/**
 * Progressive-enhancement wrapper around document.startViewTransition().
 * Executes synchronously when reduced motion is enabled or in unsupported runtimes
 * so interactions are never delayed or blocked.
 */
export function runViewTransition(
  updateDom: () => void,
  prefersReducedMotion = false,
): void {
  if (
    prefersReducedMotion ||
    typeof document === 'undefined' ||
    typeof (document as Document & { startViewTransition?: unknown }).startViewTransition !==
      'function'
  ) {
    updateDom();
    return;
  }

  try {
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { finished?: Promise<void> };
    };
    doc.startViewTransition?.(updateDom);
  } catch {
    updateDom();
  }
}
