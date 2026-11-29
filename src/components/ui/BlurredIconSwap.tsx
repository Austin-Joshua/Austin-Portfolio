import { AnimatePresence, m } from 'motion/react';
import type { ReactNode } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';
import { ICON_BLUR_TRANSITION, REDUCED_TRANSITION } from '@/motion/variants';

export interface BlurredIconSwapProps {
  iconKey: string;
  children: ReactNode;
  className?: string;
}

/**
 * Transitions between icon states using subtle blur, opacity, and vertical micro-shift
 * while preserving icon bounding alignment and reduced-motion accessibility.
 */
export function BlurredIconSwap({
  iconKey,
  children,
  className = '',
}: BlurredIconSwapProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();

  if (prefersReducedMotion) {
    return (
      <span className={`inline-flex shrink-0 items-center justify-center ${className}`}>
        {children}
      </span>
    );
  }

  return (
    <span
      data-testid="blurred-icon-swap"
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <m.span
          key={iconKey}
          initial={{ opacity: 0, filter: 'blur(4px)', scale: 0.86, y: 2 }}
          animate={{ opacity: 1, filter: 'blur(0px)', scale: 1, y: 0 }}
          exit={{ opacity: 0, filter: 'blur(4px)', scale: 0.86, y: -2 }}
          transition={prefersReducedMotion ? REDUCED_TRANSITION : ICON_BLUR_TRANSITION}
          className="inline-flex items-center justify-center"
        >
          {children}
        </m.span>
      </AnimatePresence>
    </span>
  );
}
