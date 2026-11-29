import { useMemo, useState } from 'react';
import type { ProjectItem, SkillCategory, SkillItem } from '@/types/portfolio';
import { getProjectsForSkill } from '@/utils/skillCrossRef';

export interface SkillsConstellationProps {
  categories: readonly SkillCategory[];
  projects: readonly ProjectItem[];
  selectedSkillId: string | null;
  hoveredSkillId: string | null;
  onSelectSkillId: (skillId: string | null) => void;
  onOpenProjectSlug?: (slug: string) => void;
}

type NeuralArchitectureMode = 'unified' | 'human' | 'cnn' | 'ann';

interface LayerNode {
  skill: SkillItem;
  categoryId: string;
  layerIndex: 0 | 1 | 2;
  color: string;
  x: number;
  y: number;
  projectSlugs: Set<string>;
}

interface SynapseEdge {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  sharedCount: number;
  active: boolean;
}

const LAYER_META: Record<
  NeuralArchitectureMode,
  readonly [string, string, string, string]
> = {
  unified: [
    'L0 · DENDRITE INPUTS',
    'L1 · HIDDEN CORTEX',
    'L2 · ML & RUNTIME KERNEL',
    'L3 · AXON OUTPUT SYSTEMS',
  ],
  human: [
    'SENSORY RECEPTORS',
    'SYNAPTIC ASSOCIATION',
    'CORTICAL INTEGRATION',
    'MOTOR / SYSTEM OUTPUT',
  ],
  cnn: [
    'INPUT TENSOR [25]',
    'CONV2D FEATURE MAPS',
    'POOLING & ATTENTION',
    'SOFTMAX WORLDS',
  ],
  ann: [
    'INPUT LAYER (xᵢ)',
    'HIDDEN LAYER (h₁)',
    'HIDDEN LAYER (h₂)',
    'OUTPUT TARGETS (ŷ)',
  ],
};

const MODE_LABELS: ReadonlyArray<{ id: NeuralArchitectureMode; label: string }> = [
  { id: 'unified', label: 'Unified Neural' },
  { id: 'human', label: 'Human Cortex' },
  { id: 'cnn', label: 'CNN Feature Map' },
  { id: 'ann', label: 'ANN Weights' },
];

const LAYER_COLORS = ['#818CF8', '#38BDF8', '#C084FC', '#2DD4BF'] as const;

function cubicPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = (x2 - x1) * 0.48;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${(x1 + dx).toFixed(1)} ${y1.toFixed(1)}, ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/**
 * Dense multi-layer Neural Architecture (ANN / CNN / Human Synapse) visualization
 * mapping real portfolio skills across 4 cortical layers to deployed GitHub systems.
 */
export function SkillsConstellation({
  categories,
  projects,
  selectedSkillId,
  hoveredSkillId,
  onSelectSkillId,
  onOpenProjectSlug,
}: SkillsConstellationProps) {
  const [archMode, setArchMode] = useState<NeuralArchitectureMode>('unified');

  const allSkills = useMemo(
    () => categories.flatMap((cat) => cat.items),
    [categories],
  );

  const activeSkill = useMemo(() => {
    const id = hoveredSkillId ?? selectedSkillId;
    if (!id) return null;
    return allSkills.find((s) => s.id === id) ?? null;
  }, [allSkills, hoveredSkillId, selectedSkillId]);

  const activeProjectSlugs = useMemo(() => {
    if (!activeSkill) return new Set<string>();
    return new Set(getProjectsForSkill(activeSkill, projects).map((p) => p.slug));
  }, [activeSkill, projects]);

  const layerNodes = useMemo<readonly LayerNode[]>(() => {
    const cat0 = categories[0]?.items.slice(0, 8) ?? [];
    const cat1 = categories[1]?.items.slice(0, 8) ?? [];
    const cat2Combined = [
      ...(categories[2]?.items ?? []).map((item) => ({ item, color: LAYER_COLORS[2], catId: categories[2]?.id ?? 'ai' })),
      ...(categories[3]?.items ?? []).map((item) => ({ item, color: LAYER_COLORS[3], catId: categories[3]?.id ?? 'infra' })),
    ].slice(0, 10);

    const buildColumn = (
      entries: readonly { item: SkillItem; color: string; catId: string }[],
      x: number,
      layerIndex: 0 | 1 | 2,
      topY = 66,
      bottomY = 414,
    ): LayerNode[] => {
      const len = entries.length;
      return entries.map((entry, idx) => {
        const ratio = len > 1 ? idx / (len - 1) : 0.5;
        const y = topY + ratio * (bottomY - topY);
        const linked = new Set(
          getProjectsForSkill(entry.item, projects).map((p) => p.slug),
        );
        return {
          skill: entry.item,
          categoryId: entry.catId,
          layerIndex,
          color: entry.color,
          x,
          y,
          projectSlugs: linked,
        };
      });
    };

    const l0 = buildColumn(
      cat0.map((item) => ({
        item,
        color: LAYER_COLORS[0],
        catId: categories[0]?.id ?? 'lang',
      })),
      118,
      0,
      72,
      412,
    );
    const l1 = buildColumn(
      cat1.map((item) => ({
        item,
        color: LAYER_COLORS[1],
        catId: categories[1]?.id ?? 'web',
      })),
      350,
      1,
      82,
      402,
    );
    const l2 = buildColumn(cat2Combined, 582, 2, 66, 418);

    return [...l0, ...l1, ...l2];
  }, [categories, projects]);

  const outputProjects = useMemo(() => {
    const shown = projects.slice(0, 10);
    const len = shown.length;
    return shown.map((proj, idx) => {
      const ratio = len > 1 ? idx / (len - 1) : 0.5;
      return {
        project: proj,
        x: 804,
        y: 64 + ratio * 356,
        isLinked: activeProjectSlugs.has(proj.slug),
      };
    });
  }, [activeProjectSlugs, projects]);

  const { synapses, outputAxons, totalSynapses } = useMemo(() => {
    const l0 = layerNodes.filter((n) => n.layerIndex === 0);
    const l1 = layerNodes.filter((n) => n.layerIndex === 1);
    const l2 = layerNodes.filter((n) => n.layerIndex === 2);

    const activeId = activeSkill?.id ?? null;
    const isNodeHot = (node: LayerNode) => {
      if (!activeId) return false;
      if (node.skill.id === activeId) return true;
      for (const slug of activeProjectSlugs) {
        if (node.projectSlugs.has(slug)) return true;
      }
      return false;
    };

    const synList: SynapseEdge[] = [];
    const connectColumns = (left: LayerNode[], right: LayerNode[], prefix: string) => {
      left.forEach((a, ai) => {
        right.forEach((b, bi) => {
          let shared = 0;
          for (const slug of a.projectSlugs) {
            if (b.projectSlugs.has(slug)) shared += 1;
          }
          // Connect on genuine project co-occurrence or structural cross-wiring for dense cortical mesh
          const structuralLink = (ai + bi) % 5 === 0;
          if (shared > 0 || structuralLink) {
            const active = activeId ? isNodeHot(a) && isNodeHot(b) && (a.skill.id === activeId || b.skill.id === activeId || shared > 0) : false;
            synList.push({
              id: `${prefix}-${a.skill.id}-${b.skill.id}`,
              x1: a.x,
              y1: a.y,
              x2: b.x,
              y2: b.y,
              color: b.color,
              sharedCount: Math.max(1, shared),
              active,
            });
          }
        });
      });
    };

    connectColumns(l0, l1, 's01');
    connectColumns(l1, l2, 's12');
    // Skip-connection residual axons (ResNet / cortical bypass from L0 to L2)
    l0.forEach((a, ai) => {
      const target = l2[(ai * 2) % Math.max(1, l2.length)];
      if (target) {
        const active = activeId ? (a.skill.id === activeId || target.skill.id === activeId) : false;
        synList.push({
          id: `res-${a.skill.id}-${target.skill.id}`,
          x1: a.x,
          y1: a.y,
          x2: target.x,
          y2: target.y,
          color: '#FACC15',
          sharedCount: 1,
          active,
        });
      }
    });

    const outEdges: SynapseEdge[] = [];
    const skillFeeders = [...l2, ...l1];
    outputProjects.forEach((out) => {
      skillFeeders.forEach((node) => {
        if (node.projectSlugs.has(out.project.slug)) {
          const active = activeId
            ? node.skill.id === activeId || activeProjectSlugs.has(out.project.slug)
            : false;
          outEdges.push({
            id: `out-${node.skill.id}-${out.project.slug}`,
            x1: node.x,
            y1: node.y,
            x2: out.x - 56,
            y2: out.y,
            color: out.isLinked ? '#818CF8' : node.color,
            sharedCount: 1,
            active,
          });
        }
      });
    });

    return {
      synapses: synList,
      outputAxons: outEdges,
      totalSynapses: synList.length + outEdges.length,
    };
  }, [activeProjectSlugs, activeSkill?.id, layerNodes, outputProjects]);

  const layerHeaders = LAYER_META[archMode];
  const connectedNodeCount = useMemo(() => {
    if (!activeSkill) return allSkills.length;
    return layerNodes.filter((n) => {
      if (n.skill.id === activeSkill.id) return true;
      for (const s of activeProjectSlugs) {
        if (n.projectSlugs.has(s)) return true;
      }
      return false;
    }).length;
  }, [activeProjectSlugs, activeSkill, allSkills.length, layerNodes]);

  return (
    <div
      data-testid="skills-constellation"
      className="pointer-events-auto glass-surface p-4 sm:p-5 lg:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="type-meta text-[11px] font-medium text-[var(--planet-skills)]">
            Ecosystem constellation ·{' '}
            {activeSkill ? `${activeSkill.name} bonds` : 'Multi-Layer Neural Skill Topology'}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Interactive ANN / CNN &amp; cortical synapse graph — click any neuron to trace live project pathways
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_LABELS.map((mode) => {
            const active = archMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => setArchMode(mode.id)}
                className={[
                  'rounded-[var(--radius-nested)] border px-2.5 py-1 text-[10.5px] font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]',
                  active
                    ? 'border-[var(--planet-skills)] bg-[var(--planet-skills)]/18 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-card)]/60 text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {mode.label}
              </button>
            );
          })}

          {selectedSkillId && (
            <button
              type="button"
              onClick={() => onSelectSkillId(null)}
              className="type-meta text-[10.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer rounded-[var(--radius-nested)] border border-[var(--border-subtle)] px-2.5 py-1 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="nested-surface p-2 sm:p-3 overflow-hidden">
        <svg
          viewBox="0 0 920 456"
          role="img"
          aria-label="Interactive multi-layer neural network linking skills across hidden layers to deployed software and AI projects"
          className="w-full h-auto min-h-[290px] sm:min-h-[380px] lg:min-h-[440px] select-none overflow-visible"
        >
          <defs>
            <radialGradient id="neuronCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Subtle cortical column frames */}
          {[118, 350, 582, 804].map((cx, idx) => (
            <g key={`col-${idx}`}>
              <rect
                x={cx - 86}
                y={40}
                width={172}
                height={398}
                rx={10}
                fill="oklch(13% 0.015 256 / 0.45)"
                stroke="oklch(84% 0.02 252 / 0.08)"
              />
              <text
                x={cx}
                y={26}
                textAnchor="middle"
                fill={LAYER_COLORS[idx % LAYER_COLORS.length]}
                fontSize="9"
                fontWeight="600"
                letterSpacing="0.08em"
                fontFamily="var(--font-display)"
              >
                {layerHeaders[idx]}
              </text>
            </g>
          ))}

          {/* Incoming biological dendrite filaments into L0 sensors */}
          {layerNodes
            .filter((n) => n.layerIndex === 0)
            .map((node, i) => (
              <g key={`dendrite-${node.skill.id}`} opacity={activeSkill && activeSkill.id !== node.skill.id ? 0.25 : 0.65}>
                <path
                  d={`M 26 ${node.y - 11 + (i % 2) * 4} Q 68 ${node.y - 4}, ${node.x - 10} ${node.y}`}
                  fill="none"
                  stroke={node.color}
                  strokeWidth="0.9"
                  strokeOpacity="0.45"
                />
                <path
                  d={`M 22 ${node.y + 10 - (i % 2) * 4} Q 66 ${node.y + 3}, ${node.x - 10} ${node.y}`}
                  fill="none"
                  stroke={node.color}
                  strokeWidth="0.9"
                  strokeOpacity="0.35"
                />
                <circle cx="24" cy={node.y - 10 + (i % 2) * 4} r="2" fill={node.color} fillOpacity="0.55" />
              </g>
            ))}

          {/* Dense L0 -> L1 -> L2 Synaptic Axons & ResNet Skip Paths */}
          {synapses.map((edge) => {
            const dimmed = Boolean(activeSkill) && !edge.active;
            return (
              <path
                key={edge.id}
                d={cubicPath(edge.x1, edge.y1, edge.x2, edge.y2)}
                fill="none"
                stroke={edge.active ? edge.color : 'oklch(84% 0.02 252 / 0.22)'}
                strokeWidth={edge.active ? 1.85 : Math.min(1.2, 0.55 + edge.sharedCount * 0.2)}
                strokeOpacity={dimmed ? 0.12 : edge.active ? 0.92 : 0.42}
              />
            );
          })}

          {/* Axons feeding L3 Output Project Terminals */}
          {outputAxons.map((edge) => {
            const dimmed = Boolean(activeSkill) && !edge.active;
            return (
              <path
                key={edge.id}
                d={cubicPath(edge.x1, edge.y1, edge.x2, edge.y2)}
                fill="none"
                stroke={edge.active ? '#818CF8' : edge.color}
                strokeWidth={edge.active ? 1.8 : 0.85}
                strokeOpacity={dimmed ? 0.1 : edge.active ? 0.9 : 0.35}
                strokeDasharray={edge.active ? undefined : '3 3'}
              />
            );
          })}

          {/* Cortical / ANN / CNN Neurons across L0, L1, L2 */}
          {layerNodes.map((node) => {
            const isSelected = activeSkill?.id === node.skill.id;
            const sharesProject = activeSkill
              ? [...activeProjectSlugs].some((slug) => node.projectSlugs.has(slug))
              : false;
            const isHighlighted = isSelected || sharesProject;
            const dimmed = Boolean(activeSkill) && !isHighlighted;

            return (
              <g
                key={`neuron-${node.skill.id}`}
                onClick={() =>
                  onSelectSkillId(
                    selectedSkillId === node.skill.id ? null : node.skill.id,
                  )
                }
                className="cursor-pointer"
                opacity={dimmed ? 0.36 : 1}
              >
                {isSelected && (
                  <circle cx={node.x} cy={node.y} r="19" fill="url(#neuronCoreGlow)" />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 10 : isHighlighted ? 8.5 : 7}
                  fill="oklch(16% 0.024 256)"
                  stroke={node.color}
                  strokeWidth={isSelected ? 2.2 : 1.4}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isSelected ? 4 : 2.8}
                  fill={node.color}
                />
                <rect
                  x={node.x + 13}
                  y={node.y - 9}
                  width="74"
                  height="18"
                  rx="4"
                  fill="oklch(12.5% 0.016 256 / 0.88)"
                  stroke={isSelected ? node.color : 'oklch(84% 0.02 252 / 0.14)'}
                  strokeWidth={isSelected ? 1.2 : 0.8}
                />
                <text
                  x={node.x + 50}
                  y={node.y + 3}
                  textAnchor="middle"
                  fill={isHighlighted || !activeSkill ? '#f3f6fb' : '#9aa8bd'}
                  fontSize="8.5"
                  fontWeight={isSelected ? '600' : '500'}
                  fontFamily="var(--font-sans)"
                >
                  {node.skill.name}
                </text>
              </g>
            );
          })}

          {/* L3 Output System Terminals */}
          {outputProjects.map((pn) => {
            const dimmed = Boolean(activeSkill) && !pn.isLinked;
            return (
              <g
                key={pn.project.slug}
                onClick={() => onOpenProjectSlug?.(pn.project.slug)}
                className={onOpenProjectSlug ? 'cursor-pointer' : undefined}
                opacity={dimmed ? 0.34 : 1}
              >
                <circle
                  cx={pn.x - 56}
                  cy={pn.y}
                  r={pn.isLinked ? 4.2 : 2.8}
                  fill={pn.isLinked ? '#818CF8' : '#2DD4BF'}
                />
                <rect
                  x={pn.x - 48}
                  y={pn.y - 11.5}
                  width="126"
                  height="23"
                  rx="6"
                  fill={
                    pn.isLinked
                      ? 'oklch(24% 0.055 276 / 0.94)'
                      : 'oklch(14.5% 0.018 256 / 0.92)'
                  }
                  stroke={
                    pn.isLinked ? '#818CF8' : 'oklch(84% 0.02 252 / 0.18)'
                  }
                  strokeWidth={pn.isLinked ? 1.5 : 1}
                />
                <text
                  x={pn.x + 15}
                  y={pn.y + 3.2}
                  textAnchor="middle"
                  fill={pn.isLinked ? '#f3f6fb' : '#c2ccd9'}
                  fontSize="8.8"
                  fontWeight={pn.isLinked ? '600' : '500'}
                  fontFamily="var(--font-sans)"
                >
                  {pn.project.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Real-data neural network telemetry footer */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 tabular-nums">
        <div className="nested-surface px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Verified Neurons
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
            {allSkills.length} Nodes · 4 Layers
          </p>
        </div>
        <div className="nested-surface px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Active Synapses
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[var(--planet-skills)]">
            {totalSynapses} Connections
          </p>
        </div>
        <div className="nested-surface px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Co-Firing Nodes
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#38BDF8]">
            {connectedNodeCount} Active
          </p>
        </div>
        <div className="nested-surface px-3 py-2">
          <p className="text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Output Worlds
          </p>
          <p className="text-xs sm:text-sm font-semibold text-[#2DD4BF]">
            {activeSkill
              ? `${activeProjectSlugs.size} / ${projects.length} Linked`
              : `${projects.length} Shipped`}
          </p>
        </div>
      </div>
    </div>
  );
}
