import { RefreshCw, Terminal, X } from 'lucide-react';
import { useEffect } from 'react';
import { useOptionalUniverseNavigation } from '@/context/UniverseNavigationContext';
import { projectsData } from '@/data/projects';
import { skillsData } from '@/data/skills';
import { PORTFOLIO_SECTIONS } from '@/data/sections';
import { useStaleWhileRevalidate } from '@/hooks/useStaleWhileRevalidate';

export interface DeveloperEasterEggProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TelemetrySnapshot {
  readonly publicRepos: number;
  readonly featuredWorlds: number;
  readonly skillNodes: number;
}

/**
 * Hidden developer diagnostic overlay unlocked via Konami sequence, command palette,
 * or emblem tap; includes Stale-While-Revalidate portfolio cache status.
 */
export function DeveloperEasterEgg({ isOpen, onClose }: DeveloperEasterEggProps) {
  const nav = useOptionalUniverseNavigation();
  const totalSkills = skillsData.reduce((sum, cat) => sum + cat.items.length, 0);

  const swr = useStaleWhileRevalidate<TelemetrySnapshot>({
    cacheKey: 'aj-portfolio-telemetry-meta',
    initialData: {
      publicRepos: 26,
      featuredWorlds: projectsData.length,
      skillNodes: totalSkills,
    },
    fetcher: () =>
      Promise.resolve({
        publicRepos: 26,
        featuredWorlds: projectsData.length,
        skillNodes: totalSkills,
      }),
    revalidateOnMount: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as Window & { __AJ_UNIVERSE__?: unknown }).__AJ_UNIVERSE__ = {
      owner: 'Austin Joshua',
      sections: PORTFOLIO_SECTIONS.length,
      featuredWorlds: projectsData.length,
      skillNodes: totalSkills,
      stack: ['React 19', 'TypeScript', 'Three.js', 'R3F', 'GSAP', 'Motion', 'Tailwind v4', 'Apache ECharts'],
      hint: 'Press Ctrl+K / Cmd+K for Spotlight search or Konami code for telemetry diagnostic.',
    };
  }, [totalSkills]);

  if (!isOpen) return null;

  return (
    <aside
      data-testid="developer-diagnostic-hud"
      aria-label="Developer telemetry diagnostic"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-4 md:bottom-5 md:left-6 z-[60] w-[min(320px,calc(100vw-2rem))] glass-surface-strong rounded-[var(--radius-card)] border border-[var(--planet-experience)]/45 p-3.5 shadow-[var(--shadow-elevated)]"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--planet-experience)]">
          <Terminal className="size-3.5" aria-hidden="true" />
          <span>AJ_PORTFOLIO // TELEMETRY</span>
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              void swr.revalidate();
            }}
            aria-label="Revalidate cached portfolio telemetry"
            className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-[var(--radius-chip)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <RefreshCw
              className={['size-3', swr.isRevalidating ? 'animate-spin' : ''].join(' ')}
              aria-hidden="true"
            />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close telemetry diagnostic"
            className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-[var(--radius-chip)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <X className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-y-1 gap-x-2 font-mono text-[10.5px] tabular-nums">
        <dt className="text-[var(--text-muted)]">active_section</dt>
        <dd className="text-right text-[var(--text-primary)]">{nav?.activeSection ?? 'hero'}</dd>
        <dt className="text-[var(--text-muted)]">nav_mode</dt>
        <dd className="text-right text-[var(--text-primary)]">{nav?.navigationMode ?? 'explore'}</dd>
        <dt className="text-[var(--text-muted)]">selected_planet</dt>
        <dd className="text-right text-[var(--text-primary)]">{nav?.selectedPlanet ?? 'sun'}</dd>
        <dt className="text-[var(--text-muted)]">github_repos</dt>
        <dd className="text-right text-[var(--text-primary)]">
          {swr.data.publicRepos} ({swr.data.featuredWorlds} worlds)
        </dd>
        <dt className="text-[var(--text-muted)]">skill_nodes</dt>
        <dd className="text-right text-[var(--text-primary)]">{swr.data.skillNodes} verified</dd>
        <dt className="text-[var(--text-muted)]">shortcut</dt>
        <dd className="text-right text-[var(--planet-sun)]">Ctrl+K / ⌘K</dd>
      </dl>
    </aside>
  );
}
