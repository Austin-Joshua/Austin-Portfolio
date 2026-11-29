import { ArrowUpRight, LayoutGrid, Orbit, Search, X } from 'lucide-react';
import { m } from 'motion/react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { SectionShell } from '@/components/layout/SectionShell';
import { BlurredIconSwap } from '@/components/ui/BlurredIconSwap';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { LiveAnnouncer } from '@/components/ui/LiveAnnouncer';
import { ProjectCarousel3D } from '@/components/ui/ProjectCarousel3D';
import { ProjectDetailModal } from '@/components/ui/ProjectDetailModal';
import { SideReveal } from '@/components/ui/SideReveal';
import { TagChip } from '@/components/ui/TagChip';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';
import { useOptionalUndoToast } from '@/context/UndoToastContext';
import { useOptionalUniverseNavigation } from '@/context/UniverseNavigationContext';
import { projectsData } from '@/data/projects';
import { useProjectUrlState } from '@/hooks/useProjectUrlState';
import { FILTER_LAYOUT_TRANSITION, REDUCED_TRANSITION } from '@/motion/variants';
import type { ProjectItem } from '@/types/portfolio';
import { hasNonEmptyText, isValidHttpUrl } from '@/utils/dataGuards';
import { preloadCommandPaletteChunk, preloadProjectDetailChunks } from '@/utils/prefetchChunks';
import {
  ALL_PROJECT_CATEGORY,
  extractProjectCategories,
  filterProjectsByCategory,
  formatProjectCountAnnouncement,
  type ProjectCategoryOption,
} from '@/utils/projectFilters';
import { scrollToSection } from '@/utils/scrollNavigation';
import { playClick, playProjectWorldSound } from '@/utils/soundEffects';
import { runViewTransition } from '@/utils/viewTransitions';

export interface ProjectsSectionProps {
  projects?: readonly ProjectItem[];
  categories?: readonly ProjectCategoryOption[];
}

const ACCENT_BY_SLUG: Record<string, string> = {
  agriflux: '#2DD4BF',
  civiq: '#FB923C',
  'resq-meal': '#FACC15',
  'rit-digital-twin': '#38BDF8',
  neuroram: '#F472B6',
  'cortex-mail': '#818CF8',
  learnflow: '#38BDF8',
  'aivoa-ai-rca': '#C084FC',
  farmsync: '#2DD4BF',
  'infinitus-portal': '#FACC15',
};

function getProjectAccent(slug: string): string {
  return ACCENT_BY_SLUG[slug] ?? 'var(--planet-projects)';
}

export function ProjectsSection({
  projects = projectsData,
  categories,
}: ProjectsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>(ALL_PROJECT_CATEGORY);
  const [viewMode, setViewMode] = useState<'orbital' | 'grid'>('orbital');
  const [announcement, setAnnouncement] = useState<string>('');
  const sectionBodyRef = useRef<HTMLDivElement>(null);
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const universeNav = useOptionalUniverseNavigation();
  const undoToast = useOptionalUndoToast();

  const validProjects = useMemo(
    () =>
      projects.filter(
        (project) => hasNonEmptyText(project.slug) && hasNonEmptyText(project.title),
      ),
    [projects],
  );

  const handleInvalidDeepLink = useCallback(() => {
    scrollToSection('projects', {
      prefersReducedMotion,
      focusTarget: false,
      updateRoute: false,
    });
  }, [prefersReducedMotion]);

  const {
    activeProject,
    invalidSlugNotice,
    dismissInvalidSlugNotice,
    openProject,
    closeProject,
  } = useProjectUrlState({
    projects: validProjects,
    onInvalidSlug: handleInvalidDeepLink,
  });

  const filterOptions =
    categories && categories.length > 0
      ? categories
      : extractProjectCategories(validProjects);

  const invalidNoticeBanner = invalidSlugNotice ? (
    <GlassCard
      variant="elevated"
      padding="sm"
      data-testid="invalid-project-notice"
      className="pointer-events-auto flex flex-wrap items-center justify-between gap-3 border-[var(--status-warning)]"
    >
      <LiveAnnouncer
        message={invalidSlugNotice}
        politeness="polite"
        visible
        className="text-sm text-[var(--status-warning)]"
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          playClick();
          dismissInvalidSlugNotice();
        }}
        aria-label="Dismiss invalid project link notice"
        leftIcon={<X className="size-4" />}
      >
        Dismiss
      </Button>
    </GlassCard>
  ) : null;

  if (validProjects.length === 0) {
    return (
      <SectionShell id="projects" title="Projects">
        <div className="pointer-events-none space-y-6">
          {invalidNoticeBanner}
          <GlassCard padding="lg" variant="elevated" className="pointer-events-auto">
            <p className="type-meta text-xs text-[var(--text-muted)] mb-2">
              Projects
            </p>
            <p className="type-body text-[var(--text-secondary)] max-w-[68ch]">
              No projects added yet.
            </p>
          </GlassCard>
        </div>
      </SectionShell>
    );
  }

  const resolvedCategory = filterOptions.some((opt) => opt.id === activeCategory)
    ? activeCategory
    : ALL_PROJECT_CATEGORY;

  const filteredProjects = filterProjectsByCategory(validProjects, resolvedCategory);

  const handleSelectCategory = (option: ProjectCategoryOption) => {
    const previousCategory = resolvedCategory;
    playClick();
    runViewTransition(() => {
      setActiveCategory(option.id);
    }, prefersReducedMotion);
    universeNav?.pulsePlanet(
      'projects',
      0.8,
      option.id === ALL_PROJECT_CATEGORY ? '' : option.label,
    );
    const nextFiltered = filterProjectsByCategory(validProjects, option.id);
    setAnnouncement(formatProjectCountAnnouncement(nextFiltered.length, option.label));

    if (option.id === ALL_PROJECT_CATEGORY && previousCategory !== ALL_PROJECT_CATEGORY) {
      const prevLabel =
        filterOptions.find((o) => o.id === previousCategory)?.label ?? previousCategory;
      undoToast?.showToast({
        id: 'projects-filter-reset',
        message: `Cleared "${prevLabel}" project filter`,
        onUndo: () => {
          runViewTransition(() => setActiveCategory(previousCategory), prefersReducedMotion);
        },
      });
    }
  };

  const handleResetFilters = () => {
    const previousCategory = resolvedCategory;
    playClick();
    runViewTransition(() => {
      setActiveCategory(ALL_PROJECT_CATEGORY);
    }, prefersReducedMotion);
    universeNav?.pulsePlanet('projects', 0.65, '');
    setAnnouncement(formatProjectCountAnnouncement(validProjects.length, 'All'));
    if (previousCategory !== ALL_PROJECT_CATEGORY) {
      undoToast?.showToast({
        id: 'projects-filter-reset',
        message: 'Project filters reset',
        onUndo: () => {
          runViewTransition(() => setActiveCategory(previousCategory), prefersReducedMotion);
        },
      });
    }
  };

  const layoutTransition = prefersReducedMotion
    ? REDUCED_TRANSITION
    : FILTER_LAYOUT_TRANSITION;

  return (
    <SectionShell
      id="projects"
      title="Projects"
      description="Selected engineering and AI systems. Open any project for problem framing, architecture notes, and links."
    >
      <div
        ref={sectionBodyRef}
        tabIndex={-1}
        className="pointer-events-none space-y-8 focus:outline-none"
      >
        {invalidNoticeBanner}

        <SideReveal direction="left">
          <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-4">
            <div
              role="group"
              aria-label="Filter projects by category"
              className="flex flex-wrap gap-2.5"
            >
              {filterOptions.map((option) => {
                const isSelected = option.id === resolvedCategory;

                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectCategory(option)}
                    className={[
                      'inline-flex min-h-[40px] md:min-h-[34px] items-center px-3.5 py-1.5 rounded-[var(--radius-control)]',
                      'font-mono text-xs font-medium cursor-pointer border transition-[background-color,border-color,color] duration-150',
                      'focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px]',
                      isSelected
                        ? 'bg-[var(--planet-projects)] text-[#020307] border-[var(--planet-projects)] font-semibold'
                        : 'glass-surface text-[var(--text-secondary)] hover:border-[var(--planet-projects)] hover:text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onMouseEnter={preloadCommandPaletteChunk}
                onFocus={preloadCommandPaletteChunk}
                onClick={() => {
                  playClick();
                  if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('aj-open-command-palette'));
                  }
                }}
                aria-label="Search portfolio projects and sections"
                className="inline-flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-glass)] bg-[var(--surface-elevated)]/85 px-3 py-1 font-sans text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <Search className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Search</span>
              </button>

              <button
                type="button"
                data-testid="projects-view-toggle"
                onClick={() => {
                  playClick();
                  runViewTransition(() => {
                    setViewMode((prev) => (prev === 'orbital' ? 'grid' : 'orbital'));
                  }, prefersReducedMotion);
                }}
                aria-label={
                  viewMode === 'orbital'
                    ? 'Switch to All-Cards Grid view'
                    : 'Switch to 3D Orbital Carousel view'
                }
                className="hidden md:inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-control)] border border-[var(--border-glass)] bg-[var(--surface-elevated)]/85 px-3 py-1 font-mono text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--planet-projects)] cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <BlurredIconSwap iconKey={viewMode}>
                  {viewMode === 'orbital' ? (
                    <Orbit className="size-3.5 text-[var(--planet-projects)]" aria-hidden="true" />
                  ) : (
                    <LayoutGrid className="size-3.5 text-[var(--planet-projects)]" aria-hidden="true" />
                  )}
                </BlurredIconSwap>
                <span>{viewMode === 'orbital' ? '3D Orbit' : 'Grid'}</span>
              </button>

              <p className="type-meta text-xs text-[var(--text-muted)] tabular-nums">
                {filteredProjects.length}{' '}
                {filteredProjects.length === 1 ? 'project' : 'projects'}
              </p>
            </div>
          </div>
        </SideReveal>

        <LiveAnnouncer message={announcement} politeness="polite" />

        {filteredProjects.length > 0 ? (
          viewMode === 'orbital' ? (
            <ProjectCarousel3D
              items={filteredProjects.map((project) => {
                const accent = getProjectAccent(project.slug);
                const cleanStack = project.stack.filter((item) => hasNonEmptyText(item));
                const visibleStack = cleanStack.slice(0, 4);
                const extraCount = Math.max(0, cleanStack.length - 4);
                const externalLinks = [
                  isValidHttpUrl(project.links.github) && project.links.github
                    ? { label: 'GitHub', href: project.links.github, primary: false }
                    : null,
                  isValidHttpUrl(project.links.live) && project.links.live
                    ? { label: 'Live Demo', href: project.links.live, primary: true }
                    : null,
                ].filter((entry): entry is { label: string; href: string; primary: boolean } => entry !== null);

                return {
                  slug: project.slug,
                  title: project.title,
                  renderCard: (isFocused: boolean) => (
                    <article
                      onMouseEnter={preloadProjectDetailChunks}
                      onFocus={preloadProjectDetailChunks}
                      className={[
                        'glass-surface group relative flex w-full flex-col justify-between gap-4 p-5 cursor-pointer transition-[border-color,background-color] duration-150 hover:border-[var(--planet-projects)]/70 hover:bg-[var(--surface-card)]/90',
                        isFocused ? 'border-[var(--planet-projects)]/55 shadow-[var(--shadow-elevated)]' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      style={{ borderTop: `2px solid ${accent}` }}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="type-meta text-[11px]" style={{ color: accent }}>
                            {project.categoryLabel}
                          </span>
                          {project.outcomes?.[0] && (
                            <span className="type-meta text-[10.5px] text-[var(--planet-achievements)] truncate max-w-[12rem]">
                              {project.outcomes[0]}
                            </span>
                          )}
                        </div>

                        <h3 className="type-h3 text-[var(--text-primary)] group-hover:text-[var(--planet-projects)] transition-colors duration-150">
                          {project.title}
                        </h3>

                        <p className="type-body text-xs sm:text-[13px] text-[var(--text-secondary)]">
                          {project.summary}
                        </p>

                        {visibleStack.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {visibleStack.map((tech) => (
                              <TagChip key={tech}>{tech}</TagChip>
                            ))}
                            {extraCount > 0 && <TagChip>+{extraCount}</TagChip>}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <button
                          type="button"
                          className="inline-flex min-h-[38px] md:min-h-[32px] min-w-[44px] items-center justify-center rounded-[var(--radius-nested)] border border-[var(--border-glass)] bg-transparent px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] select-none whitespace-nowrap cursor-pointer transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-[var(--accent-primary)] group-hover:bg-[var(--surface-card)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px] after:content-[''] after:absolute after:inset-0 after:z-[1]"
                          onClick={() => {
                            playProjectWorldSound(project.slug);
                            universeNav?.pulsePlanet('projects', 1.1, project.title);
                            openProject(project.slug);
                          }}
                          aria-label={`Inspect Details — ${project.title}`}
                        >
                          Inspect Details
                        </button>

                        <div className="relative z-10 flex items-center gap-1.5">
                          {externalLinks.map((ext) => (
                            <a
                              key={ext.label}
                              href={ext.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => playClick()}
                              className={[
                                'inline-flex min-h-[36px] items-center gap-1 px-2 py-1 rounded-[var(--radius-nested)] font-mono text-[11px] sm:text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[2px]',
                                ext.primary
                                  ? 'font-semibold hover:brightness-110'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                              ].join(' ')}
                              style={ext.primary ? { color: accent } : undefined}
                            >
                              <span>{ext.label}</span>
                              <ArrowUpRight className="size-3" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </article>
                  ),
                };
              })}
            />
          ) : (
            <div className="pointer-events-none grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map((project, idx) => {
              const accent = getProjectAccent(project.slug);
              const cleanStack = project.stack.filter((item) => hasNonEmptyText(item));
              const visibleStack = cleanStack.slice(0, 4);
              const extraCount = Math.max(0, cleanStack.length - 4);
              const externalLinks = [
                isValidHttpUrl(project.links.github) && project.links.github
                  ? { label: 'GitHub', href: project.links.github, primary: false }
                  : null,
                isValidHttpUrl(project.links.live) && project.links.live
                  ? { label: 'Live Demo', href: project.links.live, primary: true }
                  : null,
              ].filter((entry): entry is { label: string; href: string; primary: boolean } => entry !== null);

              return (
                <SideReveal
                  key={project.slug}
                  direction={idx % 2 === 0 ? 'left' : 'right'}
                  className="pointer-events-auto flex"
                >
                  <m.article
                    layout={!prefersReducedMotion}
                    transition={layoutTransition}
                    onMouseEnter={preloadProjectDetailChunks}
                    onFocus={preloadProjectDetailChunks}
                    className="glass-surface group relative flex w-full flex-col justify-between gap-4 p-5 cursor-pointer transition-[border-color,background-color] duration-150 hover:border-[var(--planet-projects)]/70 hover:bg-[var(--surface-card)]/90"
                    style={{ borderTop: `2px solid ${accent}` }}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="type-meta text-[11px]" style={{ color: accent }}>
                          {project.categoryLabel}
                        </span>
                        {project.outcomes?.[0] && (
                          <span className="type-meta text-[10.5px] text-[var(--planet-achievements)] truncate max-w-[13rem]">
                            {project.outcomes[0]}
                          </span>
                        )}
                      </div>

                      <h3 className="type-h3 text-[var(--text-primary)] group-hover:text-[var(--planet-projects)] transition-colors duration-150">
                        {project.title}
                      </h3>

                      <p className="type-body text-xs sm:text-[13px] text-[var(--text-secondary)]">
                        {project.summary}
                      </p>

                      {visibleStack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {visibleStack.map((tech) => (
                            <TagChip key={tech}>{tech}</TagChip>
                          ))}
                          {extraCount > 0 && <TagChip>+{extraCount}</TagChip>}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        className="inline-flex min-h-[38px] md:min-h-[32px] min-w-[44px] items-center justify-center rounded-[var(--radius-control)] border border-[var(--border-glass)] bg-transparent px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] select-none whitespace-nowrap cursor-pointer transition-[background-color,border-color,color] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:border-[var(--accent-primary)] group-hover:bg-[var(--surface-card)] focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px] after:content-[''] after:absolute after:inset-0 after:z-[1]"
                        onClick={() => {
                          playProjectWorldSound(project.slug);
                          universeNav?.pulsePlanet('projects', 1.1, project.title);
                          openProject(project.slug);
                        }}
                        aria-label={`Inspect Details — ${project.title}`}
                      >
                        Inspect Details
                      </button>

                      <div className="relative z-10 flex items-center gap-1.5">
                        {externalLinks.map((ext) => (
                          <a
                            key={ext.label}
                            href={ext.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => playClick()}
                            className={[
                              'inline-flex min-h-[36px] items-center gap-1 px-2 py-1 rounded-[var(--radius-control)] font-mono text-[11px] sm:text-xs transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[2px]',
                              ext.primary
                                ? 'font-semibold hover:brightness-110'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                            ].join(' ')}
                            style={ext.primary ? { color: accent } : undefined}
                          >
                            <span>{ext.label}</span>
                            <ArrowUpRight className="size-3" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </m.article>
                </SideReveal>
              );
            })}
          </div>
          )
        ) : (
          <GlassCard
            padding="lg"
            variant="elevated"
            className="pointer-events-auto border-dashed text-center space-y-4"
          >
            <p className="type-body text-[var(--text-secondary)]">
              No projects match this filter.
            </p>
            <div>
              <Button variant="secondary" size="md" onClick={handleResetFilters}>
                Reset filters
              </Button>
            </div>
          </GlassCard>
        )}
      </div>

      <ProjectDetailModal
        project={activeProject}
        onClose={closeProject}
        fallbackFocusRef={sectionBodyRef}
      />
    </SectionShell>
  );
}
