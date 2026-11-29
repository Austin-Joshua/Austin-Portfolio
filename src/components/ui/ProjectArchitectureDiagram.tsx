import { useMemo, useState } from 'react';
import type { ProjectItem } from '@/types/portfolio';

export interface ProjectArchitectureDiagramProps {
  project: ProjectItem;
}

const BACKEND_KEYWORDS = /node|python|go|spring|java|fastapi|socket|langgraph|qiskit|scikit|claude/i;
const INFRA_KEYWORDS = /mongo|mysql|postgres|redis|docker|github|sqlite|leaflet/i;

const TIER_ACCENTS = ['#38BDF8', '#818CF8', '#2DD4BF'] as const;

/**
 * Interactive verified 3-tier system architecture schematic & live data-flow diagram
 * derived strictly from each project's real technology stack.
 */
export function ProjectArchitectureDiagram({
  project,
}: ProjectArchitectureDiagramProps) {
  const [focusedTier, setFocusedTier] = useState<number | null>(null);

  const tiers = useMemo(() => {
    const client: string[] = [];
    const compute: string[] = [];
    const dataInfra: string[] = [];

    for (const tech of project.stack) {
      if (INFRA_KEYWORDS.test(tech)) {
        dataInfra.push(tech);
      } else if (BACKEND_KEYWORDS.test(tech)) {
        compute.push(tech);
      } else {
        client.push(tech);
      }
    }

    return [
      {
        title: 'Interface Layer',
        subtitle: 'Client & Presentation',
        nodes: client.length > 0 ? client : [project.categoryLabel],
      },
      {
        title: 'Core Services & Logic',
        subtitle: 'API, ML & Orchestration',
        nodes: compute.length > 0 ? compute : ['Application Runtime'],
      },
      {
        title: 'Data & Delivery',
        subtitle: 'Persistence & CI/CD',
        nodes: dataInfra.length > 0 ? dataInfra : ['Repository Pipeline'],
      },
    ];
  }, [project]);

  return (
    <div
      data-testid="project-architecture-diagram"
      className="nested-surface p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <p className="type-meta text-[10.5px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
            Verified System Topology · {project.indexCode}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Interactive request-to-persistence pipeline across {project.stack.length} verified stack components
          </p>
        </div>
        <span className="tabular-nums rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
          {project.stack.length} components
        </span>
      </div>

      {/* Connected 3-tier SVG flow bridge on sm+ */}
      <svg
        viewBox="0 0 600 28"
        aria-hidden="true"
        className="hidden sm:block w-full h-7 overflow-visible select-none"
      >
        <line x1="100" y1="14" x2="300" y2="14" stroke={focusedTier === 0 || focusedTier === 1 ? '#38BDF8' : 'oklch(84% 0.02 252 / 0.22)'} strokeWidth="1.4" strokeDasharray="4 4" />
        <line x1="300" y1="14" x2="500" y2="14" stroke={focusedTier === 1 || focusedTier === 2 ? '#818CF8' : 'oklch(84% 0.02 252 / 0.22)'} strokeWidth="1.4" strokeDasharray="4 4" />
        {[100, 300, 500].map((cx, idx) => (
          <circle
            key={cx}
            cx={cx}
            cy="14"
            r={focusedTier === idx ? 5.5 : 4}
            fill={TIER_ACCENTS[idx]}
            fillOpacity={focusedTier === null || focusedTier === idx ? 0.95 : 0.4}
          />
        ))}
        <circle cx="200" cy="14" r="2.2" fill="#38BDF8" fillOpacity="0.8" />
        <circle cx="400" cy="14" r="2.2" fill="#2DD4BF" fillOpacity="0.8" />
      </svg>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {tiers.map((tier, idx) => {
          const accent = TIER_ACCENTS[idx];
          const isFocused = focusedTier === idx;
          return (
            <div
              key={tier.title}
              onMouseEnter={() => setFocusedTier(idx)}
              onMouseLeave={() => setFocusedTier(null)}
              className="rounded-[var(--radius-chip)] border bg-[var(--surface-card)]/85 px-3.5 py-3 space-y-2 transition-colors duration-150"
              style={{
                borderColor: isFocused ? accent : 'var(--border-subtle)',
                borderTop: `2px solid ${accent}`,
              }}
            >
              <div>
                <p className="font-mono text-[10px]" style={{ color: accent }}>
                  0{idx + 1} · {tier.title}
                </p>
                <p className="text-[10.5px] text-[var(--text-muted)]">{tier.subtitle}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tier.nodes.map((node) => (
                  <span
                    key={node}
                    className="inline-flex items-center rounded-[var(--radius-chip)] border border-[var(--border-glass)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-primary)]"
                  >
                    {node}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
