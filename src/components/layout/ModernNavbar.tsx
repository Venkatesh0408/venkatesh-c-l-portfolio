import React, { useState, useEffect } from 'react';
import { Menu, X, Eye, MousePointerClick } from 'lucide-react';
import { profileData } from '../../data/profile';
import { PORTFOLIO_SECTIONS } from '../../utils/portfolioHelpers';
import { AssemblySlot } from '../agent/AssemblySlot';
import { useAgentBuildActions } from '../../contexts/AgentBuildContext';

interface ModernNavbarProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
  onViewResume: () => void;
}

export const ModernNavbar: React.FC<ModernNavbarProps> = ({
  activeSection,
  onNavigate,
  onViewResume,
}) => {
  const { phase, startBuild } = useAgentBuildActions();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 20);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, Math.max(0, (y / docHeight) * 100)) : 0);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (id: string) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-black/95 backdrop-blur-md border-b border-neutral-800 shadow-[0_4px_30px_rgba(0,0,0,0.9)]'
          : 'bg-black/80 backdrop-blur-sm border-b border-neutral-900'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 lg:gap-3">
        {/* Brand identity */}
        <AssemblySlot slotId="nav-brand" label="BRAND" className="min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('hero')}
            className="flex items-center gap-2 text-left group transition-all min-w-0 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-white p-[1px] shrink-0">
              <div className="w-full h-full bg-black rounded-[7px] flex items-center justify-center">
                <span className="text-white font-black text-sm tracking-tighter">V</span>
                <span className="text-neutral-400 font-bold text-xs">C</span>
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-white font-extrabold text-xs sm:text-sm tracking-tight group-hover:text-neutral-300 transition-colors flex items-center gap-1.5 whitespace-nowrap">
                <span className="truncate">{profileData.name}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" />
              </div>
              <div className="hidden sm:block text-[10px] text-neutral-400 font-medium tracking-wide uppercase truncate max-w-[165px] xl:max-w-none font-mono">
                Robotics &amp; Automation
              </div>
            </div>
          </button>
        </AssemblySlot>

        {/* Center Desktop Navigation */}
        <AssemblySlot slotId="nav-links" label="NAV" className="hidden lg:flex flex-1 justify-center min-w-0">
          <nav aria-label="Primary sections" className="flex items-center justify-center gap-0.5 xl:gap-1 font-mono">
            {PORTFOLIO_SECTIONS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`px-2 xl:px-2.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-semibold tracking-wide transition-all relative whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-white bg-neutral-900 border border-neutral-700'
                      : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-white shadow-[0_0_6px_#ffffff]" />
                  )}
                </button>
              );
            })}
          </nav>
        </AssemblySlot>

        {/* Right Action Controls */}
        <AssemblySlot slotId="nav-cta" label="CONTROLS" className="shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 font-mono">
            {/* Interactive 10s AI Build Trigger */}
            <button
              type="button"
              onClick={startBuild}
              disabled={phase === 'assembling'}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-white disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="Trigger 10-second 10-agent live portfolio build"
            >
              <MousePointerClick className="w-3.5 h-3.5 shrink-0" />
              <span>
                <span className="hidden 2xl:inline">Watch </span>AI Build
              </span>
            </button>

            {/* View Resume CTA (Opens Viewer Modal with Download inside) */}
            <button
              type="button"
              onClick={onViewResume}
              className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold text-black bg-white hover:bg-neutral-200 transition-all shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              title="View Resume and Download"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>
                <span className="hidden sm:inline">View </span>Resume
              </span>
            </button>

            {/* Mobile Menu Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-1.5 sm:p-2 rounded-lg text-neutral-300 hover:text-white bg-neutral-900 border border-neutral-800 transition-colors shrink-0 cursor-pointer"
              aria-label="Toggle menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </AssemblySlot>
      </div>

      {/* Precision scroll progress hairline */}
      <div className="h-[1px] w-full bg-neutral-900 overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-white transition-[width] duration-75"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile sections"
          className="lg:hidden bg-black/95 backdrop-blur-2xl border-b border-neutral-800 px-4 py-4 space-y-1.5 shadow-2xl font-mono max-h-[calc(100vh-4rem)] overflow-y-auto"
        >
          {PORTFOLIO_SECTIONS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                  isActive
                    ? 'text-white bg-neutral-900 border border-neutral-700'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-900/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-neutral-400">{item.code}</span>
                  <span>{item.label}</span>
                </div>
                {isActive && <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#ffffff]" />}
              </button>
            );
          })}
          <div className="pt-3 border-t border-neutral-800 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                startBuild();
              }}
              disabled={phase === 'assembling'}
              className="flex-1 py-2.5 rounded-lg text-xs font-bold text-center text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 disabled:opacity-50 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              <span>Watch AI Build</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onViewResume();
              }}
              className="flex-1 py-2.5 rounded-lg text-xs font-bold text-center text-black bg-white hover:bg-neutral-200 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Resume</span>
            </button>
          </div>
        </nav>
      )}
    </header>
  );
};
