import React, { useEffect, useRef } from 'react';
import { FastForward, Terminal } from 'lucide-react';
import { useAgentBuildActions, useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import {
  AGENT_CURSORS,
  SECTION_LABELS,
  computeCursorPose,
  getActiveTickerLogs,
} from '../../utils/agentBuildTimeline';

/**
 * Sleek multiplayer collaborator cursor overlay running at 60 FPS against live DOM targets
 * with needle click-press compression and a subtle bottom-left HUD console.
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
  const pointerNodesRef = useRef<Array<SVGSVGElement | null>>([]);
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
        const pointer = pointerNodesRef.current[index];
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

        if (pointer) {
          pointer.style.transform = pose.isClicking ? 'scale(0.84)' : 'scale(1)';
        }

        if (tag) {
          tag.style.transform =
            pose.x > viewport.width - 110
              ? 'translate3d(calc(-100% - 4px), 16px, 0)'
              : 'translate3d(13px, 16px, 0)';
        }

        if (ripple) {
          ripple.style.opacity = pose.isClicking ? '0.65' : '0';
          ripple.style.transform = pose.isClicking ? 'scale(1.45)' : 'scale(0.45)';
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

  const sectionTitle = activeSectionId ? SECTION_LABELS[activeSectionId] : 'COMPLETE';
  const latestLog = activeSectionId
    ? getActiveTickerLogs(elapsedMs, 1, activeSectionId)[0]
    : undefined;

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
          {/* Sleek Minimal Bottom-Left Live Activity Console */}
          <div className="fixed bottom-3 left-3 right-3 sm:left-5 sm:right-auto sm:w-[350px] z-50 pointer-events-auto">
            <div className="rounded-xl bg-neutral-950/90 backdrop-blur-md border border-neutral-800/90 shadow-2xl px-3 py-2 font-mono space-y-1">
              <div className="flex items-center justify-between gap-2 text-[10px] text-neutral-400">
                <span className="flex items-center gap-1.5 text-white font-semibold truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse shrink-0" />
                  <Terminal className="w-3 h-3 shrink-0 text-neutral-300" />
                  <span className="truncate">
                    SWARM_LOG // {sectionTitle}
                  </span>
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums text-neutral-400">{progressPercent}%</span>
                  <button
                    type="button"
                    onClick={skipBuild}
                    className="px-2 py-0.5 rounded bg-white text-black hover:bg-neutral-200 font-bold text-[10px] flex items-center gap-1 transition-colors cursor-pointer"
                    title="Skip animation (ESC)"
                  >
                    <span>Skip</span>
                    <FastForward className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>

              {latestLog && (
                <div className="text-[10px] text-neutral-300 truncate pointer-events-none">
                  {latestLog.actionLog}
                </div>
              )}
            </div>
          </div>

          {/* 10 Sleek Multiplayer Cursors */}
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
                {/* Click ripple centered around needle tip (0, 0) */}
                <span
                  ref={(node) => {
                    rippleNodesRef.current[index] = node;
                  }}
                  aria-hidden="true"
                  className="absolute -top-2.5 -left-2.5 w-5 h-5 rounded-full border border-white/80 transition-[transform,opacity] duration-150 pointer-events-none"
                  style={{ opacity: 0, transform: 'scale(0.45)' }}
                />

                {/* Pointer tip at exact (0, 0) with tactile click squeeze */}
                <svg
                  ref={(node) => {
                    pointerNodesRef.current[index] = node;
                  }}
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  aria-hidden="true"
                  className="block -ml-[1px] -mt-[1px] origin-top-left transition-transform duration-75 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]"
                >
                  <path
                    d="M1 1L16 9L9.8 11.2L7.2 17.5L1 1Z"
                    fill="#FFFFFF"
                    stroke="#0A0A0A"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>

                {/* Minimal Figma-style Pill Nametag */}
                <span
                  ref={(node) => {
                    tagNodesRef.current[index] = node;
                  }}
                  className="absolute top-0 left-0 px-1.5 py-[1px] rounded-full bg-neutral-900/95 border border-white/30 text-[9px] font-mono font-medium text-neutral-100 whitespace-nowrap shadow-lg backdrop-blur-sm"
                  style={{ transform: 'translate3d(13px, 16px, 0)' }}
                >
                  <span className="sm:hidden">{cursor.code}</span>
                  <span className="hidden sm:inline">
                    {cursor.code} · {cursor.label}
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
