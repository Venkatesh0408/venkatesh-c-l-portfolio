import React, { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Maximize2, X, ExternalLink } from 'lucide-react';
import { useModalAccessibility } from '../hooks/useModalAccessibility';

const CANVA_BANNER_URL = '/assets/canva-engineering-blueprint.png';
const CANVA_DESIGN_LINK = 'https://canva.link/f2oriu58lnagtox';

/**
 * Showcase card presenting the Canva-crafted monochrome robotics CAD & embedded schematic
 * positioned by AGENT-08 during the 10-second live build.
 */
export const EngineeringBlueprintBanner: React.FC = () => {
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeLightbox = useCallback(() => setIsLightboxOpen(false), []);

  useModalAccessibility(isLightboxOpen, closeLightbox, dialogRef);

  return (
    <section
      id="blueprint"
      aria-label="System Architecture Blueprint"
      className="py-10 sm:py-14 relative bg-black border-t border-neutral-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        <div className="hud-panel hud-corner rounded-3xl p-4 sm:p-6 bg-neutral-950 border border-neutral-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-neutral-800 font-mono">
            <div className="flex items-center gap-2.5">
              <Cpu className="w-4 h-4 text-white shrink-0" />
              <div>
                <span className="text-xs font-bold text-white uppercase tracking-wider block">
                  SYSTEM ARCHITECTURE BLUEPRINT // SUBMERSIBLE &amp; PLC + ESP32
                </span>
                <span className="text-[10px] text-neutral-400">
                  Visual schematic designed in Canva • Monochrome HUD edition
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-xs">
              <a
                href={CANVA_DESIGN_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-800 flex items-center gap-1.5 transition-colors"
                title="Open Canva blueprint source"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Canva</span>
              </a>
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-white text-black hover:bg-neutral-200 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Expand</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLightboxOpen(true)}
            className="block w-full rounded-2xl overflow-hidden border border-neutral-800 hover:border-white/60 transition-colors bg-black cursor-pointer group"
            title="Click to inspect full engineering schematic"
          >
            <img
              src={CANVA_BANNER_URL}
              width={1400}
              height={788}
              alt="Venkatesh C L Robotics & Automation Engineering Blueprint: Submersible Micro Robot, PLC Ladder Logic, and ESP32 Sensor Architecture"
              className="w-full max-w-[604px] aspect-video object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.01]"
              loading="lazy"
            />
          </button>
        </div>
      </div>

      {/* Accessible Fullscreen Schematic Lightbox */}
      <AnimatePresence>
        {isLightboxOpen && (
          <motion.div
            key="blueprint-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="blueprint-modal-title"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeLightbox}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          >
            <motion.div
              ref={dialogRef}
              tabIndex={-1}
              key="blueprint-modal"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full max-h-[92vh] bg-neutral-950 border border-neutral-700 rounded-2xl overflow-hidden shadow-2xl flex flex-col outline-none"
            >
              <div className="px-4 sm:px-5 py-3 bg-neutral-900 border-b border-neutral-800 flex items-center justify-between gap-3 font-mono shrink-0">
                <span id="blueprint-modal-title" className="text-xs sm:text-sm font-bold text-white truncate">
                  VENKATESH C L — ENGINEERING SCHEMATIC BLUEPRINT
                </span>
                <button
                  type="button"
                  onClick={closeLightbox}
                  aria-label="Close schematic view"
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-3 sm:p-5 bg-black flex items-center justify-center overflow-y-auto flex-1">
                <img
                  src={CANVA_BANNER_URL}
                  width={1400}
                  height={788}
                  alt="Full scale monochrome CAD schematic for Submersible Micro Robot, PLC ladder logic, and ESP32 architecture"
                  className="max-h-[78vh] w-auto object-contain rounded-lg border border-neutral-800"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};
