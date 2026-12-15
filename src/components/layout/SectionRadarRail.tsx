import React, { useEffect } from 'react';
import { PORTFOLIO_SECTIONS } from '../../utils/portfolioHelpers';
import { playUiTick } from '../../utils/soundEngine';

interface SectionRadarRailProps {
  activeSection: string;
  onNavigate: (sectionId: string) => void;
}

/**
 * Right-edge desktop section radar rail (xl+) with keyboard J / K section stepping.
 */
export const SectionRadarRail: React.FC<SectionRadarRailProps> = ({
  activeSection,
  onNavigate,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;

      const key = e.key.toLowerCase();
      if (key !== 'j' && key !== 'k') return;

      const currentIndex = PORTFOLIO_SECTIONS.findIndex((s) => s.id === activeSection);
      if (currentIndex === -1) return;

      const nextIndex =
        key === 'j'
          ? Math.min(PORTFOLIO_SECTIONS.length - 1, currentIndex + 1)
          : Math.max(0, currentIndex - 1);

      if (nextIndex !== currentIndex) {
        e.preventDefault();
        playUiTick();
        onNavigate(PORTFOLIO_SECTIONS[nextIndex].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection, onNavigate]);

  return (
    <aside
      aria-label="Section quick radar navigation"
      data-testid="section-radar-rail"
      className="hidden xl:flex fixed right-3.5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2 font-mono select-none"
    >
      {PORTFOLIO_SECTIONS.map((sec) => {
        const isActive = activeSection === sec.id;
        return (
          <button
            key={sec.id}
            type="button"
            onClick={() => {
              playUiTick();
              onNavigate(sec.id);
            }}
            aria-label={`Jump to ${sec.label} (${sec.code})`}
            aria-current={isActive ? 'location' : undefined}
            className="group flex items-center gap-2 py-0.5 cursor-pointer focus:outline-none"
          >
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] border transition-all duration-150 ${
                isActive
                  ? 'opacity-100 translate-x-0 bg-neutral-950/75 text-white border-neutral-600'
                  : 'opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 bg-neutral-950/75 text-neutral-300 border-neutral-800'
              }`}
            >
              {sec.code} · {sec.label}
            </span>
            <span
              className={`block h-[2px] rounded-full transition-all duration-200 ${
                isActive
                  ? 'w-5 bg-gradient-to-r from-red-500 to-white shadow-[0_0_9px_rgba(239,68,68,0.85)]'
                  : 'w-2.5 bg-neutral-700 group-hover:w-4 group-hover:bg-red-400'
              }`}
            />
          </button>
        );
      })}
    </aside>
  );
};
