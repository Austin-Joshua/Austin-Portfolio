import { useEffect, useRef, useState } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';

export interface KineticDecryptedTextProps {
  text: string;
  className?: string;
}

const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789·/';

/**
 * Lightweight React Bits-inspired optical character decode reveal with
 * instant static fallback on prefers-reduced-motion and clean timer cleanup.
 */
export function KineticDecryptedText({
  text,
  className = '',
}: KineticDecryptedTextProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const [display, setDisplay] = useState(text);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const triggerDecode = () => {
    if (prefersReducedMotion || typeof window === 'undefined') {
      setDisplay(text);
      return;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }
    let iteration = 0;
    timerRef.current = window.setInterval(() => {
      iteration += 1.4;
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ' || ch === '·' || idx < iteration) return ch;
          return GLYPHS[(idx + Math.floor(iteration * 3)) % GLYPHS.length];
        })
        .join('');
      setDisplay(next);
      if (iteration >= text.length) {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setDisplay(text);
      }
    }, 28);
  };

  return (
    <span
      data-testid="kinetic-decrypted-text"
      onMouseEnter={triggerDecode}
      className={className}
    >
      {prefersReducedMotion || display === text ? (
        text
      ) : (
        <>
          <span className="sr-only">{text}</span>
          <span aria-hidden="true">{display}</span>
        </>
      )}
    </span>
  );
}
