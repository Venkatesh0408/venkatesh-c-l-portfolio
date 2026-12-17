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
  BuildSectionId,
  ElementRect,
  SECTION_BUILD_ORDER,
  SECTION_DURATIONS_MS,
  TOTAL_BUILD_DURATION_MS,
  getInitialBuildState,
  getSectionPlaybackRate,
  getSlotTiming,
} from '../utils/agentBuildTimeline';

interface SectionRuntimeState {
  phase: AgentBuildPhase;
  elapsedMs: number;
}

type SectionsMap = Record<BuildSectionId, SectionRuntimeState>;

function createInitialSections(reducedMotion: boolean): SectionsMap {
  const initial: Partial<SectionsMap> = {};
  for (const id of SECTION_BUILD_ORDER) {
    if (reducedMotion) {
      initial[id] = { phase: 'completed', elapsedMs: SECTION_DURATIONS_MS[id] };
    } else if (id === 'hero') {
      initial[id] = { phase: 'assembling', elapsedMs: 0 };
    } else {
      initial[id] = { phase: 'pending', elapsedMs: 0 };
    }
  }
  return initial as SectionsMap;
}

interface AgentBuildActionsValue {
  phase: AgentBuildPhase;
  activeSectionId: BuildSectionId | null;
  reducedMotionApplied: boolean;
  sections: SectionsMap;
  skipBuild: () => void;
  getSectionPhase: (sectionId: BuildSectionId) => AgentBuildPhase;
}

interface AgentBuildTimingValue {
  elapsedMs: number;
  activeDurationMs: number;
  progressPercent: number;
  sections: SectionsMap;
  getActiveElapsedMs: () => number;
  registerSlotElement: (slotId: string, el: HTMLElement | null) => void;
  measureVisibleSlotRects: (sectionId: BuildSectionId) => Map<string, ElementRect>;
}

const AgentBuildActionsContext = createContext<AgentBuildActionsValue | null>(null);
const AgentBuildTimingContext = createContext<AgentBuildTimingValue | null>(null);

export const AgentBuildProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialBoot] = useState(getInitialBuildState);
  const reducedMotionApplied = initialBoot.reducedMotionApplied;

  const [sections, setSections] = useState<SectionsMap>(() =>
    createInitialSections(reducedMotionApplied)
  );
  const [activeSectionId, setActiveSectionId] = useState<BuildSectionId | null>(
    reducedMotionApplied ? null : 'hero'
  );

  const sectionsRef = useRef<SectionsMap>(sections);
  sectionsRef.current = sections;
  const activeSectionRef = useRef<BuildSectionId | null>(activeSectionId);
  activeSectionRef.current = activeSectionId;

  const slotElementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastStateSyncRef = useRef<number>(-100);
  const userSkippedRef = useRef<boolean>(false);

  const registerSlotElement = useCallback((slotId: string, el: HTMLElement | null) => {
    if (el) {
      slotElementsRef.current.set(slotId, el);
    } else {
      slotElementsRef.current.delete(slotId);
    }
  }, []);

  const measureVisibleSlotRects = useCallback((sectionId: BuildSectionId) => {
    const nextMap = new Map<string, ElementRect>();
    slotElementsRef.current.forEach((node, slotId) => {
      const timing = getSlotTiming(slotId);
      if (timing && timing.sectionId !== sectionId) return;
      const r = node.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      nextMap.set(slotId, {
        left: r.left,
        top: r.top,
        width: r.width,
        height: r.height,
      });
    });
    return nextMap;
  }, []);

  const cancelAnimation = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const skipBuild = useCallback(() => {
    cancelAnimation();
    userSkippedRef.current = true;
    const completedAll = createInitialSections(true);
    sectionsRef.current = completedAll;
    activeSectionRef.current = null;
    setSections(completedAll);
    setActiveSectionId(null);
  }, [cancelAnimation]);

  const evaluateSectionsInView = useCallback(() => {
    if (reducedMotionApplied || userSkippedRef.current) return;

    const vh = window.innerHeight || 900;
    const current = sectionsRef.current;
    let nextState: SectionsMap | null = null;
    let currentActive = activeSectionRef.current;

    const ensureDraft = () => {
      if (!nextState) {
        nextState = { ...current };
      }
      return nextState;
    };

    for (const id of SECTION_BUILD_ORDER) {
      const el = document.getElementById(id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const state = current[id];

      // Auto-complete any pending/active section scrolled completely above the top viewport edge
      if (rect.bottom <= 80 && state.phase !== 'completed') {
        ensureDraft()[id] = { phase: 'completed', elapsedMs: SECTION_DURATIONS_MS[id] };
        if (currentActive === id) {
          currentActive = null;
        }
      } else if (
        id !== 'hero' &&
        currentActive === id &&
        rect.top >= vh + 24 &&
        state.phase === 'assembling'
      ) {
        // Return below-fold section cleanly to pending if scrolled away upward before finishing
        ensureDraft()[id] = { phase: 'pending', elapsedMs: 0 };
        currentActive = null;
      }
    }

    // Pick the topmost pending section intersecting the viewport if nothing is currently assembling
    if (currentActive === null) {
      for (const id of SECTION_BUILD_ORDER) {
        const latestState = (nextState ?? current)[id];
        if (latestState.phase !== 'pending') continue;
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh * 0.9 && rect.bottom > 80) {
          ensureDraft()[id] = { phase: 'assembling', elapsedMs: 0 };
          currentActive = id;
          break;
        }
      }
    }

    if (nextState) {
      sectionsRef.current = nextState;
      setSections(nextState);
    }
    if (currentActive !== activeSectionRef.current) {
      activeSectionRef.current = currentActive;
      setActiveSectionId(currentActive);
    }
  }, [reducedMotionApplied]);

  // Runs the single active section's high-resolution build clock & triggers next visible section on finish
  useEffect(() => {
    if (!activeSectionId) return;

    const durationMs = SECTION_DURATIONS_MS[activeSectionId] ?? TOTAL_BUILD_DURATION_MS;
    let active = true;

    if (activeSectionId === 'hero' && !window.location.hash) {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    cancelAnimation();
    startTimeRef.current = performance.now();
    lastStateSyncRef.current = -100;

    const rate = getSectionPlaybackRate(activeSectionId);

    const step = (now: number) => {
      if (!active) return;
      const elapsed = Math.max(0, (now - startTimeRef.current) * rate);

      if (elapsed - lastStateSyncRef.current >= 22 || elapsed >= durationMs) {
        lastStateSyncRef.current = elapsed;
        const clamped = Math.min(elapsed, durationMs);
        const completed = elapsed >= durationMs;
        const next: SectionsMap = {
          ...sectionsRef.current,
          [activeSectionId]: {
            phase: completed ? ('completed' as AgentBuildPhase) : 'assembling',
            elapsedMs: clamped,
          },
        };
        sectionsRef.current = next;
        setSections(next);
      }

      if (elapsed >= durationMs) {
        rafRef.current = null;
        if ('scrollRestoration' in window.history && activeSectionId === 'hero') {
          window.history.scrollRestoration = 'auto';
        }
        activeSectionRef.current = null;
        setActiveSectionId(null);
        window.requestAnimationFrame(() => {
          evaluateSectionsInView();
        });
        return;
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      active = false;
      cancelAnimation();
    };
  }, [activeSectionId, cancelAnimation, evaluateSectionsInView]);

  // Observe every section (`hero`, `about` .. `footer`) + scroll position so visible sections always build
  useEffect(() => {
    if (reducedMotionApplied || userSkippedRef.current) return;

    let scrollScheduled = false;
    const onScrollOrResize = () => {
      if (scrollScheduled) return;
      scrollScheduled = true;
      window.requestAnimationFrame(() => {
        scrollScheduled = false;
        evaluateSectionsInView();
      });
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            () => {
              evaluateSectionsInView();
            },
            { threshold: [0, 0.08, 0.25] }
          )
        : null;

    for (const id of SECTION_BUILD_ORDER) {
      const el = document.getElementById(id);
      if (el && observer) observer.observe(el);
    }

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize);
    window.addEventListener('hashchange', onScrollOrResize);

    // Evaluate once on mount in case direct hash navigation scrolled down immediately
    const initialCheck = window.setTimeout(evaluateSectionsInView, 120);

    return () => {
      window.clearTimeout(initialCheck);
      observer?.disconnect();
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
      window.removeEventListener('hashchange', onScrollOrResize);
    };
  }, [reducedMotionApplied, evaluateSectionsInView]);

  // Global Escape handler while any section is assembling
  useEffect(() => {
    if (!activeSectionId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      skipBuild();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSectionId, skipBuild]);

  const phase: AgentBuildPhase = activeSectionId ? 'assembling' : 'completed';
  const activeDurationMs = activeSectionId
    ? SECTION_DURATIONS_MS[activeSectionId]
    : TOTAL_BUILD_DURATION_MS;
  const elapsedMs = activeSectionId ? sections[activeSectionId]?.elapsedMs ?? 0 : activeDurationMs;

  const getActiveElapsedMs = useCallback(() => {
    const id = activeSectionRef.current;
    if (!id) return TOTAL_BUILD_DURATION_MS;
    const dur = SECTION_DURATIONS_MS[id] ?? TOTAL_BUILD_DURATION_MS;
    const rate = getSectionPlaybackRate(id);
    return Math.min(Math.max(0, (performance.now() - startTimeRef.current) * rate), dur);
  }, []);

  const getSectionPhase = useCallback(
    (sectionId: BuildSectionId): AgentBuildPhase => sections[sectionId]?.phase ?? 'completed',
    [sections]
  );

  const progressPercent = Math.min(100, Math.round((elapsedMs / Math.max(1, activeDurationMs)) * 100));

  const actionsValue = useMemo<AgentBuildActionsValue>(
    () => ({
      phase,
      activeSectionId,
      reducedMotionApplied,
      sections,
      skipBuild,
      getSectionPhase,
    }),
    [phase, activeSectionId, reducedMotionApplied, sections, skipBuild, getSectionPhase]
  );

  const timingValue = useMemo<AgentBuildTimingValue>(
    () => ({
      elapsedMs,
      activeDurationMs,
      progressPercent,
      sections,
      getActiveElapsedMs,
      registerSlotElement,
      measureVisibleSlotRects,
    }),
    [
      elapsedMs,
      activeDurationMs,
      progressPercent,
      sections,
      getActiveElapsedMs,
      registerSlotElement,
      measureVisibleSlotRects,
    ]
  );

  return (
    <AgentBuildActionsContext.Provider value={actionsValue}>
      <AgentBuildTimingContext.Provider value={timingValue}>
        {children}
      </AgentBuildTimingContext.Provider>
    </AgentBuildActionsContext.Provider>
  );
};

/** Stable action & per-section state hook. */
export function useAgentBuildActions(): AgentBuildActionsValue {
  const ctx = useContext(AgentBuildActionsContext);
  if (!ctx) {
    throw new Error('useAgentBuildActions must be used inside AgentBuildProvider');
  }
  return ctx;
}

/** High-resolution timing & DOM rect hook for assembly slots and overlay cursors. */
export function useAgentBuildTiming(): AgentBuildTimingValue {
  const ctx = useContext(AgentBuildTimingContext);
  if (!ctx) {
    throw new Error('useAgentBuildTiming must be used inside AgentBuildProvider');
  }
  return ctx;
}
