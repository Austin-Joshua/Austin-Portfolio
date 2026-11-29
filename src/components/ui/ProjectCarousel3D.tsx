import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from 'react';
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
  return Boolean(mq?.matches);
}

/**
 * Interactive curved cylindrical 3D project stage on md+ viewports supporting
 * live pointer dragging & touch swiping across the full stage (including empty flanks),
 * trackpad horizontal gestures, edge masking, and single-DOM mobile stack fallback.
 */
export function ProjectCarousel3D({ items }: ProjectCarousel3DProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const [activeIdx, setActiveIdx] = useState(0);
  const [dragDeltaPx, setDragDeltaPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isDesktopStage, setIsDesktopStage] = useState<boolean>(readIsDesktopStage);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ active: boolean; startX: number; deltaX: number; moved: boolean }>({
    active: false,
    startX: 0,
    deltaX: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);
  const wheelCooldownRef = useRef(0);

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

  useEffect(() => {
    if (!isDragging || typeof window === 'undefined') return;

    const handleWindowMove = (event: globalThis.PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = event.clientX - dragRef.current.startX;
      if (!dragRef.current.moved && Math.abs(dx) > 6) {
        dragRef.current.moved = true;
      }
      dragRef.current.deltaX = dx;
      setDragDeltaPx(Math.max(-220, Math.min(220, dx)));
    };

    const handleWindowEnd = (event: globalThis.PointerEvent) => {
      if (!dragRef.current.active) return;
      const { deltaX, moved } = dragRef.current;
      dragRef.current.active = false;
      dragRef.current.deltaX = 0;
      dragRef.current.moved = false;
      setIsDragging(false);
      setDragDeltaPx(0);

      if (moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 90);
      }

      if (Math.abs(deltaX) >= 44) {
        stepBy(deltaX < 0 ? 1 : -1);
      } else if (!moved && safeCount > 1 && event.target === stageRef.current && stageRef.current) {
        const rect = stageRef.current.getBoundingClientRect();
        const relX = event.clientX - rect.left;
        stepBy(relX < rect.width * 0.5 ? -1 : 1);
      }
    };

    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowEnd);
    window.addEventListener('pointercancel', handleWindowEnd);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowEnd);
      window.removeEventListener('pointercancel', handleWindowEnd);
    };
  });

  if (safeCount === 0) return null;

  if (!isDesktopStage) {
    return (
      <div className="pointer-events-auto grid grid-cols-1 gap-4">
        {items.map((item, idx) => (
          <div key={item.slug}>{item.renderCard(idx === 0)}</div>
        ))}
      </div>
    );
  }

  const handleStagePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      deltaX: 0,
      moved: false,
    };
    setIsDragging(true);
  };

  const handleStageClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const handleStageWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (safeCount <= 1) return;
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || Math.abs(event.deltaX) < 22) {
      return;
    }
    const now = performance.now();
    if (now - wheelCooldownRef.current < 320) return;
    wheelCooldownRef.current = now;
    stepBy(event.deltaX > 0 ? 1 : -1);
  };

  return (
    <div
      data-testid="project-carousel-3d"
      className="pointer-events-auto space-y-4 [--carousel-step:272px] lg:[--carousel-step:355px]"
    >
      <div
        ref={stageRef}
        data-testid="project-carousel-stage"
        onPointerDown={handleStagePointerDown}
        onClickCapture={handleStageClickCapture}
        onWheel={handleStageWheel}
        style={{ perspective: '1200px', touchAction: 'pan-y' }}
        className={[
          'pointer-events-auto relative min-h-[348px] w-full overflow-x-clip py-3 edge-mask-x flex items-center justify-center select-none',
          isDragging ? 'cursor-grabbing' : 'cursor-grab',
        ].join(' ')}
      >
        {items.map((item, idx) => {
          let offset = idx - resolvedIdx;
          if (safeCount > 2) {
            if (offset > safeCount / 2) offset -= safeCount;
            if (offset < -safeCount / 2) offset += safeCount;
          }
          const isCenter = offset === 0;
          const isVisibleInArc = Math.abs(offset) <= 1 || (isDragging && Math.abs(offset) <= 2);

          const dragSlidePx = isDragging ? dragDeltaPx * 0.65 : 0;
          const dragTiltDeg = isDragging && !prefersReducedMotion ? dragDeltaPx * 0.032 : 0;
          const translateZ = Math.abs(offset) * -58;
          const rotateY = (prefersReducedMotion ? 0 : offset * -14) + dragTiltDeg;
          const scale = isCenter ? 1 : 0.92;
          const opacity = Math.abs(offset) <= 1 ? 1 : isDragging ? 0.45 : 0;

          return (
            <div
              key={item.slug}
              data-carousel-offset={offset}
              aria-hidden={Math.abs(offset) > 1}
              style={{
                transform: `translate3d(calc(var(--carousel-step) * ${offset} + ${dragSlidePx.toFixed(1)}px), 0, ${translateZ}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale})`,
                opacity,
                visibility: isVisibleInArc ? 'visible' : 'hidden',
                zIndex: 20 - Math.abs(offset) * 4,
                transition:
                  isDragging || prefersReducedMotion
                    ? 'none'
                    : 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease',
                pointerEvents: Math.abs(offset) <= 1 ? 'auto' : 'none',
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

          <div
            className="flex flex-wrap items-center justify-center gap-0.5 max-w-full"
            role="tablist"
            aria-label="Select project card"
          >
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
                  onKeyDown={(event) => {
                    if (event.key === 'ArrowRight') {
                      event.preventDefault();
                      stepBy(1);
                    } else if (event.key === 'ArrowLeft') {
                      event.preventDefault();
                      stepBy(-1);
                    }
                  }}
                  className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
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
