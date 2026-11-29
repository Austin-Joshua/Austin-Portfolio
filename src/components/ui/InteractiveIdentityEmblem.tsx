import { useEffect, useId, useRef, useState } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';
import { playClick } from '@/utils/soundEffects';

export interface InteractiveIdentityEmblemProps {
  size?: number;
  label?: string;
}

/**
 * Interactive 3D metallic AJ Identity Medallion rendered via crisp chrome vector geometry
 * with spring-damped pointer tilt, click momentum spin, and specular sweep.
 */
export function InteractiveIdentityEmblem({
  size = 52,
  label = 'AJ Identity Seal',
}: InteractiveIdentityEmblemProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const discRef = useRef<HTMLButtonElement>(null);
  const gradId = useId();
  const [spinCount, setSpinCount] = useState(0);
  const physicsRef = useRef({
    rx: 0,
    ry: 0,
    targetRx: 0,
    targetRy: 0,
    spinOffset: 0,
    spinVel: 0,
    glareX: 50,
    glareY: 35,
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

  const kickLoop = () => {
    if (prefersReducedMotion || rafRef.current) return;
    const step = () => {
      const node = discRef.current;
      if (!node) {
        rafRef.current = 0;
        return;
      }
      const p = physicsRef.current;
      p.rx += (p.targetRx - p.rx) * 0.16;
      p.ry += (p.targetRy - p.ry) * 0.16;
      p.spinOffset += p.spinVel;
      p.spinVel *= 0.91;

      node.style.transform = `perspective(520px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${(p.ry + p.spinOffset).toFixed(2)}deg)`;
      node.style.setProperty('--emblem-glare-x', `${p.glareX.toFixed(1)}%`);
      node.style.setProperty('--emblem-glare-y', `${p.glareY.toFixed(1)}%`);

      const settled =
        Math.abs(p.targetRx - p.rx) < 0.05 &&
        Math.abs(p.targetRy - p.ry) < 0.05 &&
        Math.abs(p.spinVel) < 0.08;
      if (settled) {
        if (p.spinOffset !== 0) {
          p.spinOffset = p.spinOffset % 360;
        }
        rafRef.current = 0;
        return;
      }
      rafRef.current = window.requestAnimationFrame(step);
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  return (
    <div className="inline-flex items-center gap-2.5">
      <button
        ref={discRef}
        type="button"
        data-testid="interactive-identity-emblem"
        onClick={() => {
          playClick();
          setSpinCount((c) => c + 1);
          if (!prefersReducedMotion) {
            physicsRef.current.spinVel += 18;
            kickLoop();
          }
        }}
        onPointerMove={(event) => {
          if (prefersReducedMotion || event.pointerType === 'touch') return;
          const rect = event.currentTarget.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
          physicsRef.current.targetRx = -ny * 14;
          physicsRef.current.targetRy = nx * 16;
          physicsRef.current.glareX = 50 + nx * 35;
          physicsRef.current.glareY = 50 + ny * 35;
          kickLoop();
        }}
        onPointerLeave={() => {
          physicsRef.current.targetRx = 0;
          physicsRef.current.targetRy = 0;
          physicsRef.current.glareX = 50;
          physicsRef.current.glareY = 35;
          kickLoop();
        }}
        aria-label={`${label} — Spin interactive 3D emblem`}
        style={{ width: `${size}px`, height: `${size}px` }}
        className="relative shrink-0 rounded-full border border-[var(--border-glass-strong)] bg-[var(--surface-canvas)] p-1 cursor-pointer shadow-[var(--shadow-glass)] transition-colors duration-150 hover:border-[var(--planet-about)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px] will-change-transform"
      >
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="h-full w-full pointer-events-none select-none"
        >
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#edf2f8" />
              <stop offset="50%" stopColor="#9aa8bd" />
              <stop offset="100%" stopColor="#dce4f0" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="28"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="1.75"
            strokeOpacity="0.85"
          />
          <circle
            cx="32"
            cy="32"
            r="22"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="0.9"
            strokeDasharray="3 4"
            strokeOpacity="0.7"
          />
          <text
            x="32"
            y="37"
            textAnchor="middle"
            fill={`url(#${gradId})`}
            fontSize="16"
            fontWeight="800"
            fontFamily="var(--font-display)"
            letterSpacing="0.06em"
          >
            AJ
          </text>
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(circle 48px at var(--emblem-glare-x, 50%) var(--emblem-glare-y, 35%), oklch(98% 0.01 250 / 0.28) 0%, transparent 72%)',
            mixBlendMode: 'screen',
          }}
        />
      </button>
      <div className="min-w-0">
        <p className="type-meta text-[11px] font-medium text-[var(--accent-primary)]">
          {label}
        </p>
        <p className="font-mono text-[10px] text-[var(--text-muted)]">
          {spinCount > 0 ? `Momentum ×${spinCount}` : 'Click to spin seal'}
        </p>
      </div>
    </div>
  );
}
