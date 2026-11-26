import React, { useState, useEffect, useCallback, Component, ErrorInfo, ReactNode } from 'react';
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
import { ProjectModal } from './components/project/ProjectModal';
import { ResumeViewerModal } from './components/resume/ResumeViewerModal';
import { projectsData } from './data/projects';
import { AlertTriangle } from 'lucide-react';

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
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // Hash navigation on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const targetId = window.location.hash.replace('#', '');
      const el = document.getElementById(targetId);
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: 'smooth' });
          setActiveSection(targetId);
        }, 300);
      }
    }
  }, []);

  useEffect(() => {
    const sectionIds = ['hero', 'about', 'education', 'experience', 'projects', 'skills', 'achievements', 'languages', 'contact'];

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 250;

      for (let i = sectionIds.length - 1; i >= 0; i--) {
        const el = document.getElementById(sectionIds[i]);
        if (el && el.offsetTop <= scrollPosition) {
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
      el.scrollIntoView({ behavior: 'smooth' });
      setActiveSection(sectionId);
    }
  }, []);

  const activeProject = projectsData.find(p => p.id === selectedProjectId) || null;

  return (
    <div className="min-h-screen bg-black text-white selection:bg-white selection:text-black relative font-sans">
      {/* 1. Futuristic Glassmorphic Navigation Header */}
      <ModernNavbar
        activeSection={activeSection}
        onNavigate={scrollToSection}
        onViewResume={() => setIsResumeViewerOpen(true)}
      />

      {/* 2. Main Single-Page Sections */}
      <main className="relative">
        <ModernHero
          onExploreProjects={() => scrollToSection('projects')}
          onContactMe={() => scrollToSection('contact')}
          onViewResume={() => setIsResumeViewerOpen(true)}
        />

        <ModernAbout />

        <ModernEducation />

        <ModernExperience />

        <ModernProjects
          onOpenProjectModal={(id) => setSelectedProjectId(id)}
        />

        <ModernSkills />

        <ModernAchievements />

        {/* Languages section placed in last after workshops and activities */}
        <ModernLanguages />

        <ModernContact />
      </main>

      {/* 3. Futuristic Engineering Footer */}
      <ModernFooter onNavigate={scrollToSection} />

      {/* 4. Technical Dossier Project Modal */}
      <ProjectModal
        project={activeProject}
        onClose={() => setSelectedProjectId(null)}
      />

      {/* 5. Resume Viewer Modal with Download Button Inside */}
      <ResumeViewerModal
        isOpen={isResumeViewerOpen}
        onClose={() => setIsResumeViewerOpen(false)}
      />
    </div>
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
