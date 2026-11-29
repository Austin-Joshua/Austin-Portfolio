import { useMemo } from 'react';
import type { ProjectItem, SkillCategory } from '@/types/portfolio';
import { getProjectsForSkill } from '@/utils/skillCrossRef';

export interface SkillsConstellationProps {
  categories: readonly SkillCategory[];
  projects: readonly ProjectItem[];
  selectedSkillId: string | null;
  hoveredSkillId: string | null;
  onSelectSkillId: (skillId: string | null) => void;
}

const DOMAIN_COLORS = ['#818CF8', '#38BDF8', '#C084FC', '#2DD4BF'] as const;

/**
 * Interactive SVG Skills Ecosystem Constellation mapping technical categories
 * and verified project nodes around Austin Joshua's central engineering core.
 */
export function SkillsConstellation({
  categories,
  projects,
  selectedSkillId,
  hoveredSkillId,
  onSelectSkillId,
}: SkillsConstellationProps) {
  const activeSkill = useMemo(() => {
    const id = hoveredSkillId ?? selectedSkillId;
    if (!id) return null;
    for (const cat of categories) {
      const found = cat.items.find((s) => s.id === id);
      if (found) return found;
    }
    return null;
  }, [categories, hoveredSkillId, selectedSkillId]);

  const activeProjectSlugs = useMemo(() => {
    if (!activeSkill) return new Set<string>();
    return new Set(getProjectsForSkill(activeSkill, projects).map((p) => p.slug));
  }, [activeSkill, projects]);

  const domainNodes = useMemo(() => {
    return categories.slice(0, 4).map((cat, idx) => {
      const angle = ((idx - 1.5) * Math.PI) / 4.2 - Math.PI / 2;
      const x = 320 + Math.cos(angle) * 185;
      const y = 122 + Math.sin(angle) * 76;
      return {
        category: cat,
        color: DOMAIN_COLORS[idx % DOMAIN_COLORS.length],
        x,
        y,
        hasActiveSkill: activeSkill ? cat.items.some((s) => s.id === activeSkill.id) : false,
      };
    });
  }, [activeSkill, categories]);

  const projectNodes = useMemo(() => {
    return projects.slice(0, 5).map((proj, idx) => {
      const span = projects.length > 1 ? idx / (projects.length - 1) - 0.5 : 0;
      const x = 320 + span * 420;
      const y = 205 - Math.abs(span) * 18;
      return {
        project: proj,
        x,
        y,
        isLinked: activeProjectSlugs.has(proj.slug),
      };
    });
  }, [activeProjectSlugs, projects]);

  return (
    <div
      data-testid="skills-constellation"
      className="pointer-events-auto glass-surface p-4 md:p-5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-meta text-[11px] font-medium text-[var(--planet-skills)]">
          Ecosystem constellation · {activeSkill ? `${activeSkill.name} bonds` : 'Hover or select any skill node below'}
        </p>
        {selectedSkillId && (
          <button
            type="button"
            onClick={() => onSelectSkillId(null)}
            className="type-meta text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer rounded-[var(--radius-nested)] px-2 py-0.5 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            Reset highlight
          </button>
        )}
      </div>

      <svg
        viewBox="0 0 640 235"
        role="img"
        aria-label="Interactive constellation linking skill domains to shipped projects"
        className="w-full h-auto max-h-[210px] select-none overflow-visible"
      >
        {/* Subtle orbital ellipses */}
        <ellipse
          cx="320"
          cy="122"
          rx="208"
          ry="82"
          fill="none"
          stroke="oklch(84% 0.02 252 / 0.1)"
          strokeDasharray="3 6"
        />

        {/* Domain -> Core spokes */}
        {domainNodes.map((dn) => (
          <line
            key={`spoke-${dn.category.id}`}
            x1="320"
            y1="122"
            x2={dn.x}
            y2={dn.y}
            stroke={dn.hasActiveSkill ? dn.color : 'oklch(84% 0.02 252 / 0.16)'}
            strokeWidth={dn.hasActiveSkill ? 1.8 : 1}
          />
        ))}

        {/* Project cross-bond filaments */}
        {projectNodes.map((pn) => (
          <line
            key={`proj-bond-${pn.project.slug}`}
            x1="320"
            y1="122"
            x2={pn.x}
            y2={pn.y}
            stroke={pn.isLinked ? '#818CF8' : 'oklch(84% 0.02 252 / 0.12)'}
            strokeWidth={pn.isLinked ? 1.8 : 0.9}
            strokeDasharray={pn.isLinked ? undefined : '2 4'}
          />
        ))}

        {/* Central Engineering Core */}
        <circle
          cx="320"
          cy="122"
          r="18"
          fill="oklch(17.5% 0.022 254)"
          stroke="#818CF8"
          strokeWidth="1.5"
        />
        <text
          x="320"
          y="125"
          textAnchor="middle"
          fill="#f3f6fb"
          fontSize="8.5"
          fontWeight="600"
          fontFamily="var(--font-display)"
        >
          STACK
        </text>

        {/* Domain Cluster Nodes */}
        {domainNodes.map((dn) => (
          <g
            key={dn.category.id}
            onClick={() => {
              const firstSkill = dn.category.items[0];
              if (firstSkill) {
                onSelectSkillId(selectedSkillId === firstSkill.id ? null : firstSkill.id);
              }
            }}
            className="cursor-pointer"
          >
            <circle
              cx={dn.x}
              cy={dn.y}
              r={dn.hasActiveSkill ? 8 : 6}
              fill={dn.color}
              fillOpacity={dn.hasActiveSkill ? 0.95 : 0.65}
            />
            <text
              x={dn.x}
              y={dn.y - 11}
              textAnchor="middle"
              fill={dn.hasActiveSkill ? '#f3f6fb' : '#c2ccd9'}
              fontSize="9.5"
              fontWeight={dn.hasActiveSkill ? '600' : '500'}
              fontFamily="var(--font-sans)"
            >
              {dn.category.label}
            </text>
          </g>
        ))}

        {/* Shipped Project Target Nodes */}
        {projectNodes.map((pn) => (
          <g key={pn.project.slug}>
            <rect
              x={pn.x - 42}
              y={pn.y - 10}
              width="84"
              height="20"
              rx="6"
              fill={pn.isLinked ? 'oklch(24% 0.05 276 / 0.9)' : 'oklch(14.5% 0.018 256 / 0.9)'}
              stroke={pn.isLinked ? '#818CF8' : 'oklch(84% 0.02 252 / 0.16)'}
              strokeWidth={pn.isLinked ? 1.4 : 1}
            />
            <text
              x={pn.x}
              y={pn.y + 3}
              textAnchor="middle"
              fill={pn.isLinked ? '#f3f6fb' : '#8f9cb0'}
              fontSize="9"
              fontWeight={pn.isLinked ? '600' : '500'}
              fontFamily="var(--font-sans)"
            >
              {pn.project.title}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
