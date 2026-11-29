import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { App } from '@/App';
import { ProjectsSection } from '@/components/sections/ProjectsSection';
import { BlurredIconSwap } from '@/components/ui/BlurredIconSwap';
import { BlurPlaceholderImage } from '@/components/ui/BlurPlaceholderImage';
import { FluidRevealCard } from '@/components/ui/FluidRevealCard';
import { InteractiveIdentityEmblem } from '@/components/ui/InteractiveIdentityEmblem';
import { KineticDecryptedText } from '@/components/ui/KineticDecryptedText';
import { MagneticElement } from '@/components/ui/MagneticElement';
import { ProjectArchitectureDiagram } from '@/components/ui/ProjectArchitectureDiagram';
import { ProjectCarousel3D } from '@/components/ui/ProjectCarousel3D';
import { ProjectDetailModal } from '@/components/ui/ProjectDetailModal';
import { ProjectStackChart } from '@/components/ui/ProjectStackChart';
import { SkeletonBox } from '@/components/ui/SkeletonBox';
import { SkillsConstellation } from '@/components/ui/SkillsConstellation';
import { MotionPreferenceProvider } from '@/context/MotionPreferenceContext';
import { UndoToastProvider } from '@/context/UndoToastContext';
import { projectsData } from '@/data/projects';
import { skillsData } from '@/data/skills';

function renderWithProviders(ui: React.ReactElement) {
  return render(<MotionPreferenceProvider>{ui}</MotionPreferenceProvider>);
}

describe('Master Upgrade Interactive Features', () => {
  const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia');

  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    window.localStorage.setItem('aj-cosmic-intro-seen', '1');
  });

  afterEach(() => {
    if (originalMatchMedia) {
      Object.defineProperty(window, 'matchMedia', originalMatchMedia);
    }
    vi.restoreAllMocks();
  });

  it('opens Ctrl+K Command Palette, filters actions, toggles telemetry diagnostic Easter egg, and passes axe', async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />);

    expect(screen.queryByRole('dialog', { name: 'Cosmic Command Palette' })).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const palette = await screen.findByRole('dialog', { name: 'Cosmic Command Palette' });
    expect(palette).toBeInTheDocument();
    expect(await axe(palette)).toHaveNoViolations();

    const searchInput = screen.getByRole('textbox', { name: 'Command search' });
    await user.type(searchInput, 'Diagnostic');
    const diagnosticBtn = screen.getByRole('button', { name: /Toggle Telemetry Diagnostic HUD/i });
    await user.click(diagnosticBtn);

    expect(screen.getByTestId('developer-diagnostic-hud')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close telemetry diagnostic' }));
    expect(screen.queryByTestId('developer-diagnostic-hud')).not.toBeInTheDocument();
  });

  it('renders single-DOM 3D curved project carousel on desktop matchMedia and cycles cards', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('min-width: 768px'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const user = userEvent.setup();
    renderWithProviders(
      <ProjectCarousel3D
        items={projectsData.slice(0, 3).map((p) => ({
          slug: p.slug,
          title: p.title,
          renderCard: (focused) => (
            <article data-focused={focused ? 'true' : 'false'}>{p.title}</article>
          ),
        }))}
      />,
    );

    expect(screen.getByTestId('project-carousel-3d')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByText('AgriFlux')).toHaveAttribute('data-focused', 'true');

    await user.click(screen.getByRole('button', { name: 'Next project in 3D carousel' }));
    expect(screen.getByText('CIVIQ')).toHaveAttribute('data-focused', 'true');

    // Dragging/swiping on empty carousel stage area advances cards too
    const stage = screen.getByTestId('project-carousel-stage');
    fireEvent.pointerDown(stage, { clientX: 400, button: 0, pointerType: 'mouse' });
    fireEvent.pointerMove(window, { clientX: 310 });
    fireEvent.pointerUp(window);
    expect(screen.getByText('ResQ Meal')).toHaveAttribute('data-focused', 'true');
  });

  it('renders SkillsConstellation, ProjectArchitectureDiagram, and InteractiveIdentityEmblem accessibly', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();

    const { container } = renderWithProviders(
      <div>
        <SkillsConstellation
          categories={skillsData}
          projects={projectsData}
          selectedSkillId="typescript"
          hoveredSkillId={null}
          onSelectSkillId={onSelect}
        />
        <ProjectArchitectureDiagram project={projectsData[0]} />
        <InteractiveIdentityEmblem />
        <FluidRevealCard>
          <MagneticElement>
            <button type="button">
              <BlurredIconSwap iconKey="a">
                <span>Action</span>
              </BlurredIconSwap>
            </button>
          </MagneticElement>
        </FluidRevealCard>
      </div>,
    );

    expect(screen.getByTestId('skills-constellation')).toHaveTextContent('TypeScript bonds');
    expect(screen.getByTestId('skills-constellation')).toHaveTextContent('25 Nodes · 4 Layers');
    await user.click(screen.getByRole('button', { name: 'CNN Feature Map' }));
    expect(screen.getByTestId('skills-constellation')).toHaveTextContent('CONV2D FEATURE MAPS');
    await user.click(screen.getByRole('button', { name: 'Human Cortex' }));
    expect(screen.getByTestId('skills-constellation')).toHaveTextContent('SYNAPTIC ASSOCIATION');
    expect(screen.getByTestId('project-architecture-diagram')).toHaveTextContent(
      'Verified System Topology',
    );
    await user.click(screen.getByTestId('interactive-identity-emblem'));
    expect(screen.getByText('Momentum ×1')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('renders KineticDecryptedText safely with sr-only copy and renders real-data ProjectStackChart', async () => {
    const { container } = renderWithProviders(
      <div>
        <KineticDecryptedText text="Software & AI Engineer" />
        <ProjectStackChart project={projectsData[0]} />
      </div>,
    );

    const kineticEl = screen.getByTestId('kinetic-decrypted-text');
    expect(kineticEl).toHaveTextContent('Software & AI Engineer');

    const chartWrapper = screen.getByTestId('project-echarts-breakdown');
    expect(chartWrapper).toBeInTheDocument();
    expect(chartWrapper).toHaveTextContent('Layer Telemetry · AgriFlux vs Portfolio');
    expect(screen.getByRole('img', { name: /Bar chart comparing AgriFlux technology layers/i })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('supports Undo toast on filter reset, SkeletonBox/BlurPlaceholderImage, and mobile swipe-to-dismiss sheet', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MotionPreferenceProvider>
        <UndoToastProvider>
          <SkeletonBox className="h-12 w-full" label="Loading preview box" />
          <BlurPlaceholderImage
            src="/assets/brand/aj-emblem.png"
            alt="AJ placeholder preview"
            width={64}
            height={64}
          />
          <ProjectsSection projects={projectsData} />
        </UndoToastProvider>
      </MotionPreferenceProvider>,
    );

    expect(screen.getByTestId('skeleton-loader')).toBeInTheDocument();
    expect(screen.getByTestId('blur-placeholder-wrapper')).toHaveAttribute('data-loaded', 'false');
    expect(await axe(container)).toHaveNoViolations();

    // Filter to AI & ML, then reset to All -> Undo toast appears and restores AI & ML
    const aiBtn = screen.getByRole('button', { name: 'AI & ML' });
    await user.click(aiBtn);
    expect(aiBtn).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'All' }));
    const undoBtn = await screen.findByTestId('undo-toast-action');
    await user.click(undoBtn);
    expect(screen.getByRole('button', { name: 'AI & ML' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('dismisses ProjectDetailModal via downward swipe gesture on mobile bottom-sheet header', () => {
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: 390,
    });
    const onClose = vi.fn();

    renderWithProviders(
      <ProjectDetailModal project={projectsData[0]} onClose={onClose} />,
    );

    const sheetHeader = screen.getByTestId('project-sheet-header');
    fireEvent.pointerDown(sheetHeader, { clientY: 120 });
    fireEvent.pointerMove(sheetHeader, { clientY: 230 });
    fireEvent.pointerUp(sheetHeader);

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
