import { Terminal, X } from 'lucide-react';
import { useEffect } from 'react';
import { useOptionalUniverseNavigation } from '@/context/UniverseNavigationContext';
import { PORTFOLIO_SECTIONS } from '@/data/sections';

export interface DeveloperEasterEggProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Hidden developer diagnostic overlay unlocked via Konami sequence, command palette,
 * or 5x emblem click; registers helpful console metadata on window.__AJ_UNIVERSE__.
 */
export function DeveloperEasterEgg({ isOpen, onClose }: DeveloperEasterEggProps) {
  const nav = useOptionalUniverseNavigation();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as Window & { __AJ_UNIVERSE__?: unknown }).__AJ_UNIVERSE__ = {
      owner: 'Austin Joshua',
      sections: PORTFOLIO_SECTIONS.length,
      stack: ['React 19', 'TypeScript', 'Three.js', 'R3F', 'GSAP', 'Motion', 'Tailwind v4'],
      hint: 'Press Ctrl+K / Cmd+K for Cosmic Command Palette or Konami code for telemetry diagnostic.',
    };
  }, []);

  if (!isOpen) return null;

  return (
    <aside
      data-testid="developer-diagnostic-hud"
      aria-label="Developer telemetry diagnostic"
      className="fixed bottom-20 left-4 md:bottom-5 md:left-6 z-[60] w-[min(320px,calc(100vw-2rem))] glass-surface-strong rounded-[var(--radius-card)] border border-[var(--planet-experience)]/45 p-3.5 shadow-[var(--shadow-elevated)]"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--planet-experience)]">
          <Terminal className="size-3.5" aria-hidden="true" />
          <span>AJ_UNIVERSE // TELEMETRY</span>
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close telemetry diagnostic"
          className="inline-flex min-h-[26px] min-w-[26px] items-center justify-center rounded-[var(--radius-chip)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-y-1 gap-x-2 font-mono text-[10.5px]">
        <dt className="text-[var(--text-muted)]">active_section</dt>
        <dd className="text-right text-[var(--text-primary)]">{nav?.activeSection ?? 'hero'}</dd>
        <dt className="text-[var(--text-muted)]">nav_mode</dt>
        <dd className="text-right text-[var(--text-primary)]">{nav?.navigationMode ?? 'explore'}</dd>
        <dt className="text-[var(--text-muted)]">selected_planet</dt>
        <dd className="text-right text-[var(--text-primary)]">{nav?.selectedPlanet ?? 'sun'}</dd>
        <dt className="text-[var(--text-muted)]">shortcut</dt>
        <dd className="text-right text-[var(--planet-sun)]">Ctrl+K</dd>
      </dl>
    </aside>
  );
}
