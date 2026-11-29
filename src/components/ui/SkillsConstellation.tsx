import { useEffect, useMemo, useState } from 'react';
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
  sourceId: string;
  targetId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  sharedCount: number;
  active: boolean;
}

interface MobileNodeCoords {
  x: number;
  y: number;
  w: number;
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

function verticalCubicPath(x1: number, y1: number, x2: number, y2: number): string {
  const dy = (y2 - y1) * 0.46;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${(y1 + dy).toFixed(1)}, ${x2.toFixed(1)} ${(y2 - dy).toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function formatMobileNodeLabel(label: string, maxChars: number): string {
  return label.length > maxChars ? `${label.slice(0, maxChars - 1)}…` : label;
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
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (typeof window.matchMedia === 'function') {
      return window.matchMedia('(max-width: 767px)').matches;
    }
    return window.innerWidth < 768;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(max-width: 767px)');
      const sync = () => setIsMobileViewport(mq.matches);
      sync();
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', sync);
        return () => mq.removeEventListener('change', sync);
      }
      mq.addListener(sync);
      return () => mq.removeListener(sync);
    }
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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
              sourceId: a.skill.id,
              targetId: b.skill.id,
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
          sourceId: a.skill.id,
          targetId: target.skill.id,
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
            sourceId: node.skill.id,
            targetId: out.project.slug,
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

  const { mobileSkillCoords, mobileProjectCoords } = useMemo(() => {
    const skillMap = new Map<string, MobileNodeCoords>();
    const l0 = layerNodes.filter((n) => n.layerIndex === 0);
    const l1 = layerNodes.filter((n) => n.layerIndex === 1);
    const l2 = layerNodes.filter((n) => n.layerIndex === 2);

    const col4X = [51, 137, 223, 309] as const;

    l0.forEach((n, idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      skillMap.set(n.skill.id, {
        x: col4X[col],
        y: row === 0 ? 54 : 102,
        w: 82,
      });
    });

    l1.forEach((n, idx) => {
      const row = Math.floor(idx / 4);
      const col = idx % 4;
      skillMap.set(n.skill.id, {
        x: col4X[col],
        y: row === 0 ? 194 : 242,
        w: 82,
      });
    });

    l2.forEach((n, idx) => {
      if (idx < 8) {
        const row = Math.floor(idx / 4);
        const col = idx % 4;
        skillMap.set(n.skill.id, {
          x: col4X[col],
          y: row === 0 ? 334 : 382,
          w: 82,
        });
      } else {
        const tailCount = l2.length - 8;
        const tailIdx = idx - 8;
        const x =
          tailCount === 1 ? 180 : tailIdx === 0 ? 120 : 240;
        skillMap.set(n.skill.id, {
          x,
          y: 430,
          w: 108,
        });
      }
    });

    const projectMap = new Map<string, MobileNodeCoords>();
    const proj3X = [64, 180, 296] as const;
    outputProjects.forEach((pn, idx) => {
      if (idx < 9) {
        const row = Math.floor(idx / 3);
        const col = idx % 3;
        projectMap.set(pn.project.slug, {
          x: proj3X[col],
          y: [524, 572, 620][row] ?? 620,
          w: 108,
        });
      } else {
        projectMap.set(pn.project.slug, {
          x: 180,
          y: 668,
          w: 164,
        });
      }
    });

    return {
      mobileSkillCoords: skillMap,
      mobileProjectCoords: projectMap,
    };
  }, [layerNodes, outputProjects]);

  const activeLinkedProjects = useMemo(
    () =>
      activeSkill ? getProjectsForSkill(activeSkill, projects) : [],
    [activeSkill, projects],
  );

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
        {isMobileViewport ? (
          /* Mobile Portrait Neural Architecture (1:1 readable cortical cascade on <768px) */
          <svg
            viewBox="0 0 360 714"
            role="group"
            aria-label="Interactive multi-layer neural network linking skills across hidden layers to deployed software and AI projects"
            className="block w-full h-auto select-none overflow-visible"
          >
          <defs>
            <radialGradient id="neuronCoreGlowMobile" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#818CF8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {[
            { label: layerHeaders[0], y: 18, top: 26, height: 104, color: LAYER_COLORS[0] },
            { label: layerHeaders[1], y: 158, top: 166, height: 104, color: LAYER_COLORS[1] },
            { label: layerHeaders[2], y: 298, top: 306, height: 152, color: LAYER_COLORS[2] },
            { label: layerHeaders[3], y: 486, top: 494, height: 204, color: LAYER_COLORS[3] },
          ].map((tier, idx) => (
            <g key={`m-tier-${idx}`}>
              <rect
                x={4}
                y={tier.top}
                width={352}
                height={tier.height}
                rx={10}
                fill="oklch(13% 0.015 256 / 0.45)"
                stroke="oklch(84% 0.02 252 / 0.09)"
              />
              <text
                x={180}
                y={tier.y}
                textAnchor="middle"
                fill={tier.color}
                fontSize="9.5"
                fontWeight="600"
                letterSpacing="0.08em"
                fontFamily="var(--font-display)"
              >
                {tier.label}
              </text>
            </g>
          ))}

          {/* Portrait L0 -> L1 -> L2 & ResNet bypass synaptic curves */}
          {synapses.map((edge) => {
            const p1 = mobileSkillCoords.get(edge.sourceId);
            const p2 = mobileSkillCoords.get(edge.targetId);
            if (!p1 || !p2) return null;
            const dimmed = Boolean(activeSkill) && !edge.active;
            return (
              <path
                key={`m-${edge.id}`}
                d={verticalCubicPath(p1.x, p1.y, p2.x, p2.y)}
                fill="none"
                stroke={edge.active ? edge.color : 'oklch(84% 0.02 252 / 0.24)'}
                strokeWidth={edge.active ? 2 : Math.min(1.3, 0.65 + edge.sharedCount * 0.2)}
                strokeOpacity={dimmed ? 0.12 : edge.active ? 0.94 : 0.44}
              />
            );
          })}

          {/* Portrait axons into L3 output worlds */}
          {outputAxons.map((edge) => {
            const p1 = mobileSkillCoords.get(edge.sourceId);
            const p2 = mobileProjectCoords.get(edge.targetId);
            if (!p1 || !p2) return null;
            const dimmed = Boolean(activeSkill) && !edge.active;
            return (
              <path
                key={`m-${edge.id}`}
                d={verticalCubicPath(p1.x, p1.y, p2.x, p2.y - 12)}
                fill="none"
                stroke={edge.active ? '#818CF8' : edge.color}
                strokeWidth={edge.active ? 2 : 1}
                strokeOpacity={dimmed ? 0.12 : edge.active ? 0.92 : 0.42}
                strokeDasharray={edge.active ? undefined : '3 3'}
              />
            );
          })}

          {/* Portrait clickable neuron pills across L0, L1, L2 */}
          {layerNodes.map((node) => {
            const pos = mobileSkillCoords.get(node.skill.id);
            if (!pos) return null;
            const isSelected = activeSkill?.id === node.skill.id;
            const sharesProject = activeSkill
              ? [...activeProjectSlugs].some((slug) => node.projectSlugs.has(slug))
              : false;
            const isHighlighted = isSelected || sharesProject;
            const dimmed = Boolean(activeSkill) && !isHighlighted;
            const displayLabel = formatMobileNodeLabel(node.skill.name, pos.w >= 110 ? 15 : 12);

            return (
              <g
                key={`m-neuron-${node.skill.id}`}
                role="button"
                tabIndex={0}
                aria-pressed={selectedSkillId === node.skill.id}
                aria-label={`${node.skill.name} neuron (${node.projectSlugs.size} linked projects)`}
                onClick={() =>
                  onSelectSkillId(
                    selectedSkillId === node.skill.id ? null : node.skill.id,
                  )
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectSkillId(
                      selectedSkillId === node.skill.id ? null : node.skill.id,
                    );
                  }
                }}
                className="cursor-pointer focus:outline-none"
                opacity={dimmed ? 0.36 : 1}
              >
                {isSelected && (
                  <circle cx={pos.x} cy={pos.y} r="22" fill="url(#neuronCoreGlowMobile)" />
                )}
                <rect
                  x={pos.x - pos.w / 2}
                  y={pos.y - 20}
                  width={pos.w}
                  height={40}
                  rx="8"
                  fill={isSelected ? 'oklch(22% 0.05 276 / 0.96)' : 'oklch(13% 0.018 256 / 0.92)'}
                  stroke={isSelected ? node.color : isHighlighted ? node.color : 'oklch(84% 0.02 252 / 0.2)'}
                  strokeWidth={isSelected ? 1.7 : 1}
                />
                <circle
                  cx={pos.x - pos.w / 2 + 9}
                  cy={pos.y}
                  r={isSelected ? 3.8 : 2.8}
                  fill={node.color}
                />
                <text
                  x={pos.x + 5}
                  y={pos.y + 3.2}
                  textAnchor="middle"
                  fill={isHighlighted || !activeSkill ? '#f3f6fb' : '#9aa8bd'}
                  fontSize="8.8"
                  fontWeight={isSelected ? '700' : '500'}
                  fontFamily="var(--font-sans)"
                >
                  {displayLabel}
                </text>
              </g>
            );
          })}

          {/* Portrait L3 output project nodes */}
          {outputProjects.map((pn) => {
            const pos = mobileProjectCoords.get(pn.project.slug);
            if (!pos) return null;
            const dimmed = Boolean(activeSkill) && !pn.isLinked;
            return (
              <g
                key={`m-out-${pn.project.slug}`}
                role={onOpenProjectSlug ? 'button' : undefined}
                tabIndex={onOpenProjectSlug ? 0 : undefined}
                aria-label={`Inspect ${pn.project.title}`}
                onClick={() => onOpenProjectSlug?.(pn.project.slug)}
                onKeyDown={(event) => {
                  if (onOpenProjectSlug && (event.key === 'Enter' || event.key === ' ')) {
                    event.preventDefault();
                    onOpenProjectSlug(pn.project.slug);
                  }
                }}
                className={onOpenProjectSlug ? 'cursor-pointer focus:outline-none' : undefined}
                opacity={dimmed ? 0.34 : 1}
              >
                <rect
                  x={pos.x - pos.w / 2}
                  y={pos.y - 20}
                  width={pos.w}
                  height={40}
                  rx="8"
                  fill={
                    pn.isLinked
                      ? 'oklch(24% 0.055 276 / 0.95)'
                      : 'oklch(15% 0.02 256 / 0.94)'
                  }
                  stroke={pn.isLinked ? '#818CF8' : 'oklch(84% 0.02 252 / 0.22)'}
                  strokeWidth={pn.isLinked ? 1.6 : 1}
                />
                <circle
                  cx={pos.x - pos.w / 2 + 9}
                  cy={pos.y}
                  r={pn.isLinked ? 3.8 : 2.8}
                  fill={pn.isLinked ? '#818CF8' : '#2DD4BF'}
                />
                <text
                  x={pos.x + 5}
                  y={pos.y + 3.2}
                  textAnchor="middle"
                  fill={pn.isLinked ? '#f3f6fb' : '#cdd6e3'}
                  fontSize="9"
                  fontWeight={pn.isLinked ? '700' : '500'}
                  fontFamily="var(--font-sans)"
                >
                  {formatMobileNodeLabel(pn.project.title, pos.w >= 160 ? 22 : 16)}
                </text>
              </g>
            );
          })}
        </svg>
        ) : (
        /* Desktop Landscape Neural Architecture (>=768px) */
        <svg
          viewBox="0 0 920 456"
          role="img"
          aria-label="Interactive multi-layer neural network linking skills across hidden layers to deployed software and AI projects"
          className="block w-full h-auto md:min-h-[380px] lg:min-h-[440px] select-none overflow-visible"
        >
          <defs>
            <radialGradient id="neuronCoreGlowDesktop" cx="50%" cy="50%" r="50%">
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
                  <circle cx={node.x} cy={node.y} r="19" fill="url(#neuronCoreGlowDesktop)" />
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
        )}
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

      {/* Live interactive pathway readout (tappable on mobile & desktop) */}
      <div
        data-testid="neural-pathway-readout"
        className="nested-surface px-3 py-2.5 min-h-[48px] flex flex-wrap items-center justify-between gap-2"
      >
        {activeSkill ? (
          <>
            <p className="text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">{activeSkill.name}</span>{' '}
              fires across{' '}
              <span className="font-semibold text-[var(--planet-skills)] tabular-nums">
                {activeLinkedProjects.length}
              </span>{' '}
              output {activeLinkedProjects.length === 1 ? 'system' : 'systems'}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {activeLinkedProjects.map((project) => (
                <button
                  key={`trace-${project.slug}`}
                  type="button"
                  onClick={() => onOpenProjectSlug?.(project.slug)}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--radius-nested)] border border-[var(--planet-skills)]/35 bg-[var(--planet-skills)]/12 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--planet-skills)]/24 cursor-pointer transition-colors"
                >
                  <span>{project.title}</span>
                  <span aria-hidden="true">↗</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-[11px] text-[var(--text-muted)]">
            Tap any neuron above to trace its cortical synapses across all 4 layers and open linked project worlds.
          </p>
        )}
      </div>
    </div>
  );
}
