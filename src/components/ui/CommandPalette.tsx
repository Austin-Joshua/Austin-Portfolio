import { ArrowUpRight, Command, Compass, FolderGit2, Mail, RotateCcw, Search, Sparkles, Terminal, X } from 'lucide-react';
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

interface CommandAction {
  id: string;
  group: 'Sections' | 'Projects' | 'Actions';
  label: string;
  hint: string;
  onExecute: () => void;
}

/**
 * Keyboard-accessible Ctrl+K / Cmd+K Cosmic Command Palette enabling rapid jumps
 * across Universe Planets, Project Worlds, quick actions, and diagnostic Easter egg.
 */
export function CommandPalette({
  isOpen,
  onClose,
  onToggleDiagnostic,
}: CommandPaletteProps) {
  const { prefersReducedMotion } = useMotionPreference();
  const universeNav = useOptionalUniverseNavigation();
  const [query, setQuery] = useState('');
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
      label: `Navigate to ${s.label}`,
      hint: s.route,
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
        hint: 'Sun Camera',
        onExecute: () => {
          universeNav?.resetSolarOverview();
          onClose();
        },
      },
      {
        id: 'action-warp',
        group: 'Actions',
        label: 'Trigger Hyperspace Warp Burst',
        hint: '3D Starfield',
        onExecute: () => {
          universeNav?.triggerWarpBurst();
          onClose();
        },
      },
      {
        id: 'action-diagnostic',
        group: 'Actions',
        label: 'Toggle Telemetry Diagnostic HUD',
        hint: 'Dev Easter Egg',
        onExecute: () => {
          onToggleDiagnostic();
          onClose();
        },
      },
    ];

    return [...sectionActions, ...projectActions, ...utilityActions];
  }, [onClose, onToggleDiagnostic, prefersReducedMotion, universeNav]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q),
    );
  }, [actions, query]);

  const safeActiveIndex =
    filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  const handleClose = () => {
    setQuery('');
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
          className="fixed inset-0 z-[70] flex items-start justify-center bg-[var(--surface-scrim)] px-4 pt-[12vh] backdrop-blur-sm"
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
            className="glass-surface-strong w-full max-w-[540px] overflow-hidden rounded-[var(--radius-modal)] border border-[var(--border-glass-strong)] shadow-[var(--shadow-elevated)]"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="size-4 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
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
                placeholder="Jump to planet, project, or action..."
                aria-label="Command search"
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close command palette"
                className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded-[var(--radius-chip)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--focus-ring)]"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">
                  No matching planets or projects.
                </p>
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
                        'flex w-full items-center justify-between gap-3 rounded-[var(--radius-modal-inner)] px-3 py-2 text-left transition-colors duration-100 cursor-pointer',
                        isFocused
                          ? 'bg-white/10 text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)] hover:bg-white/6',
                      ].join(' ')}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="size-3.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                        <span className="text-xs sm:text-[13px] font-medium truncate">
                          {item.label}
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 font-mono text-[10.5px] text-[var(--text-muted)]">
                        <span>{item.hint}</span>
                        <ArrowUpRight className="size-3" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]/70 px-4 py-2 font-mono text-[10px] text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1">
                <Command className="size-3" aria-hidden="true" /> ↑↓ Navigate · ↵ Run
              </span>
              <span>ESC Close</span>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
