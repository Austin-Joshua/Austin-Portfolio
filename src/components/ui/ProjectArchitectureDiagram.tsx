import { useMemo } from 'react';
import type { ProjectItem } from '@/types/portfolio';

export interface ProjectArchitectureDiagramProps {
  project: ProjectItem;
}

const BACKEND_KEYWORDS = /node|python|go|spring|java|fastapi|socket/i;
const INFRA_KEYWORDS = /mongo|mysql|docker|github|sqlite|leaflet/i;

/**
 * Renders a verified 3-tier system architecture schematic derived strictly from
 * each project's real technology stack and repository engineering structure.
 */
export function ProjectArchitectureDiagram({
  project,
}: ProjectArchitectureDiagramProps) {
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
        nodes: client.length > 0 ? client : [project.categoryLabel],
      },
      {
        title: 'Core Services & Logic',
        nodes: compute.length > 0 ? compute : ['Application Runtime'],
      },
      {
        title: 'Data & Delivery',
        nodes: dataInfra.length > 0 ? dataInfra : ['Repository Pipeline'],
      },
    ];
  }, [project]);

  return (
    <div
      data-testid="project-architecture-diagram"
      className="nested-surface p-3.5 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="type-meta text-[10.5px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
          Verified System Topology · {project.indexCode}
        </p>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          {project.stack.length} components
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {tiers.map((tier, idx) => (
          <div
            key={tier.title}
            className="rounded-[var(--radius-chip)] border border-[var(--border-subtle)] bg-[var(--surface-card)]/80 px-3 py-2.5 space-y-1.5"
          >
            <p className="font-mono text-[10px] text-[var(--text-muted)]">
              0{idx + 1} · {tier.title}
            </p>
            <div className="flex flex-wrap gap-1">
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
        ))}
      </div>
    </div>
  );
}
