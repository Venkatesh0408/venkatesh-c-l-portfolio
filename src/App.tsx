import { useState, useEffect, useCallback, Component, ErrorInfo, ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { ModernNavbar } from './components/layout/ModernNavbar';
import { ModernFooter } from './components/layout/ModernFooter';
import { ModernHero } from './sections/ModernHero';
import { EngineeringBlueprintBanner } from './sections/EngineeringBlueprintBanner';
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
import { AssemblySlot } from './components/agent/AssemblySlot';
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
        <div className="min-h-screen bg-black text-white selection:bg-white selection:text-black relative font-sans">
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-white focus:text-black focus:rounded-lg focus:font-mono focus:text-xs focus:font-bold"
          >
            Skip to content
          </a>

          {/* 10-Pointer Autonomous Build Overlay (active only on Watch AI Build trigger) */}
          <AgentSwarmOverlay />

          {/* 1. Futuristic Glassmorphic Navigation Header */}
          <ModernNavbar
            activeSection={activeSection}
            onNavigate={scrollToSection}
            onViewResume={() => setIsResumeViewerOpen(true)}
          />

          {/* 2. Main Single-Page Sections */}
          <main id="main-content" className="relative">
            <ModernHero
              onExploreProjects={() => scrollToSection('projects')}
              onContactMe={() => scrollToSection('contact')}
              onViewResume={() => setIsResumeViewerOpen(true)}
            />

            <AssemblySlot slotId="blueprint-banner" label="BLUEPRINT">
              <EngineeringBlueprintBanner />
            </AssemblySlot>

            <AssemblySlot slotId="below-about-edu" label="SECTIONS 01-03">
              <ModernAbout />
              <ModernEducation />
              <ModernExperience />
            </AssemblySlot>

            <AssemblySlot slotId="below-projects-final" label="SECTIONS 04-08">
              <ModernProjects />
              <ModernSkills />
              <ModernAchievements />
              <ModernLanguages />
              <ModernContact />
              <ModernFooter onNavigate={scrollToSection} />
            </AssemblySlot>
          </main>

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
