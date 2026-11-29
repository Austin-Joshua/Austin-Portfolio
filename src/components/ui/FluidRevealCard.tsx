import { useEffect, useRef, type ReactNode } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';

export interface FluidRevealCardProps {
  children: ReactNode;
  accentColor?: string;
  className?: string;
}

/**
 * Non-obstructive fluid cursor-reveal light sheen with damped pointer inertia.
 * Automatically disabled on touch pointers and prefers-reduced-motion.
 */
export function FluidRevealCard({
  children,
  accentColor = 'var(--planet-about)',
  className = '',
}: FluidRevealCardProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const containerRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 45,
    active: false,
  });
  const currentRef = useRef<{ x: number; y: number; alpha: number }>({
    x: 50,
    y: 45,
    alpha: 0,
  });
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
    return <div className={`relative ${className}`}>{children}</div>;
  }

  const pump = () => {
    if (rafRef.current) return;
    const step = () => {
      const veil = veilRef.current;
      if (!veil) {
        rafRef.current = 0;
        return;
      }
      const goalAlpha = targetRef.current.active ? 1 : 0;
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;
      const da = goalAlpha - currentRef.current.alpha;

      currentRef.current.x += dx * 0.16;
      currentRef.current.y += dy * 0.16;
      currentRef.current.alpha += da * 0.18;

      veil.style.opacity = currentRef.current.alpha.toFixed(3);
      veil.style.background = `radial-gradient(240px 180px at ${currentRef.current.x.toFixed(1)}% ${currentRef.current.y.toFixed(1)}%, color-mix(in oklch, ${accentColor} 14%, transparent) 0%, oklch(94% 0.014 248 / 0.04) 44%, transparent 78%)`;

      if (
        Math.abs(dx) < 0.15 &&
        Math.abs(dy) < 0.15 &&
        Math.abs(da) < 0.015
      ) {
        rafRef.current = 0;
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <div
      ref={containerRef}
      data-testid="fluid-reveal-card"
      onPointerMove={(event) => {
        if (event.pointerType === 'touch') return;
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return;
        targetRef.current = {
          x: Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100)),
          y: Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100)),
          active: true,
        };
        pump();
      }}
      onPointerLeave={() => {
        targetRef.current.active = false;
        pump();
      }}
      className={`relative ${className}`}
    >
      <div
        ref={veilRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 rounded-[inherit] opacity-0 transition-none"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
