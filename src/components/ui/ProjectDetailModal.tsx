import { ArrowUpRight, Award, Cpu, Layers, Target, X } from 'lucide-react';
import { AnimatePresence, m, useIsPresent } from 'motion/react';
import { Suspense, lazy, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { BlurPlaceholderImage } from '@/components/ui/BlurPlaceholderImage';
import { ProjectArchitectureDiagram } from '@/components/ui/ProjectArchitectureDiagram';
import { SkeletonBox } from '@/components/ui/SkeletonBox';
import { TagChip } from '@/components/ui/TagChip';

const LazyProjectStackChart = lazy(() => import('@/components/ui/ProjectStackChart'));
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { backdropVariants, createModalDialogVariants, REDUCED_TRANSITION } from '@/motion/variants';
import type { ProjectItem, ProjectMediaItem } from '@/types/portfolio';
import {
  hasNonEmptyText,
  isValidHttpUrl,
  isValidLocalOrHttpAssetUrl,
} from '@/utils/dataGuards';
import { playClick, playCloseModal, playOpenModal } from '@/utils/soundEffects';

export interface ProjectDetailModalProps {
  project: ProjectItem | null;
  onClose: () => void;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
}

function ProjectMediaFigure({ media }: { media: ProjectMediaItem }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const canRenderImage =
    isValidLocalOrHttpAssetUrl(media.src) &&
    hasNonEmptyText(media.alt) &&
    failedSrc !== media.src;

  return (
    <figure className="overflow-hidden rounded-[var(--radius-card)] border border-[var(--border-subtle)] bg-[var(--surface-card)]">
      {canRenderImage ? (
        <BlurPlaceholderImage
          src={media.src}
          alt={media.alt}
          width={media.width}
          height={media.height}
          loading="lazy"
          decoding="async"
          onError={() => setFailedSrc(media.src)}
          className="aspect-[16/10] w-full object-cover"
        />
      ) : (
        <div
          data-testid="project-media-fallback"
          className="aspect-[16/10] w-full flex flex-col items-center justify-center p-4 text-center"
        >
          <p className="type-meta uppercase text-[var(--text-muted)]">
            MEDIA // ASSET_UNAVAILABLE
          </p>
          {hasNonEmptyText(media.alt) && (
            <p className="type-body text-xs text-[var(--text-secondary)] mt-1">
              {media.alt}
            </p>
          )}
        </div>
      )}
    </figure>
  );
}

interface ProjectDetailDialogInnerProps {
  project: ProjectItem;
  onClose: () => void;
  fallbackFocusRef?: RefObject<HTMLElement | null>;
  prefersReducedMotion: boolean;
}

function ProjectDetailDialogInner({
  project,
  onClose,
  fallbackFocusRef,
  prefersReducedMotion,
}: ProjectDetailDialogInnerProps) {
  const isPresent = useIsPresent();
  const titleId = useId();
  const summaryId = useId();
  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const bodyScrollRef = useRef<HTMLDivElement>(null);

  const isMobileViewport =
    typeof window !== 'undefined' ? window.innerWidth < 768 : false;
  const dialogVariants = createModalDialogVariants(
    isMobileViewport,
    prefersReducedMotion,
  );

  const [sheetDragY, setSheetDragY] = useState(0);
  const sheetDragRef = useRef<{ active: boolean; startY: number }>({
    active: false,
    startY: 0,
  });

  const handleCloseWithSound = () => {
    playCloseModal();
    onClose();
  };

  const handleSheetPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || typeof window === 'undefined' || window.innerWidth >= 768) {
      return;
    }
    if ((event.target as HTMLElement).closest('a, button')) return;
    sheetDragRef.current = { active: true, startY: event.clientY };
  };

  const handleSheetPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!sheetDragRef.current.active) return;
    const dy = Math.max(0, event.clientY - sheetDragRef.current.startY);
    setSheetDragY(dy);
  };

  const handleSheetPointerEnd = () => {
    if (!sheetDragRef.current.active) return;
    sheetDragRef.current.active = false;
    if (sheetDragY > 84) {
      setSheetDragY(0);
      handleCloseWithSound();
      return;
    }
    setSheetDragY(0);
  };

  useEffect(() => {
    if (isPresent) {
      playOpenModal();
    }
  }, [isPresent, project.slug]);

  // Immediately release trap and restore focus when AnimatePresence begins exiting
  useFocusTrap({
    active: isPresent,
    containerRef: dialogRef,
    initialFocusRef: closeButtonRef,
    onEscape: handleCloseWithSound,
    fallbackFocusRef,
  });

  useEffect(() => {
    if (!isPresent || typeof document === 'undefined') {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      const currentPadding =
        Number.parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';

    const backdropNode = backdropRef.current;
    const savedSiblings: Array<{
      element: HTMLElement;
      hadAriaHidden: string | null;
      hadInert: boolean;
    }> = [];

    for (const child of Array.from(document.body.children)) {
      if (
        !(child instanceof HTMLElement) ||
        child === backdropNode ||
        child.tagName === 'SCRIPT' ||
        child.tagName === 'STYLE'
      ) {
        continue;
      }

      const htmlChild = child as HTMLElement & { inert?: boolean };
      savedSiblings.push({
        element: child,
        hadAriaHidden: child.getAttribute('aria-hidden'),
        hadInert: Boolean(htmlChild.inert),
      });

      child.setAttribute('aria-hidden', 'true');
      if ('inert' in htmlChild) {
        htmlChild.inert = true;
      }
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;

      for (const entry of savedSiblings) {
        if (entry.hadAriaHidden === null) {
          entry.element.removeAttribute('aria-hidden');
        } else {
          entry.element.setAttribute('aria-hidden', entry.hadAriaHidden);
        }

        const htmlElement = entry.element as HTMLElement & { inert?: boolean };
        if ('inert' in htmlElement) {
          htmlElement.inert = entry.hadInert;
        }
      }
    };
  }, [isPresent]);

  useEffect(() => {
    if (bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [project.slug]);

  const validOutcomes = (project.outcomes ?? []).filter((outcome) =>
    hasNonEmptyText(outcome),
  );
  const validStack = project.stack.filter((tech) => hasNonEmptyText(tech));
  const validMedia = (project.media ?? []).filter((item) =>
    hasNonEmptyText(item.src),
  );
  const hasGithub = isValidHttpUrl(project.links.github);
  const hasLive = isValidHttpUrl(project.links.live);

  return (
    <m.div
      ref={backdropRef}
      data-testid="project-modal-backdrop"
      role="presentation"
      variants={backdropVariants}
      initial={prefersReducedMotion ? false : 'hidden'}
      animate="visible"
      exit="exit"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleCloseWithSound();
        }
      }}
      className={[
        'fixed inset-0 z-50 flex items-end md:items-center justify-center',
        'p-0 md:p-6 bg-[var(--surface-scrim)]',
        !isPresent ? 'pointer-events-none' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <m.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={summaryId}
        data-reduced-motion={prefersReducedMotion ? 'true' : 'false'}
        variants={dialogVariants}
        initial={prefersReducedMotion ? false : 'hidden'}
        animate="visible"
        exit="exit"
        transition={prefersReducedMotion ? REDUCED_TRANSITION : undefined}
        style={
          !prefersReducedMotion && sheetDragY > 0
            ? { transform: `translateY(${sheetDragY}px)` }
            : undefined
        }
        className={[
          'glass-surface-strong relative flex w-full flex-col',
          'max-h-[90dvh] md:max-h-[85vh] md:max-w-[880px]',
          'rounded-t-[var(--radius-modal)] rounded-b-none md:rounded-[var(--radius-modal)]',
          'overflow-hidden text-[var(--text-primary)] shadow-[var(--shadow-elevated)]',
        ].join(' ')}
      >
        <div
          onPointerDown={handleSheetPointerDown}
          onPointerMove={handleSheetPointerMove}
          onPointerUp={handleSheetPointerEnd}
          onPointerCancel={handleSheetPointerEnd}
          data-testid="project-sheet-header"
          className="sticky top-0 z-10 flex flex-col border-b border-[var(--border-subtle)] bg-[var(--surface-elevated)]/95 backdrop-blur-md touch-none md:touch-auto"
        >
          {/* Mobile bottom-sheet swipe grab indicator */}
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-white/25 md:hidden"
          />
          <div className="flex items-start justify-between gap-4 px-5 py-4 md:px-7 md:py-5">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="tabular-nums inline-flex items-center rounded-full border border-[var(--border-glass)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {project.indexCode}
                </span>
                {hasNonEmptyText(project.categoryLabel) && (
                  <TagChip variant="accent">{project.categoryLabel}</TagChip>
                )}
                {hasLive && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-2.5 py-0.5 text-[10.5px] font-medium text-[#2DD4BF]">
                    <span className="size-1.5 rounded-full bg-[#2DD4BF]" aria-hidden="true" />
                    Live Deployed
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2
                  id={titleId}
                  className="type-h3 text-lg sm:text-xl text-[var(--text-primary)] break-words"
                >
                  {project.title}
                </h2>
                {hasNonEmptyText(project.role) && project.role && (
                  <span className="text-xs text-[var(--text-muted)]">
                    · {project.role}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {hasLive && project.links.live && (
                <a
                  href={project.links.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-control)] bg-[var(--accent-primary)] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-on-accent)] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px]"
                >
                  <span>Open App</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              )}
              <button
                ref={closeButtonRef}
                type="button"
                onClick={handleCloseWithSound}
                aria-label="Close project details"
                className={[
                  'glass-surface inline-flex min-h-[42px] min-w-[42px] sm:px-2.5 shrink-0 items-center justify-center gap-1.5',
                  'rounded-[var(--radius-control)] text-[var(--text-primary)] cursor-pointer',
                  'hover:border-[var(--accent-primary)] hover:bg-[var(--surface-card)]',
                  'focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px]',
                ].join(' ')}
              >
                <span className="hidden sm:inline font-mono text-[10px] text-[var(--text-muted)]" aria-hidden="true">
                  Esc
                </span>
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={bodyScrollRef}
          className="overflow-y-auto px-5 py-4 md:px-6 md:py-5 space-y-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        >
          {/* Mission Briefing Lead + Verified Outcomes Highlight */}
          <div className="nested-surface p-4 space-y-3 border-l-2 border-l-[var(--planet-projects)]">
            <p id={summaryId} className="text-sm sm:text-[15px] leading-relaxed text-[var(--text-primary)]">
              {project.summary}
            </p>
            {hasNonEmptyText(project.role) && project.role && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                  <Cpu className="size-3.5" aria-hidden="true" />
                  ROLE &amp; CONTRIBUTION:
                </span>
                <span>{project.role}</span>
              </div>
            )}
            {validOutcomes.length > 0 && (
              <div className="pt-1 space-y-1.5 border-t border-[var(--border-subtle)]/70">
                <h3 className="inline-flex items-center gap-1.5 type-meta text-[10.5px] uppercase text-[var(--accent-gold)]">
                  <Award className="size-3.5" aria-hidden="true" />
                  VERIFIED OUTCOMES
                </h3>
                <ul className="flex flex-wrap gap-2 list-none pl-0">
                  {validOutcomes.map((outcome, idx) => (
                    <li
                      key={`${project.slug}-outcome-${idx}`}
                      className="inline-flex items-center rounded-full border border-[var(--accent-gold)]/35 bg-[var(--accent-gold)]/10 px-3 py-1 text-xs font-medium text-[var(--text-primary)]"
                    >
                      {outcome}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 2-Column Challenge <-> Technical Solution Split */}
          {(hasNonEmptyText(project.problem) || hasNonEmptyText(project.approach)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {hasNonEmptyText(project.problem) && (
                <div className="nested-surface p-4 space-y-2 border-t-2 border-t-[#FB923C]/70">
                  <h3 className="inline-flex items-center gap-1.5 type-meta text-[10.5px] uppercase text-[#FB923C]">
                    <Target className="size-3.5" aria-hidden="true" />
                    PROBLEM STATEMENT
                  </h3>
                  <p className="type-body text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {project.problem}
                  </p>
                </div>
              )}

              {hasNonEmptyText(project.approach) && (
                <div className="nested-surface p-4 space-y-2 border-t-2 border-t-[#38BDF8]/70">
                  <h3 className="inline-flex items-center gap-1.5 type-meta text-[10.5px] uppercase text-[#38BDF8]">
                    <Layers className="size-3.5" aria-hidden="true" />
                    TECHNICAL APPROACH
                  </h3>
                  <p className="type-body text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    {project.approach}
                  </p>
                </div>
              )}
            </div>
          )}

          {validStack.length > 0 && (
            <>
              <ProjectArchitectureDiagram project={project} />
              <Suspense
                fallback={
                  <SkeletonBox
                    className="h-[204px] w-full"
                    label="Loading project technology telemetry"
                  />
                }
              >
                <LazyProjectStackChart project={project} />
              </Suspense>
            </>
          )}

          {validStack.length > 0 && (
            <div className="space-y-2">
              <h3 className="type-meta uppercase text-[var(--text-muted)]">
                TECHNOLOGY STACK
              </h3>
              <div className="flex flex-wrap gap-2">
                {validStack.map((tech) => (
                  <TagChip key={`${project.slug}-${tech}`}>{tech}</TagChip>
                ))}
              </div>
            </div>
          )}

          {validMedia.length > 0 && (
            <div className="space-y-3">
              <h3 className="type-meta uppercase text-[var(--text-muted)]">
                MEDIA
              </h3>
              <div className="grid grid-cols-1 gap-4">
                {validMedia.map((item, idx) => (
                  <ProjectMediaFigure
                    key={`${project.slug}-media-${idx}-${item.src}`}
                    media={item}
                  />
                ))}
              </div>
            </div>
          )}

          {(hasGithub || hasLive) && (
            <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-subtle)] pt-5">
              {hasGithub && project.links.github && (
                <a
                  href={project.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className={[
                    'glass-surface inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5',
                    'rounded-[var(--radius-control)] font-mono text-xs font-medium text-[var(--text-primary)]',
                    'hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]',
                    'focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px]',
                  ].join(' ')}
                >
                  <span>GitHub Repository</span>
                  <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </a>
              )}
              {hasLive && project.links.live && (
                <a
                  href={project.links.live}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playClick()}
                  className={[
                    'inline-flex min-h-[44px] items-center gap-2 px-4 py-2.5',
                    'rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-[var(--text-on-accent)]',
                    'font-mono text-xs font-semibold hover:brightness-110',
                    'focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)] focus-visible:outline-offset-[3px]',
                  ].join(' ')}
                >
                  <span>Live Demo</span>
                  <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </m.div>
    </m.div>
  );
}

export function ProjectDetailModal({
  project,
  onClose,
  fallbackFocusRef,
}: ProjectDetailModalProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();

  if (typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {project ? (
        <ProjectDetailDialogInner
          key="project-detail-dialog"
          project={project}
          onClose={onClose}
          fallbackFocusRef={fallbackFocusRef}
          prefersReducedMotion={prefersReducedMotion}
        />
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
