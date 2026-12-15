import React, { useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Wrench, CheckCircle2, X, Eye, Download, ExternalLink } from 'lucide-react';
import { awardsList, AwardItem } from '../data/achievements';
import { useModalAccessibility } from '../hooks/useModalAccessibility';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { TypedText } from '../components/agent/TypedText';

export const ModernAchievements: React.FC = () => {
  const [selectedAward, setSelectedAward] = useState<AwardItem | null>(null);
  const closeAwardModal = useCallback(() => setSelectedAward(null), []);

  useModalAccessibility(Boolean(selectedAward), closeAwardModal);

  const awards = awardsList.filter(a => a.category === "Award");
  const workshops = awardsList.filter(a => a.category === "Workshop");

  return (
    <section id="achievements" className="py-20 relative bg-transparent border-t border-neutral-800">
      <div className="absolute inset-0 tech-grid opacity-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">

        {/* Section Heading */}
        <AssemblySlot slotId="ach-heading" className="max-w-3xl mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-neutral-900/40 backdrop-blur-sm border border-neutral-700 text-white text-xs font-mono font-bold uppercase tracking-wider mb-3">
              <span>06 // Achievements &amp; Workshops</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              <TypedText slotId="ach-heading" text="Achievements & Workshops" startMs={320} endMs={740} asBlock />
            </h2>
            <p className="mt-2 text-neutral-400 text-sm sm:text-base leading-relaxed">
              Collegiate awards, hackathons, and certified engineering workshops.
            </p>
          </div>
        </AssemblySlot>

        {/* Two Columns: Awards & Workshops (Equal height stretched on desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">

          {/* Awards & Achievements Column */}
          <AssemblySlot slotId="ach-awards-shell" className="lg:col-span-7 h-full" fullHeight>
            <div className="hud-panel hud-corner rounded-3xl p-7 flex flex-col justify-between h-full border border-neutral-800">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono text-white font-bold uppercase tracking-wider pb-3 border-b border-neutral-800">
                  <Trophy className="w-4 h-4 text-white" />
                  <span>AWARDS &amp; RECOGNITIONS</span>
                </div>

                <ul className="space-y-3.5 pt-1">
                  {awards.map((award) => {
                    const rowSlot = `ach-award-${award.id}`;
                    return (
                      <li key={award.id}>
                        <AssemblySlot slotId={rowSlot}>
                          <div className="p-3.5 rounded-2xl bg-neutral-900/28 border border-neutral-800/80 flex items-start justify-between gap-3 text-xs sm:text-sm text-neutral-200">
                            <div className="flex items-start gap-2.5 flex-1 min-w-0">
                              <span className="text-white font-bold font-mono mt-0.5">•</span>
                              <span className="leading-relaxed flex-1">
                                <TypedText slotId={rowSlot} text={award.title} asBlock />
                              </span>
                            </div>

                            {award.scanUrl && (
                              <button
                                type="button"
                                onClick={() => setSelectedAward(award)}
                                className="shrink-0 px-2.5 py-1 rounded-lg bg-neutral-800 text-white hover:bg-white hover:text-black font-mono text-xs font-bold transition-all flex items-center gap-1 cursor-pointer border border-neutral-700"
                                title={award.id === "sports" ? "View Award Trophies" : "View Certificate"}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                            )}
                          </div>
                        </AssemblySlot>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="pt-4 mt-4 border-t border-neutral-800 flex items-center gap-1.5 text-neutral-400 text-xs font-mono">
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Verified Certificates &amp; Trophy Records</span>
              </div>
            </div>
          </AssemblySlot>

          {/* Workshops & Activities Column */}
          <AssemblySlot slotId="ach-workshops-shell" className="lg:col-span-5 h-full" fullHeight>
            <div className="hud-panel hud-corner rounded-3xl p-7 flex flex-col justify-between h-full border border-neutral-800">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-mono text-white font-bold uppercase tracking-wider pb-3 border-b border-neutral-800">
                  <Wrench className="w-4 h-4 text-white" />
                  <span>WORKSHOPS &amp; ACTIVITIES</span>
                </div>

                <ul className="space-y-3.5 pt-1">
                  {workshops.map((workshop) => {
                    const rowSlot = `ach-workshop-${workshop.id}`;
                    return (
                      <li key={workshop.id}>
                        <AssemblySlot slotId={rowSlot}>
                          <div className="p-3.5 rounded-2xl bg-neutral-900/28 border border-neutral-800/80 flex items-start gap-2.5 text-xs sm:text-sm text-neutral-200">
                            <span className="text-white font-bold font-mono mt-0.5">•</span>
                            <span className="leading-relaxed flex-1">
                              <TypedText slotId={rowSlot} text={workshop.title} asBlock />
                            </span>
                          </div>
                        </AssemblySlot>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="pt-4 mt-4 border-t border-neutral-800 flex items-center gap-1.5 text-neutral-400 text-xs font-mono">
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Certified Technical Participation</span>
              </div>
            </div>
          </AssemblySlot>

        </div>

        {/* Animated Certificate Viewer Modal (portaled above navbar stacking context) */}
        {typeof document !== 'undefined' &&
          createPortal(
            <AnimatePresence>
              {selectedAward && selectedAward.scanUrl && (
                <motion.div
                  key="cert-backdrop"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="cert-modal-title"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={closeAwardModal}
                  className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
                >
                  <motion.div
                    key="cert-modal"
                    initial={{ opacity: 0, scale: 0.94, y: 14 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative max-w-3xl w-full bg-neutral-950 border border-neutral-700 rounded-2xl overflow-hidden shadow-2xl"
                  >
                    <div className="px-4 sm:px-5 py-3.5 bg-neutral-900 border-b border-neutral-800 flex items-start sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span id="cert-modal-title" className="text-xs sm:text-sm font-bold text-white font-mono block leading-snug">
                          {selectedAward.title}
                        </span>
                        <span className="text-[10px] text-neutral-400 font-mono uppercase tracking-wider mt-0.5 block">
                          {selectedAward.id === "sports" ? "Verified Award & Trophies" : "Verified Certificate"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 font-mono">
                        {selectedAward.pdfUrl && (
                          <>
                            <a
                              href={selectedAward.pdfUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white border border-neutral-700 text-xs flex items-center gap-1.5 transition-colors"
                              title="Open PDF in new tab"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">PDF</span>
                            </a>
                            <a
                              href={selectedAward.pdfUrl}
                              download
                              className="px-3 py-1.5 rounded-lg bg-white hover:bg-neutral-200 text-black font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                              title={selectedAward.id === "sports" ? "Download Award PDF" : "Download Certificate PDF"}
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Download</span>
                            </a>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={closeAwardModal}
                          aria-label="Close certificate preview"
                          className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                          title="Close (ESC)"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3 sm:p-5 bg-black flex items-center justify-center">
                      <img
                        src={selectedAward.scanUrl}
                        alt={selectedAward.title}
                        className="max-h-[75vh] w-auto object-contain rounded-lg border border-neutral-800 shadow-lg"
                      />
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )}

      </div>
    </section>
  );
};
