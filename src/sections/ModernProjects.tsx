import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ExternalLink, Award, AlertTriangle, ArrowUpRight, FileText, Radio } from 'lucide-react';
import { projectsData, ProjectItem, ProjectTrack } from '../data/projects';
import { GithubIcon } from '../components/ui/Icons';
import { DemoHoverMenu } from '../components/project/DemoHoverMenu';
import { RovTelemetrySim } from '../components/project/RovTelemetrySim';
import { PdfViewerModal } from '../components/ui/PdfViewerModal';
import { filterProjectsByTrack } from '../utils/portfolioHelpers';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { TypedText } from '../components/agent/TypedText';
import { playUiTick } from '../utils/soundEngine';

const TRACK_OPTIONS: readonly ProjectTrack[] = ['All', 'Robotics & Automation', 'Software & AI'];

interface ModernProjectsProps {
  rovSimOpen?: boolean;
  onToggleRovSim?: () => void;
  openFlagshipReportSignal?: number;
}

export const ModernProjects: React.FC<ModernProjectsProps> = ({
  rovSimOpen,
  onToggleRovSim,
  openFlagshipReportSignal = 0,
}) => {
  const [activeTrack, setActiveTrack] = useState<ProjectTrack>('All');
  const [selectedReportProject, setSelectedReportProject] = useState<ProjectItem | null>(null);
  const [localSimOpen, setLocalSimOpen] = useState(false);
  const closeReportModal = useCallback(() => setSelectedReportProject(null), []);

  const simExpanded = rovSimOpen ?? localSimOpen;
  const handleToggleSim = useCallback(() => {
    playUiTick();
    if (onToggleRovSim) {
      onToggleRovSim();
    } else {
      setLocalSimOpen((s) => !s);
    }
  }, [onToggleRovSim]);

  useEffect(() => {
    if (rovSimOpen) {
      setActiveTrack('All');
    }
  }, [rovSimOpen]);

  useEffect(() => {
    if (openFlagshipReportSignal > 0) {
      const flagship = projectsData.find((p) => p.id === 'submersible-micro-robot');
      if (flagship) setSelectedReportProject(flagship);
    }
  }, [openFlagshipReportSignal]);

  const visibleProjects = useMemo(
    () => filterProjectsByTrack(projectsData, activeTrack),
    [activeTrack]
  );

  return (
    <section id="projects" className="py-20 relative bg-transparent border-t border-neutral-800">
      <div className="absolute inset-0 tech-grid opacity-10 pointer-events-none" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative">

        {/* Section Heading & Filter Tabs */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <AssemblySlot slotId="proj-heading" className="max-w-2xl">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-neutral-900/40 backdrop-blur-sm border border-neutral-700 text-white text-xs font-mono font-bold uppercase tracking-wider mb-3">
                <span>04 // Projects</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                <TypedText slotId="proj-heading" text="Projects" startMs={320} endMs={740} asBlock />
              </h2>
              <p className="mt-2 text-neutral-400 text-sm sm:text-base leading-relaxed">
                Engineering projects developed across robotics, embedded systems, industrial automation, and software.
              </p>
            </div>
          </AssemblySlot>

          <AssemblySlot slotId="proj-tabs" className="self-start inline-flex">
            <div
              role="tablist"
              aria-label="Filter projects by discipline"
              className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-neutral-950/32 backdrop-blur-sm border border-neutral-800 font-mono text-xs"
            >
              {TRACK_OPTIONS.map((track) => {
                const isSelected = activeTrack === track;
                const count = filterProjectsByTrack(projectsData, track).length;
                return (
                  <button
                    key={track}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveTrack(track)}
                    className={`relative px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isSelected ? 'text-black' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="projects-track-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-white"
                      />
                    )}
                    <span className="relative z-10">
                      {track} ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </AssemblySlot>
        </div>

        {/* Projects List */}
        <div className="space-y-8">
          {visibleProjects.map((project) => {
            const isFlagship = project.id === 'submersible-micro-robot';

            return (
              <AssemblySlot key={project.id} slotId={`proj-${project.id}`} label={project.category}>
                <div
                  data-glass-card
                  className={`rounded-2xl bg-neutral-950/24 backdrop-blur-[5px] border p-6 sm:p-8 transition-all duration-200 relative ${
                    isFlagship
                      ? 'border-neutral-700 hover:border-red-500/55 shadow-[0_4px_30px_rgba(239,35,68,0.08)]'
                      : 'border-neutral-800 hover:border-red-500/45'
                  }`}
                >
                {/* Header: Title, Category, and Action URLs */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-neutral-800">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="px-2.5 py-0.5 rounded bg-neutral-900/35 text-neutral-300 border border-neutral-700 font-medium">
                        {project.category}
                      </span>
                      {isFlagship && (
                        <>
                          <span className="px-2.5 py-0.5 rounded bg-white text-black font-bold flex items-center gap-1">
                            <Award className="w-3.5 h-3.5" />
                            <span>1st Prize Winner • Innovex 2026</span>
                          </span>
                          <span className="px-2.5 py-0.5 rounded bg-neutral-900/35 text-neutral-200 border border-neutral-700 font-semibold">
                            Team Leader • ICRRCE-2026
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                      <TypedText slotId={`proj-${project.id}`} text={project.title} asBlock />
                    </h3>
                  </div>

                  {/* Project URLs */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0 font-mono text-xs">
                    {project.demoLinks ? (
                      <DemoHoverMenu
                        demoLinks={project.demoLinks}
                        label="Live Demo"
                        variant="primary"
                        align="right"
                        direction="down"
                      />
                    ) : (
                      project.demoUrl && (
                        <a
                          href={project.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-black font-bold hover:bg-neutral-200 transition-colors shadow-sm"
                          title="Open live project deployment"
                        >
                          <span>Live Demo</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )
                    )}
                    {isFlagship && (
                      <button
                        type="button"
                        onClick={handleToggleSim}
                        aria-expanded={simExpanded}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-bold transition-colors cursor-pointer ${
                          simExpanded
                            ? 'bg-red-600 text-white border-red-500 shadow-[0_0_14px_rgba(239,68,68,0.45)]'
                            : 'bg-neutral-900/40 border-red-900/60 text-neutral-100 hover:text-white hover:border-red-500'
                        }`}
                        title="Open Interactive ROV Telemetry Simulator"
                      >
                        <Radio className="w-3.5 h-3.5" />
                        <span>{simExpanded ? 'Close Sim' : 'Interactive Sim'}</span>
                      </button>
                    )}
                    {project.reportUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          playUiTick();
                          setSelectedReportProject(project);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-900/35 border border-neutral-700 text-neutral-100 hover:text-white hover:border-white transition-colors cursor-pointer"
                        title="View and download official B.E. project report PDF"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Project Report</span>
                      </button>
                    )}
                    {project.githubUrl && (
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-neutral-900/35 border border-neutral-700 text-neutral-200 hover:text-white hover:border-white transition-colors"
                        title="View GitHub repository"
                      >
                        <GithubIcon className="w-3.5 h-3.5" />
                        <span>GitHub</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400" />
                      </a>
                    )}
                  </div>
                </div>

                {/* Tech Stack Chips */}
                {project.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5 font-mono">
                    {project.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-md bg-neutral-900/30 border border-neutral-800 text-[11px] text-neutral-300"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Brief Explanation in Points */}
                <div className="mt-5 space-y-3">
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-400 block">
                    Technical Overview &amp; Implementation:
                  </span>
                  <ul className="space-y-2 text-sm text-neutral-300">
                    {project.points.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="text-white font-bold font-mono mt-0.5 shrink-0">•</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Interactive ROV Simulator Drawer on Flagship Project */}
                <AnimatePresence>
                  {isFlagship && simExpanded && <RovTelemetrySim />}
                </AnimatePresence>

                {/* Verified Technical Boundary Note */}
                {project.verifiedNote && (
                  <div className="mt-5 p-3.5 rounded-xl bg-neutral-900/28 border border-neutral-700/80 text-xs font-mono text-neutral-300 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-white shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="font-bold text-white uppercase tracking-wider">Technical Note:</span>
                      <p className="text-neutral-300 leading-relaxed">{project.verifiedNote}</p>
                    </div>
                  </div>
                )}
                </div>
              </AssemblySlot>
            );
          })}
        </div>

      </div>

      <PdfViewerModal
        isOpen={Boolean(selectedReportProject?.reportUrl)}
        onClose={closeReportModal}
        pdfUrl={selectedReportProject?.reportUrl ?? ''}
        downloadFilename={selectedReportProject?.reportFilename ?? 'Project_Report.pdf'}
        title={selectedReportProject?.reportTitle ?? selectedReportProject?.title ?? 'Project Report'}
        subtitle={selectedReportProject?.reportSubtitle ?? 'Official Engineering Project Report • PDF'}
        footerLabel="VTU / Rajarajeswari College of Engineering • Robotics & Automation"
        downloadLabel="Download Report PDF"
      />
    </section>
  );
};
