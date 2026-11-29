import * as echarts from 'echarts/core';
import { BarChart, type BarSeriesOption } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  type GridComponentOption,
  type TooltipComponentOption,
} from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import type { ComposeOption } from 'echarts/core';
import { useEffect, useMemo, useRef } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';
import { projectsData } from '@/data/projects';
import type { ProjectItem } from '@/types/portfolio';

echarts.use([BarChart, GridComponent, TooltipComponent, SVGRenderer]);

type StackChartOption = ComposeOption<
  BarSeriesOption | GridComponentOption | TooltipComponentOption
>;

export interface ProjectStackChartProps {
  project: ProjectItem;
  allProjects?: readonly ProjectItem[];
}

const BACKEND_PATTERN = /node|python|go|spring|java|fastapi|socket|langgraph|qiskit|scikit|claude/i;
const INFRA_PATTERN = /mongo|mysql|postgres|redis|docker|github|sqlite|leaflet/i;

function countLayers(stack: readonly string[]) {
  let ui = 0;
  let core = 0;
  let data = 0;
  for (const tech of stack) {
    if (INFRA_PATTERN.test(tech)) data += 1;
    else if (BACKEND_PATTERN.test(tech)) core += 1;
    else ui += 1;
  }
  return { ui, core, data };
}

/**
 * Tree-shaken Apache ECharts SVG visualization rendered lazily inside ProjectDetailModal
 * comparing the selected project's real stack layer breakdown against the verified portfolio baseline.
 */
export function ProjectStackChart({
  project,
  allProjects = projectsData,
}: ProjectStackChartProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const hostRef = useRef<HTMLDivElement>(null);

  const metrics = useMemo(() => {
    const projectLayers = countLayers(project.stack);
    const portfolioLayers = allProjects.reduce(
      (acc, p) => {
        const l = countLayers(p.stack);
        return {
          ui: acc.ui + l.ui,
          core: acc.core + l.core,
          data: acc.data + l.data,
        };
      },
      { ui: 0, core: 0, data: 0 },
    );
    return { projectLayers, portfolioLayers };
  }, [allProjects, project.stack]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof window === 'undefined') return;

    const initialWidth = el.clientWidth > 0 ? el.clientWidth : 440;
    const chart = echarts.init(el, undefined, {
      renderer: 'svg',
      width: initialWidth,
      height: 156,
    });

    const option: StackChartOption = {
      animation: !prefersReducedMotion,
      animationDuration: 360,
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        backgroundColor: 'rgba(10, 14, 24, 0.94)',
        borderColor: 'rgba(220, 228, 240, 0.22)',
        textStyle: { color: '#f3f6fb', fontSize: 11 },
      },
      grid: { top: 14, right: 16, bottom: 26, left: 36 },
      xAxis: {
        type: 'category',
        data: ['Interface Layer', 'Core Services', 'Data & CI/CD'],
        axisLine: { lineStyle: { color: 'rgba(220, 228, 240, 0.18)' } },
        axisLabel: { color: '#c2ccd9', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: 'rgba(220, 228, 240, 0.08)' } },
        axisLabel: { color: '#8f9cb0', fontSize: 10 },
      },
      series: [
        {
          name: project.title,
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: '#fb923c', borderRadius: [4, 4, 0, 0] },
          data: [
            metrics.projectLayers.ui,
            metrics.projectLayers.core,
            metrics.projectLayers.data,
          ],
        },
        {
          name: `All ${allProjects.length} Projects`,
          type: 'bar',
          barMaxWidth: 20,
          itemStyle: { color: '#38bdf8', borderRadius: [4, 4, 0, 0] },
          data: [
            metrics.portfolioLayers.ui,
            metrics.portfolioLayers.core,
            metrics.portfolioLayers.data,
          ],
        },
      ],
    };

    chart.setOption(option);

    const handleResize = () => {
      if (el.clientWidth > 0) {
        chart.resize({ width: el.clientWidth, height: 156 });
      }
    };

    let ro: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(el);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      chart.dispose();
    };
  }, [allProjects.length, metrics, prefersReducedMotion, project.title]);

  return (
    <div
      data-testid="project-echarts-breakdown"
      className="nested-surface p-3.5 space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="type-meta text-[10.5px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
          Layer Telemetry · {project.title} vs Portfolio ({allProjects.length} Repos)
        </p>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          Apache ECharts SVG
        </span>
      </div>
      <div
        ref={hostRef}
        role="img"
        aria-label={`Bar chart comparing ${project.title} technology layers (${metrics.projectLayers.ui} interface, ${metrics.projectLayers.core} core services, ${metrics.projectLayers.data} data and CI/CD) against all ${allProjects.length} portfolio projects`}
        className="w-full h-[156px]"
      />
    </div>
  );
}

export default ProjectStackChart;
