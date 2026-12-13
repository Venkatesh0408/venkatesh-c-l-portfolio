import React, { useEffect, useRef } from 'react';
import { FastForward, Terminal, Bot } from 'lucide-react';
import { useAgentBuildActions, useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import {
  AGENT_CURSORS,
  SECTION_LABELS,
  computeCursorPose,
  getActiveTickerLogs,
} from '../../utils/agentBuildTimeline';

/**
 * High-precision 60 FPS overlay rendering active cursor pointers locked directly
 * to live DOM coordinates inside whichever portfolio section is currently assembling.
 */
export const AgentSwarmOverlay: React.FC = () => {
  const { activeSectionId, reducedMotionApplied, skipBuild } = useAgentBuildActions();
  const {
    elapsedMs,
    activeDurationMs,
    progressPercent,
    getActiveElapsedMs,
    measureVisibleSlotRects,
  } = useAgentBuildTiming();

  const cursorNodesRef = useRef<Array<HTMLDivElement | null>>([]);
  const tagNodesRef = useRef<Array<HTMLSpanElement | null>>([]);
  const rippleNodesRef = useRef<Array<HTMLSpanElement | null>>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!activeSectionId) return;

    const tick = () => {
      const currentElapsed = getActiveElapsedMs();
      const viewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };
      const liveRects = measureVisibleSlotRects(activeSectionId);

      AGENT_CURSORS.forEach((cursor, index) => {
        const el = cursorNodesRef.current[index];
        const tag = tagNodesRef.current[index];
        const ripple = rippleNodesRef.current[index];
        if (!el) return;

        const pose = computeCursorPose(
          cursor.id,
          liveRects,
          currentElapsed,
          viewport,
          activeSectionId
        );

        if (pose.opacity <= 0.01) {
          el.style.opacity = '0';
          return;
        }

        el.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0)`;
        el.style.opacity = pose.opacity.toFixed(2);

        if (tag) {
          tag.style.transform =
            pose.x > viewport.width - 135
              ? 'translate3d(calc(-100% - 4px), 16px, 0)'
              : 'translate3d(14px, 16px, 0)';
        }

        if (ripple) {
          ripple.style.opacity = pose.isClicking ? '0.95' : '0';
          ripple.style.transform = pose.isClicking ? 'scale(1.5)' : 'scale(0.45)';
        }
      });

      if (currentElapsed < activeDurationMs) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeSectionId, activeDurationMs, getActiveElapsedMs, measureVisibleSlotRects]);

  const isHeroBuild = activeSectionId === 'hero';
  const sectionTitle = activeSectionId ? SECTION_LABELS[activeSectionId] : 'COMPLETE';

  return (
    <>
      <div role="status" aria-live="polite" className="sr-only">
        {activeSectionId
          ? `10 AI cursor agents assembling ${sectionTitle}. Press Escape or click Skip to show full content.`
          : reducedMotionApplied
          ? 'Reduced motion preference detected; full portfolio displayed immediately.'
          : 'Portfolio section assembly complete.'}
      </div>

      {activeSectionId && (
        <div
          aria-label={`AI agents assembling ${sectionTitle}`}
          className="fixed inset-0 z-50 pointer-events-none select-none overflow-hidden"
        >
          {/* Show full top progress bar during initial Hero build; keep section scroll builds unobstructed */}
          {isHeroBuild && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-auto w-[calc(100vw-1.5rem)] max-w-md">
              <div className="rounded-2xl bg-neutral-950/95 backdrop-blur-md border border-neutral-700 shadow-[0_20px_50px_rgba(0,0,0,0.95)] px-3.5 py-2.5 font-mono space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse shrink-0" />
                    <Bot className="w-3.5 h-3.5 text-white shrink-0" />
                    <span className="text-white font-bold tracking-wider truncate">
                      10 AGENTS BUILDING
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-neutral-300 tabular-nums font-bold">
                      {(elapsedMs / 1000).toFixed(1)}s / {(activeDurationMs / 1000).toFixed(1)}s
                    </span>
                    <button
                      type="button"
                      onClick={skipBuild}
                      className="px-2.5 py-1 rounded-lg bg-white text-black hover:bg-neutral-200 font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-white"
                      title="Skip animation and show full portfolio (ESC)"
                    >
                      <span>Skip</span>
                      <FastForward className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="h-1 w-full bg-neutral-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-white transition-[width] duration-75"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Unified Compact Bottom-Left Activity Console (includes Skip during below-fold section builds) */}
          <div className="fixed bottom-3 left-3 right-3 sm:left-5 sm:right-auto sm:w-[400px] z-50 pointer-events-auto">
            <div className="rounded-xl bg-neutral-950/95 backdrop-blur-md border border-neutral-800 shadow-2xl p-3 font-mono space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-400 border-b border-neutral-800 pb-1.5">
                <span className="flex items-center gap-1.5 text-white font-bold truncate">
                  <Terminal className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    SWARM_LOG // {sectionTitle}
                  </span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums">{progressPercent}%</span>
                  {!isHeroBuild && (
                    <button
                      type="button"
                      onClick={skipBuild}
                      className="px-2 py-0.5 rounded bg-white text-black hover:bg-neutral-200 font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                      title="Skip animation (ESC)"
                    >
                      <span>Skip</span>
                      <FastForward className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1 max-h-20 overflow-hidden pointer-events-none">
                {getActiveTickerLogs(elapsedMs, 3, activeSectionId).map((log, i) => (
                  <div
                    key={log.slotId}
                    className={`text-[10px] truncate transition-opacity ${
                      i === 0 ? 'text-white font-semibold' : 'text-neutral-400'
                    }`}
                  >
                    &gt; {log.actionLog}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 10 Monochrome Cursors — Hotspot Aligned Exactly to (0, 0) Needle Tip */}
          {AGENT_CURSORS.map((cursor, index) => (
            <div
              key={cursor.id}
              ref={(node) => {
                cursorNodesRef.current[index] = node;
              }}
              data-agent-cursor={cursor.id}
              className="fixed top-0 left-0 will-change-transform pointer-events-none"
              style={{
                opacity: 0,
                transform: 'translate3d(0px, 0px, 0)',
              }}
            >
              <div className="relative">
                {/* Click ripple centered mathematically at (0, 0) pointer needle tip */}
                <span
                  ref={(node) => {
                    rippleNodesRef.current[index] = node;
                  }}
                  aria-hidden="true"
                  className="absolute -top-3 -left-3 w-6 h-6 rounded-full border border-white transition-[transform,opacity] duration-150 pointer-events-none"
                  style={{ opacity: 0, transform: 'scale(0.45)' }}
                />

                {/* Needle tip vertex M1 1 shifted (-1px, -1px) so tip sits at exact (0, 0) */}
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="block -ml-[1px] -mt-[1px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                >
                  <path
                    d="M1 1L16 9L9.8 11.2L7.2 17.5L1 1Z"
                    fill="#FFFFFF"
                    stroke="#000000"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* Auto-flipping badge so cursors on right edge stay flush against exact target */}
                <span
                  ref={(node) => {
                    tagNodesRef.current[index] = node;
                  }}
                  className="absolute top-0 left-0 px-1.5 py-0.5 rounded bg-black/95 border border-white/80 text-[9px] font-mono font-bold text-white whitespace-nowrap shadow-md"
                  style={{ transform: 'translate3d(14px, 16px, 0)' }}
                >
                  <span className="sm:hidden">{cursor.code}</span>
                  <span className="hidden sm:inline">
                    {cursor.code} // {cursor.label}
                  </span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
};
