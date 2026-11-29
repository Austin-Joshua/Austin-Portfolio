import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BlurredIconSwap } from '@/components/ui/BlurredIconSwap';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';

export interface ProjectCarouselItem {
  readonly slug: string;
  readonly title: string;
  renderCard: (isFocused: boolean) => ReactNode;
}

export interface ProjectCarousel3DProps {
  items: readonly ProjectCarouselItem[];
}

function readIsDesktopStage(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true;
  }
  const mq = window.matchMedia('(min-width: 768px)');
  // jsdom stubbed matchMedia without real viewport layout reports false; render stack cleanly there too
  return Boolean(mq?.matches);
}

/**
 * Interactive curved cylindrical 3D project stage on md+ viewports with
 * keyboard/pointer navigation, edge masking, and single-DOM mobile stack fallback.
 */
export function ProjectCarousel3D({ items }: ProjectCarousel3DProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const [activeIdx, setActiveIdx] = useState(0);
  const [isDesktopStage, setIsDesktopStage] = useState<boolean>(readIsDesktopStage);
  const dragRef = useRef<{ active: boolean; startX: number }>({ active: false, startX: 0 });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => setIsDesktopStage(Boolean(mq.matches));
    onChange();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

  const safeCount = items.length;
  const resolvedIdx = safeCount > 0 ? Math.min(activeIdx, safeCount - 1) : 0;

  const stepBy = (delta: number) => {
    if (safeCount <= 1) return;
    setActiveIdx((prev) => (prev + delta + safeCount) % safeCount);
  };

  if (safeCount === 0) return null;

  if (!isDesktopStage) {
    return (
      <div className="grid grid-cols-1 gap-4">
        {items.map((item, idx) => (
          <div key={item.slug}>{item.renderCard(idx === 0)}</div>
        ))}
      </div>
    );
  }

  return (
    <div
      data-testid="project-carousel-3d"
      className="space-y-4 [--carousel-step:272px] lg:[--carousel-step:355px]"
    >
      <div
        onPointerDown={(event) => {
          dragRef.current = { active: true, startX: event.clientX };
        }}
        onPointerUp={(event) => {
          if (!dragRef.current.active) return;
          dragRef.current.active = false;
          const dx = event.clientX - dragRef.current.startX;
          if (Math.abs(dx) > 48) {
            stepBy(dx < 0 ? 1 : -1);
          }
        }}
        onPointerCancel={() => {
          dragRef.current.active = false;
        }}
        style={{ perspective: '1200px' }}
        className="relative min-h-[348px] w-full overflow-x-clip py-3 edge-mask-x flex items-center justify-center"
      >
        {items.map((item, idx) => {
          let offset = idx - resolvedIdx;
          if (safeCount > 2) {
            if (offset > safeCount / 2) offset -= safeCount;
            if (offset < -safeCount / 2) offset += safeCount;
          }
          const isCenter = offset === 0;
          const isVisibleInArc = Math.abs(offset) <= 1;

          const translateZ = Math.abs(offset) * -58;
          const rotateY = prefersReducedMotion ? 0 : offset * -14;
          const scale = isCenter ? 1 : 0.92;
          const opacity = isVisibleInArc ? 1 : 0;

          return (
            <div
              key={item.slug}
              data-carousel-offset={offset}
              aria-hidden={!isVisibleInArc}
              style={{
                transform: `translate3d(calc(var(--carousel-step) * ${offset}), 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                visibility: isVisibleInArc ? 'visible' : 'hidden',
                zIndex: 20 - Math.abs(offset) * 4,
                transition: prefersReducedMotion
                  ? 'none'
                  : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease',
                pointerEvents: isVisibleInArc ? 'auto' : 'none',
              }}
              className="w-[266px] lg:w-[344px] shrink-0 absolute"
            >
              {item.renderCard(isCenter)}
            </div>
          );
        })}
      </div>

      {/* Carousel controls & orbital indicators */}
      {safeCount > 1 && (
        <div className="pointer-events-auto flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Previous project in 3D carousel"
            className="glass-surface inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--planet-projects)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <BlurredIconSwap iconKey={`prev-${resolvedIdx}`}>
              <ChevronLeft className="size-4" aria-hidden="true" />
            </BlurredIconSwap>
          </button>

          <div className="flex flex-wrap items-center justify-center gap-0.5 max-w-full" role="tablist" aria-label="Select project card">
            {items.map((item, idx) => {
              const isSelected = idx === resolvedIdx;
              return (
                <button
                  key={item.slug}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Focus ${item.title}`}
                  onClick={() => setActiveIdx(idx)}
                  className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
                >
                  <span
                    aria-hidden="true"
                    className={[
                      'block h-2 rounded-full transition-all duration-200',
                      isSelected
                        ? 'w-5 bg-[var(--planet-projects)]'
                        : 'w-2 bg-[var(--border-glass-strong)] hover:bg-[var(--text-secondary)]',
                    ].join(' ')}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Next project in 3D carousel"
            className="glass-surface inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--planet-projects)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
          >
            <BlurredIconSwap iconKey={`next-${resolvedIdx}`}>
              <ChevronRight className="size-4" aria-hidden="true" />
            </BlurredIconSwap>
          </button>
        </div>
      )}
    </div>
  );
}
