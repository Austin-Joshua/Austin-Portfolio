import { ArrowUpRight, Compass, FolderGit2, Mail, RotateCcw, Search, Sparkles, Terminal, X } from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMotionPreference } from '@/context/MotionPreferenceContext';
import { useOptionalUniverseNavigation } from '@/context/UniverseNavigationContext';
import { projectsData } from '@/data/projects';
import { PORTFOLIO_SECTIONS } from '@/data/sections';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { COMMAND_PALETTE_VARIANTS, REDUCED_TRANSITION } from '@/motion/variants';
import { buildProjectUrl } from '@/routes/routes';
import { navigateToSection } from '@/utils/scrollNavigation';
import { playClick } from '@/utils/soundEffects';

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleDiagnostic: () => void;
}

type CommandGroup = 'Sections' | 'Projects' | 'Actions';

interface CommandAction {
  id: string;
  group: CommandGroup;
  label: string;
  hint: string;
  onExecute: () => void;
}

const FILTER_TABS: ReadonlyArray<{ id: 'All' | CommandGroup; label: string }> = [
  { id: 'All', label: 'Everything' },
  { id: 'Projects', label: 'Projects' },
  { id: 'Sections', label: 'Sections' },
  { id: 'Actions', label: 'Quick Actions' },
];

/**
 * Keyboard-accessible Ctrl+K / Cmd+K organic Spotlight search overlay
 * for navigating portfolio sections, deployed projects, and scene actions.
 */
export function CommandPalette({
  isOpen,
  onClose,
  onToggleDiagnostic,
}: CommandPaletteProps) {
  const { prefersReducedMotion } = useMotionPreference();
  const universeNav = useOptionalUniverseNavigation();
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<'All' | CommandGroup>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useFocusTrap({
    active: isOpen,
    containerRef: dialogRef,
    initialFocusRef: inputRef,
    onEscape: onClose,
  });

  const actions = useMemo<readonly CommandAction[]>(() => {
    const sectionActions: CommandAction[] = PORTFOLIO_SECTIONS.map((s) => ({
      id: `section-${s.id}`,
      group: 'Sections',
      label: s.label,
      hint: s.route === '/' ? 'Home overview' : `Jump to ${s.label.toLowerCase()}`,
      onExecute: () => {
        navigateToSection(s.id, { universeNav, prefersReducedMotion });
        onClose();
      },
    }));

    const projectActions: CommandAction[] = projectsData.map((p) => ({
      id: `project-${p.slug}`,
      group: 'Projects',
      label: `Inspect ${p.title}`,
      hint: `${p.categoryLabel} · ${p.stack.slice(0, 3).join(', ')}`,
      onExecute: () => {
        if (typeof window !== 'undefined') {
          window.history.pushState(
            { sectionId: 'projects', projectSlug: p.slug },
            '',
            buildProjectUrl(p.slug),
          );
          window.dispatchEvent(new PopStateEvent('popstate'));
        }
        onClose();
      },
    }));

    const utilityActions: CommandAction[] = [
      {
        id: 'action-overview',
        group: 'Actions',
        label: 'Reset Solar Overview',
        hint: 'Recenter camera framing',
        onExecute: () => {
          universeNav?.resetSolarOverview();
          onClose();
        },
      },
      {
        id: 'action-warp',
        group: 'Actions',
        label: 'Trigger Starfield Impulse',
        hint: 'Subtle camera drift pulse',
        onExecute: () => {
          universeNav?.triggerWarpBurst();
          onClose();
        },
      },
      {
        id: 'action-diagnostic',
        group: 'Actions',
        label: 'Toggle Telemetry Diagnostic HUD',
        hint: 'Inspect runtime metrics',
        onExecute: () => {
          onToggleDiagnostic();
          onClose();
        },
      },
    ];

    return [...projectActions, ...sectionActions, ...utilityActions];
  }, [onClose, onToggleDiagnostic, prefersReducedMotion, universeNav]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return actions.filter((a) => {
      if (selectedGroup !== 'All' && a.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
      );
    });
  }, [actions, query, selectedGroup]);

  const safeActiveIndex =
    filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  const handleClose = () => {
    setQuery('');
    setSelectedGroup('All');
    setActiveIndex(0);
    onClose();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          data-testid="command-palette-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) handleClose();
          }}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-[#020307]/75 px-4 pt-[11vh] backdrop-blur-md"
        >
          <m.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Cosmic Command Palette"
            variants={COMMAND_PALETTE_VARIANTS}
            initial={prefersReducedMotion ? false : 'hidden'}
            animate="visible"
            exit="exit"
            transition={prefersReducedMotion ? REDUCED_TRANSITION : undefined}
            className="relative w-full max-w-[580px] overflow-hidden rounded-[var(--radius-modal)] border border-white/14 bg-[oklch(13%_0.016_258_/_0.92)] shadow-[0_28px_75px_rgba(2,3,7,0.85)] backdrop-blur-2xl"
          >
            {/* Soft organic radial sheen along search header */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full opacity-35 blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(129, 140, 248, 0.14) 50%, transparent 80%)',
              }}
            />

            <div className="relative flex items-center gap-3 px-5 py-4">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-[var(--accent-primary)]">
                <Search className="size-4" aria-hidden="true" />
              </span>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      filtered.length > 0 ? (prev + 1) % filtered.length : 0,
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((prev) =>
                      filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
                    );
                  } else if (e.key === 'Enter' && filtered[safeActiveIndex]) {
                    e.preventDefault();
                    playClick();
                    filtered[safeActiveIndex].onExecute();
                  }
                }}
                placeholder="Search projects, technologies, or sections…"
                aria-label="Command search"
                className="w-full bg-transparent text-[15px] font-normal text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close command palette"
                className="inline-flex min-h-[30px] min-w-[30px] items-center justify-center rounded-full bg-white/[0.05] text-[var(--text-muted)] hover:bg-white/[0.1] hover:text-[var(--text-primary)] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Natural pill filter bar */}
            <div className="relative flex flex-wrap items-center gap-1.5 border-y border-white/[0.07] px-5 py-2.5">
              {FILTER_TABS.map((tab) => {
                const isSelected = selectedGroup === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSelectedGroup(tab.id);
                      setActiveIndex(0);
                    }}
                    className={[
                      'rounded-full px-3 py-1 text-[11px] font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]',
                      isSelected
                        ? 'bg-white/14 text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:bg-white/[0.06] hover:text-[var(--text-secondary)]',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="max-h-[50vh] overflow-y-auto px-3 py-2.5 space-y-1">
              {filtered.length === 0 ? (
                <div className="px-4 py-10 text-center space-y-1">
                  <p className="text-sm font-medium text-[var(--text-secondary)]">
                    Nothing matched &ldquo;{query}&rdquo;
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Try searching a project like AgriFlux, LearnFlow, or a section name.
                  </p>
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const isFocused = idx === safeActiveIndex;
                  const Icon =
                    item.group === 'Projects'
                      ? FolderGit2
                      : item.id === 'action-overview'
                        ? RotateCcw
                        : item.id === 'action-warp'
                          ? Sparkles
                          : item.id === 'action-diagnostic'
                            ? Terminal
                            : item.id === 'section-contact'
                              ? Mail
                              : Compass;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        playClick();
                        item.onExecute();
                      }}
                      className={[
                        'group flex w-full items-center justify-between gap-3 rounded-[var(--radius-modal-inner)] px-3.5 py-2.5 text-left transition-all duration-150 cursor-pointer',
                        isFocused
                          ? 'bg-white/[0.09] text-[var(--text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'text-[var(--text-secondary)] hover:bg-white/[0.05]',
                      ].join(' ')}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={[
                            'inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-chip)] transition-colors',
                            isFocused
                              ? 'bg-[var(--accent-secondary)]/18 text-[var(--accent-secondary)]'
                              : 'bg-white/[0.04] text-[var(--text-muted)]',
                          ].join(' ')}
                        >
                          <Icon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="flex flex-col min-w-0">
                          <span className="text-[13px] font-medium truncate">
                            {item.label}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)] truncate">
                            {item.hint}
                          </span>
                        </span>
                      </span>
                      <ArrowUpRight
                        className={[
                          'size-3.5 shrink-0 transition-opacity duration-150',
                          isFocused ? 'opacity-90 text-[var(--text-primary)]' : 'opacity-0 group-hover:opacity-60',
                        ].join(' ')}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-2.5 text-[11px] text-[var(--text-muted)]">
              <span>Use arrow keys to browse · Enter to open</span>
              <span>Esc to close</span>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
