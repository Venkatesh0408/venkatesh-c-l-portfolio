import React, { useEffect, useRef } from 'react';
import { FastForward, Terminal, Bot } from 'lucide-react';
import { useAgentBuildActions, useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import {
  AGENT_CURSORS,
  TOTAL_BUILD_DURATION_MS,
  computeCursorPose,
  getActiveTickerLogs,
} from '../../utils/agentBuildTimeline';

/**
 * Full-screen fixed overlay animating 10 autonomous monochrome mouse pointers
 * at 60 FPS using the shared high-resolution build clock, alongside a top countdown
 * skip pill and bottom-left activity ticker.
 */
export const AgentSwarmOverlay: React.FC = () => {
  const { phase, reducedMotionNotice, skipBuild } = useAgentBuildActions();
  const { elapsedMs, progressPercent, targetRectsRef, getElapsedMs } = useAgentBuildTiming();

  const cursorNodesRef = useRef<Array<HTMLDivElement | null>>([]);
  const rippleNodesRef = useRef<Array<HTMLSpanElement | null>>([]);
  const skipBtnRef = useRef<HTMLButtonElement | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (phase !== 'assembling') return;

    // Move keyboard focus directly to Skip button so keyboard users can skip effortlessly
    skipBtnRef.current?.focus();

    const tick = () => {
      const currentElapsed = getElapsedMs();
      const viewport = {
        width: window.innerWidth,
        height: window.innerHeight,
      };

      AGENT_CURSORS.forEach((cursor, index) => {
        const el = cursorNodesRef.current[index];
        const ripple = rippleNodesRef.current[index];
        if (!el) return;

        const pose = computeCursorPose(
          cursor.id,
          targetRectsRef.current,
          currentElapsed,
          viewport
        );

        el.style.transform = `translate3d(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px, 0)`;
        el.style.opacity = pose.opacity.toFixed(2);

        if (ripple) {
          ripple.style.opacity = pose.isClicking ? '0.9' : '0';
          ripple.style.transform = pose.isClicking ? 'scale(1.65)' : 'scale(0.5)';
        }
      });

      if (currentElapsed < TOTAL_BUILD_DURATION_MS) {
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
  }, [phase, targetRectsRef, getElapsedMs]);

  return (
    <>
      {/* Discrete assistive status announcement (only changes at start / completion / reduced-motion) */}
      <div role="status" aria-live="polite" className="sr-only">
        {phase === 'assembling'
          ? '10 AI cursor agents assembling portfolio layout over 10 seconds. Press Escape or Skip to show full content.'
          : reducedMotionNotice
          ? 'Reduced motion preference detected; full portfolio displayed immediately.'
          : phase === 'completed'
          ? 'Portfolio assembly complete.'
          : ''}
      </div>

      {reducedMotionNotice && phase !== 'assembling' && (
        <div className="fixed bottom-4 right-4 z-50 px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-700 text-[11px] font-mono text-white shadow-xl">
          Reduced motion enabled — full layout shown immediately.
        </div>
      )}

      {phase === 'assembling' && (
        <div
          aria-label="10 AI agents assembling portfolio"
          className="fixed inset-0 z-50 pointer-events-none select-none overflow-hidden"
        >
          {/* 1. Top Control HUD Pill (Interactive Skip + Countdown Progress) */}
          <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 pointer-events-auto w-[calc(100vw-1.5rem)] max-w-md">
            <div className="rounded-2xl bg-neutral-950 border border-neutral-700 shadow-[0_20px_50px_rgba(0,0,0,0.95)] px-3.5 py-2.5 font-mono space-y-2">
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
                    {(elapsedMs / 1000).toFixed(1)}s / 10.0s
                  </span>
                  <button
                    ref={skipBtnRef}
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

              {/* Determinate 10s Progress Bar */}
              <div className="h-1 w-full bg-neutral-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white transition-[width] duration-75"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          {/* 2. Live Mini Agent Activity Ticker */}
          <div className="fixed bottom-4 left-3 right-3 sm:left-5 sm:right-auto sm:w-[390px] z-50">
            <div className="rounded-xl bg-neutral-950 border border-neutral-800 shadow-2xl p-3 font-mono space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-neutral-400 border-b border-neutral-800 pb-1.5">
                <span className="flex items-center gap-1.5 text-white font-bold">
                  <Terminal className="w-3 h-3" />
                  SWARM_LOG // 10 CURSORS
                </span>
                <span>{progressPercent}%</span>
              </div>

              <div className="space-y-1 max-h-24 overflow-hidden">
                {getActiveTickerLogs(elapsedMs, 4).map((log, i) => (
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

          {/* 3. The 10 Live Monochrome HUD Mouse Pointers */}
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
                transform: 'translate3d(-100px, -100px, 0)',
              }}
            >
              <div className="relative flex items-start">
                <span
                  ref={(node) => {
                    rippleNodesRef.current[index] = node;
                  }}
                  aria-hidden="true"
                  className="absolute -top-2 -left-2 w-6 h-6 rounded-full border border-white transition-[transform,opacity] duration-200 pointer-events-none"
                  style={{ opacity: 0, transform: 'scale(0.5)' }}
                />

                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] shrink-0"
                >
                  <path
                    d="M4 3L19.5 11.2L12.6 13.6L9.8 20.5L4 3Z"
                    fill="#FFFFFF"
                    stroke="#000000"
                    strokeWidth="1.75"
                    strokeLinejoin="round"
                  />
                </svg>

                <span className="mt-3.5 -ml-1 px-1.5 py-0.5 rounded bg-black border border-white/75 text-[9px] font-mono font-bold text-white whitespace-nowrap shadow-md">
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
