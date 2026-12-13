import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  useMemo,
} from 'react';
import {
  AgentBuildPhase,
  ElementRect,
  TOTAL_BUILD_DURATION_MS,
  getInitialBuildState,
} from '../utils/agentBuildTimeline';

interface AgentBuildActionsValue {
  phase: AgentBuildPhase;
  reducedMotionApplied: boolean;
  skipBuild: () => void;
}

interface AgentBuildTimingValue {
  elapsedMs: number;
  progressPercent: number;
  targetRectsRef: React.MutableRefObject<Map<string, ElementRect>>;
  getElapsedMs: () => number;
}

const AgentBuildActionsContext = createContext<AgentBuildActionsValue | null>(null);
const AgentBuildTimingContext = createContext<AgentBuildTimingValue | null>(null);

export const AgentBuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialState] = useState(getInitialBuildState);
  const [phase, setPhase] = useState<AgentBuildPhase>(initialState.phase);
  const [elapsedMs, setElapsedMs] = useState<number>(initialState.elapsedMs);
  const reducedMotionApplied = initialState.reducedMotionApplied;

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastStateSyncRef = useRef<number>(-100);
  const targetRectsRef = useRef<Map<string, ElementRect>>(new Map());

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const measureSlotRects = useCallback(() => {
    const nextMap = new Map<string, ElementRect>();
    const nodes = document.querySelectorAll<HTMLElement>('[data-agent-slot]');
    nodes.forEach((node) => {
      const slotId = node.dataset.agentSlot;
      if (!slotId) return;
      const r = node.getBoundingClientRect();
      // Skip display:none elements (width/height 0) so hidden responsive nav doesn't pull cursors to (0,0)
      if (r.width <= 0 || r.height <= 0) return;
      nextMap.set(slotId, {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      });
    });
    targetRectsRef.current = nextMap;
  }, []);

  const getElapsedMs = useCallback(() => {
    if (phase !== 'assembling') return TOTAL_BUILD_DURATION_MS;
    return Math.min(Math.max(0, performance.now() - startTimeRef.current), TOTAL_BUILD_DURATION_MS);
  }, [phase]);

  const skipBuild = useCallback(() => {
    cancelAnimation();
    setElapsedMs(TOTAL_BUILD_DURATION_MS);
    setPhase('completed');
  }, [cancelAnimation]);

  // Automatically starts the 10-second 10-agent build on initial load / refresh
  useEffect(() => {
    if (phase !== 'assembling') {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'auto';
      }
      return;
    }

    let active = true;
    if (!window.location.hash) {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    cancelAnimation();
    measureSlotRects();

    const postPaintRaf = window.requestAnimationFrame(() => {
      if (active) measureSlotRects();
    });
    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (active) measureSlotRects();
      });
    }

    startTimeRef.current = performance.now();
    lastStateSyncRef.current = -100;

    const step = (now: number) => {
      if (!active) return;
      const elapsed = Math.max(0, now - startTimeRef.current);

      if (elapsed - lastStateSyncRef.current >= 60 || elapsed >= TOTAL_BUILD_DURATION_MS) {
        lastStateSyncRef.current = elapsed;
        setElapsedMs(Math.min(elapsed, TOTAL_BUILD_DURATION_MS));
      }

      if (elapsed >= TOTAL_BUILD_DURATION_MS) {
        rafRef.current = null;
        setElapsedMs(TOTAL_BUILD_DURATION_MS);
        setPhase('completed');
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      active = false;
      window.cancelAnimationFrame(postPaintRaf);
      cancelAnimation();
    };
  }, [phase, cancelAnimation, measureSlotRects]);

  useEffect(() => {
    if (phase !== 'assembling') return;

    const handleGeometryChange = () => measureSlotRects();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Avoid intercepting Escape when a modal dialog is open on top
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      skipBuild();
    };

    window.addEventListener('resize', handleGeometryChange);
    window.addEventListener('scroll', handleGeometryChange, { passive: true });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('resize', handleGeometryChange);
      window.removeEventListener('scroll', handleGeometryChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [phase, skipBuild, measureSlotRects]);

  const progressPercent = Math.min(
    100,
    Math.round((elapsedMs / TOTAL_BUILD_DURATION_MS) * 100)
  );

  const actionsValue = useMemo<AgentBuildActionsValue>(
    () => ({ phase, reducedMotionApplied, skipBuild }),
    [phase, reducedMotionApplied, skipBuild]
  );

  const timingValue = useMemo<AgentBuildTimingValue>(
    () => ({ elapsedMs, progressPercent, targetRectsRef, getElapsedMs }),
    [elapsedMs, progressPercent, getElapsedMs]
  );

  return (
    <AgentBuildActionsContext.Provider value={actionsValue}>
      <AgentBuildTimingContext.Provider value={timingValue}>
        {children}
      </AgentBuildTimingContext.Provider>
    </AgentBuildActionsContext.Provider>
  );
};

/** Stable action & phase hook (does not re-render on 16Hz progress ticks). */
export function useAgentBuildActions(): AgentBuildActionsValue {
  const ctx = useContext(AgentBuildActionsContext);
  if (!ctx) {
    throw new Error('useAgentBuildActions must be used inside AgentBuildProvider');
  }
  return ctx;
}

/** High-frequency timing hook for assembly slots and the 10-cursor overlay. */
export function useAgentBuildTiming(): AgentBuildTimingValue {
  const ctx = useContext(AgentBuildTimingContext);
  if (!ctx) {
    throw new Error('useAgentBuildTiming must be used inside AgentBuildProvider');
  }
  return ctx;
}
