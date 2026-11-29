import { RotateCcw, X } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';
import type { ActiveUndoToast } from '@/context/UndoToastContext';
import { REDUCED_TRANSITION, SWISS_EASE } from '@/motion/variants';

export interface UndoToastHostProps {
  toast: ActiveUndoToast | null;
  onDismiss: () => void;
  onPauseTimer: () => void;
}

/**
 * Accessible Undo Toast overlay positioned cleanly above mobile bottom navigation
 * respecting safe-area insets and reduced-motion preferences.
 */
export function UndoToastHost({
  toast,
  onDismiss,
  onPauseTimer,
}: UndoToastHostProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] md:bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence>
        {toast && (
          <m.div
            key={toast.id}
            role="status"
            data-testid="undo-toast"
            onMouseEnter={onPauseTimer}
            onFocus={onPauseTimer}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
            transition={
              prefersReducedMotion
                ? REDUCED_TRANSITION
                : { duration: 0.2, ease: SWISS_EASE }
            }
            className="pointer-events-auto glass-surface-strong flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border-glass-strong)] px-3.5 py-2.5 shadow-[var(--shadow-elevated)] max-w-[min(92vw,420px)]"
          >
            <span className="text-xs sm:text-[13px] font-medium text-[var(--text-primary)]">
              {toast.message}
            </span>

            {toast.onUndo && (
              <button
                type="button"
                data-testid="undo-toast-action"
                onClick={() => {
                  toast.onUndo?.();
                  onDismiss();
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-nested)] border border-[var(--planet-sun)]/45 bg-[var(--planet-sun)]/15 px-2.5 py-1 text-xs font-semibold text-[var(--planet-sun)] hover:bg-[var(--planet-sun)]/25 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{toast.undoLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-[var(--radius-chip)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
