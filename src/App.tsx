import { useState, useEffect, useCallback, Component, ErrorInfo, ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { ModernNavbar } from './components/layout/ModernNavbar';
import { ModernFooter } from './components/layout/ModernFooter';
import { ModernHero } from './sections/ModernHero';
import { ModernAbout } from './sections/ModernAbout';
import { ModernEducation } from './sections/ModernEducation';
import { ModernExperience } from './sections/ModernExperience';
import { ModernProjects } from './sections/ModernProjects';
import { ModernSkills } from './sections/ModernSkills';
import { ModernAchievements } from './sections/ModernAchievements';
import { ModernLanguages } from './sections/ModernLanguages';
import { ModernContact } from './sections/ModernContact';
import { ResumeViewerModal } from './components/resume/ResumeViewerModal';
import { AgentBuildProvider } from './contexts/AgentBuildContext';
import { AgentSwarmOverlay } from './components/agent/AgentSwarmOverlay';
import { DragonBackground } from './components/background/DragonBackground';
import { CommandPaletteModal } from './components/ui/CommandPaletteModal';
import { SectionRadarRail } from './components/layout/SectionRadarRail';
import { attachGlassSpotlightEffects } from './utils/glassSpotlight';
import {
  isSoundEnabled,
  subscribeSoundState,
  toggleSoundEnabled,
} from './utils/soundEngine';
import { AlertTriangle } from 'lucide-react';
import { PORTFOLIO_SECTIONS } from './utils/portfolioHelpers';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in Portfolio:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6 font-mono">
          <div className="max-w-md w-full bg-neutral-900 border border-neutral-700 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <AlertTriangle className="w-5 h-5 text-white" />
              <span>SYSTEM RECOVERY // EXCEPTION_CAUGHT</span>
            </div>
            <p className="text-xs text-neutral-300">
              {this.state.error?.message || 'An unexpected runtime anomaly occurred.'}
            </p>
            <button
              onClick={() => {
                sessionStorage.clear();
                window.location.reload();
              }}
              className="px-4 py-2 bg-white text-black font-bold text-xs rounded-xl transition-all hover:bg-neutral-200 cursor-pointer"
            >
              Reboot Command Center
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AppContent() {
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [isResumeViewerOpen, setIsResumeViewerOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const [dragonCalmMode, setDragonCalmMode] = useState(false);
  const [breathBurstSeq, setBreathBurstSeq] = useState(0);
  const [isRovSimOpen, setIsRovSimOpen] = useState(false);
  const [openReportSignal, setOpenReportSignal] = useState(0);

  // Wire glass border spotlight + subtle 3D card tilt and opt-in sound subscription
  useEffect(() => {
    const detachSpotlight = attachGlassSpotlightEffects();
    const unsubSound = subscribeSoundState(setSoundEnabledState);
    return () => {
      detachSpotlight();
      unsubSound();
    };
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for Engineer Command Palette
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Hash navigation on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.hash) return;
    const targetId = window.location.hash.replace('#', '');
    const el = document.getElementById(targetId);
    if (!el) return;

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => {
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      setActiveSection(targetId);
    }, 300);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const sectionIds = PORTFOLIO_SECTIONS.map((s) => s.id);

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 250;

      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (!el) continue;
        // Compute document-absolute top cleanly regardless of wrapper offsetParent
        const docTop = el.getBoundingClientRect().top + window.scrollY;
        if (docTop <= scrollPosition) {
          setActiveSection(sectionIds[i]);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
      setActiveSection(sectionId);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AgentBuildProvider>
        <div className="min-h-screen bg-black text-white selection:bg-red-600 selection:text-white relative font-sans">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:text-black focus:rounded-lg focus:font-mono focus:text-xs focus:font-bold"
          >
            Skip to content
          </a>

          {/* Interactive Feathered White Wyrm & Crimson Aura Dragon Background */}
          <DragonBackground calmMode={dragonCalmMode} breathBurstSeq={breathBurstSeq} />

          {/* 10-Pointer Autonomous Build Overlay (auto-triggers on page load or refresh) */}
          <AgentSwarmOverlay />

          {/* Right-Edge Section Radar Rail (Desktop xl+ & J/K shortcuts) */}
          <SectionRadarRail activeSection={activeSection} onNavigate={scrollToSection} />

          {/* 1. Futuristic Glassmorphic Navigation Header */}
          <ModernNavbar
            activeSection={activeSection}
            onNavigate={scrollToSection}
            onViewResume={() => setIsResumeViewerOpen(true)}
            onOpenPalette={() => setIsCommandPaletteOpen(true)}
            soundEnabled={soundEnabled}
            onToggleSound={() => toggleSoundEnabled()}
          />

          {/* 2. Main Single-Page Sections — each orchestrates its own precision agent assembly */}
          <main id="main-content" className="relative z-10">
            <ModernHero
              onExploreProjects={() => scrollToSection('projects')}
              onContactMe={() => scrollToSection('contact')}
              onViewResume={() => setIsResumeViewerOpen(true)}
            />
            <ModernAbout />
            <ModernEducation />
            <ModernExperience />
            <ModernProjects
              rovSimOpen={isRovSimOpen}
              onToggleRovSim={() => setIsRovSimOpen((open) => !open)}
              openFlagshipReportSignal={openReportSignal}
            />
            <ModernSkills onNavigate={scrollToSection} />
            <ModernAchievements />
            <ModernLanguages />
            <ModernContact />
            <ModernFooter onNavigate={scrollToSection} />
          </main>

          {/* 3. Engineer Command Palette (Ctrl+K / >_) */}
          <CommandPaletteModal
            isOpen={isCommandPaletteOpen}
            onClose={() => setIsCommandPaletteOpen(false)}
            onNavigate={scrollToSection}
            onViewResume={() => setIsResumeViewerOpen(true)}
            onOpenProjectReport={() => {
              scrollToSection('projects');
              setOpenReportSignal((n) => n + 1);
            }}
            onLaunchRovSim={() => {
              setIsRovSimOpen(true);
              scrollToSection('projects');
            }}
            soundEnabled={soundEnabled}
            onToggleSound={() => toggleSoundEnabled()}
            dragonCalmMode={dragonCalmMode}
            onToggleDragonCalm={() => setDragonCalmMode((c) => !c)}
            onTriggerDragonBreath={() => {
              setDragonCalmMode(false);
              setBreathBurstSeq((n) => n + 1);
            }}
          />

          {/* 4. Resume Viewer Modal with Download Button Inside */}
          <ResumeViewerModal
            isOpen={isResumeViewerOpen}
            onClose={() => setIsResumeViewerOpen(false)}
          />
        </div>
      </AgentBuildProvider>
    </MotionConfig>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

export default App;
