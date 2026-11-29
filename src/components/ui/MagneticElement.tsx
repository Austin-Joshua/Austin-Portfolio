import { useEffect, useRef, type ReactNode } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';

export interface MagneticElementProps {
  children: ReactNode;
  strength?: number;
  maxOffsetPx?: number;
  className?: string;
}

/**
 * Lightweight cursor-attraction wrapper applying subtle magnetic pull on fine
 * desktop pointers and damped spring settle on leave—zero effect on touch or reduced motion.
 */
export function MagneticElement({
  children,
  strength = 0.24,
  maxOffsetPx = 7,
  className = '',
}: MagneticElementProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const targetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const currentRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, []);

  if (prefersReducedMotion) {
    return <span className={`inline-flex ${className}`}>{children}</span>;
  }

  const startLoop = () => {
    if (rafRef.current) return;
    const step = () => {
      const node = wrapperRef.current;
      if (!node) {
        rafRef.current = 0;
        return;
      }
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;
      currentRef.current.x += dx * 0.22;
      currentRef.current.y += dy * 0.22;

      if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        node.style.transform =
          currentRef.current.x === 0 && currentRef.current.y === 0
            ? ''
            : `translate3d(${currentRef.current.x.toFixed(2)}px, ${currentRef.current.y.toFixed(2)}px, 0)`;
        rafRef.current = 0;
        return;
      }

      node.style.transform = `translate3d(${currentRef.current.x.toFixed(2)}px, ${currentRef.current.y.toFixed(2)}px, 0)`;
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <span
      ref={wrapperRef}
      data-testid="magnetic-element"
      onPointerMove={(event) => {
        if (event.pointerType === 'touch') return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const relX = event.clientX - (rect.left + rect.width / 2);
        const relY = event.clientY - (rect.top + rect.height / 2);
        targetRef.current = {
          x: Math.max(-maxOffsetPx, Math.min(maxOffsetPx, relX * strength)),
          y: Math.max(-maxOffsetPx, Math.min(maxOffsetPx, relY * strength)),
        };
        startLoop();
      }}
      onPointerLeave={() => {
        targetRef.current = { x: 0, y: 0 };
        startLoop();
      }}
      className={`inline-flex will-change-transform ${className}`}
    >
      {children}
    </span>
  );
}
