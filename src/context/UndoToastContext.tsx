import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { UndoToastHost } from '@/components/ui/UndoToastHost';

export interface UndoToastOptions {
  id?: string;
  message: string;
  undoLabel?: string;
  durationMs?: number;
  onUndo?: () => void;
}

export interface ActiveUndoToast {
  readonly id: string;
  readonly message: string;
  readonly undoLabel: string;
  readonly onUndo?: () => void;
}

export interface UndoToastContextValue {
  activeToast: ActiveUndoToast | null;
  showToast: (options: UndoToastOptions) => void;
  dismissToast: () => void;
}

const UndoToastContext = createContext<UndoToastContextValue | undefined>(undefined);

/**
 * Accessible transient toast state for reversible UI actions (filter resets, skill clearing,
 * banner dismissals) with pause-on-hover and single-click undo restoration.
 */
export function UndoToastProvider({ children }: { children: ReactNode }) {
  const [activeToast, setActiveToast] = useState<ActiveUndoToast | null>(null);
  const timerRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setActiveToast(null);
  }, [clearTimer]);

  const showToast = useCallback(
    ({
      id,
      message,
      undoLabel = 'Undo',
      durationMs = 4500,
      onUndo,
    }: UndoToastOptions) => {
      clearTimer();
      setActiveToast({
        id: id ?? `toast-${Date.now()}`,
        message,
        undoLabel,
        onUndo,
      });

      if (durationMs > 0 && typeof window !== 'undefined') {
        timerRef.current = window.setTimeout(() => {
          setActiveToast(null);
          timerRef.current = null;
        }, durationMs);
      }
    },
    [clearTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  return (
    <UndoToastContext.Provider value={{ activeToast, showToast, dismissToast }}>
      {children}
      <UndoToastHost
        toast={activeToast}
        onDismiss={dismissToast}
        onPauseTimer={clearTimer}
      />
    </UndoToastContext.Provider>
  );
}

export function useOptionalUndoToast(): UndoToastContextValue | undefined {
  return useContext(UndoToastContext);
}
