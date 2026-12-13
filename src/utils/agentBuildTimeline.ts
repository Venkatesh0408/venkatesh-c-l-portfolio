export const TOTAL_BUILD_DURATION_MS = 10000;

export type AgentBuildPhase = 'idle' | 'assembling' | 'completed';

export type SlotStage = 'hidden' | 'wireframe' | 'snapped';

export interface AgentCursorDef {
  id: string;
  code: string;
  label: string;
}

export interface SlotTiming {
  slotId: string;
  agentId: string;
  wireframeAtMs: number;
  snapAtMs: number;
  actionLog: string;
  entryOffset: { x: number; y: number };
}

export interface ElementRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CursorPose {
  x: number;
  y: number;
  opacity: number;
  isClicking: boolean;
}

export const AGENT_CURSORS: readonly AgentCursorDef[] = [
  { id: 'agent-01', code: '01', label: 'NAV_CORE' },
  { id: 'agent-02', code: '02', label: 'HEADER_CTA' },
  { id: 'agent-03', code: '03', label: 'IDENTITY' },
  { id: 'agent-04', code: '04', label: 'OBJECTIVE' },
  { id: 'agent-05', code: '05', label: 'ACTIONS' },
  { id: 'agent-06', code: '06', label: 'HUD_FRAME' },
  { id: 'agent-07', code: '07', label: 'ACADEMICS' },
  { id: 'agent-08', code: '08', label: 'BLUEPRINT' },
  { id: 'agent-09', code: '09', label: 'SECTION_PREP' },
  { id: 'agent-10', code: '10', label: 'FINALIZER' },
] as const;

export const ASSEMBLY_SLOTS: readonly SlotTiming[] = [
  {
    slotId: 'nav-brand',
    agentId: 'agent-01',
    wireframeAtMs: 150,
    snapAtMs: 950,
    actionLog: 'AGENT-01 // Mounting VC monogram & engineer title',
    entryOffset: { x: -24, y: -12 },
  },
  {
    slotId: 'nav-links',
    agentId: 'agent-01',
    wireframeAtMs: 1200,
    snapAtMs: 2600,
    actionLog: 'AGENT-01 // Aligning primary section navigation rail',
    entryOffset: { x: 0, y: -14 },
  },
  {
    slotId: 'nav-cta',
    agentId: 'agent-02',
    wireframeAtMs: 550,
    snapAtMs: 1750,
    actionLog: 'AGENT-02 // Locking View Resume header control',
    entryOffset: { x: 24, y: -12 },
  },
  {
    slotId: 'hero-badge',
    agentId: 'agent-03',
    wireframeAtMs: 400,
    snapAtMs: 1250,
    actionLog: 'AGENT-03 // Calibrating status reticle badge',
    entryOffset: { x: -20, y: -10 },
  },
  {
    slotId: 'hero-title',
    agentId: 'agent-03',
    wireframeAtMs: 1350,
    snapAtMs: 2100,
    actionLog: 'AGENT-03 // Streaming VENKATESH C L hero typography',
    entryOffset: { x: -26, y: 8 },
  },
  {
    slotId: 'hero-objective',
    agentId: 'agent-04',
    wireframeAtMs: 1250,
    snapAtMs: 3200,
    actionLog: 'AGENT-04 // Drawing Career Objective blueprint card',
    entryOffset: { x: -26, y: 18 },
  },
  {
    slotId: 'hero-ctas',
    agentId: 'agent-05',
    wireframeAtMs: 2600,
    snapAtMs: 4900,
    actionLog: 'AGENT-05 // Positioning View Projects & Resume buttons',
    entryOffset: { x: 0, y: 20 },
  },
  {
    slotId: 'hero-links',
    agentId: 'agent-05',
    wireframeAtMs: 5100,
    snapAtMs: 6900,
    actionLog: 'AGENT-05 // Binding LinkedIn, GitHub & Demo menu',
    entryOffset: { x: -16, y: 16 },
  },
  {
    slotId: 'hero-cred-shell',
    agentId: 'agent-06',
    wireframeAtMs: 700,
    snapAtMs: 2400,
    actionLog: 'AGENT-06 // Drawing Academic HUD corner reticles',
    entryOffset: { x: 28, y: -12 },
  },
  {
    slotId: 'hero-award',
    agentId: 'agent-06',
    wireframeAtMs: 2650,
    snapAtMs: 4700,
    actionLog: 'AGENT-06 // Pinning Innovex 2026 1st Prize callout',
    entryOffset: { x: 24, y: 10 },
  },
  {
    slotId: 'hero-creds',
    agentId: 'agent-07',
    wireframeAtMs: 2550,
    snapAtMs: 5800,
    actionLog: 'AGENT-07 // Placing BE (7.8), Diploma (8.29) & Internship rows',
    entryOffset: { x: 28, y: 12 },
  },
  {
    slotId: 'hero-verified',
    agentId: 'agent-07',
    wireframeAtMs: 6000,
    snapAtMs: 7600,
    actionLog: 'AGENT-07 // Stamping Verified Engineering Profile badge',
    entryOffset: { x: 18, y: 12 },
  },
  {
    slotId: 'blueprint-banner',
    agentId: 'agent-08',
    wireframeAtMs: 3100,
    snapAtMs: 6400,
    actionLog: 'AGENT-08 // Installing Canva CAD schematic blueprint panel',
    entryOffset: { x: 0, y: 24 },
  },
  {
    slotId: 'below-about-edu',
    agentId: 'agent-09',
    wireframeAtMs: 4200,
    snapAtMs: 8200,
    actionLog: 'AGENT-09 // Assembling About, Education & Experience grid',
    entryOffset: { x: -20, y: 20 },
  },
  {
    slotId: 'below-projects-final',
    agentId: 'agent-10',
    wireframeAtMs: 5400,
    snapAtMs: 9300,
    actionLog: 'AGENT-10 // Locking Projects, Skills, Awards & Contact nodes',
    entryOffset: { x: 20, y: 20 },
  },
];

const SLOT_BY_ID = new Map<string, SlotTiming>(ASSEMBLY_SLOTS.map((s) => [s.slotId, s]));

/** Returns current visual stage for a target UI slot at elapsedMs during assembly. */
export function getSlotStage(slotId: string, elapsedMs: number, phase: AgentBuildPhase): SlotStage {
  if (phase !== 'assembling') {
    return 'snapped';
  }
  const slot = SLOT_BY_ID.get(slotId);
  if (!slot) {
    return elapsedMs >= TOTAL_BUILD_DURATION_MS * 0.7 ? 'snapped' : 'wireframe';
  }
  if (elapsedMs >= slot.snapAtMs) return 'snapped';
  if (elapsedMs >= slot.wireframeAtMs) return 'wireframe';
  return 'hidden';
}

export function getSlotTiming(slotId: string): SlotTiming | undefined {
  return SLOT_BY_ID.get(slotId);
}

/** Deterministic ease-in-out cubic interpolation clamped to [0, 1]. */
export function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function getEdgeOrigin(agentIndex: number, vw: number, vh: number): { x: number; y: number } {
  const angle = (agentIndex / AGENT_CURSORS.length) * Math.PI * 2;
  const cx = vw * 0.5;
  const cy = vh * 0.5;
  const rx = vw * 0.42;
  const ry = vh * 0.4;
  return {
    x: Math.round(cx + Math.cos(angle) * rx),
    y: Math.round(cy + Math.sin(angle) * ry),
  };
}

function clampPoint(
  x: number,
  y: number,
  vw: number,
  vh: number
): { x: number; y: number } {
  // Reserve wider right margin on sm+ viewports so cursor tag pills don't clip
  const rightPadding = vw >= 640 ? 128 : 54;
  return {
    x: Math.min(Math.max(16, x), Math.max(24, vw - rightPadding)),
    y: Math.min(Math.max(16, y), Math.max(32, vh - 44)),
  };
}

/**
 * Computes pure screen-space pointer coordinates, click-ripple timing, and opacity
 * for one of the 10 autonomous cursor agents at a given millisecond timestamp.
 */
export function computeCursorPose(
  agentId: string,
  rects: ReadonlyMap<string, ElementRect>,
  elapsedMs: number,
  viewport: { width: number; height: number }
): CursorPose {
  const tMs = Math.min(Math.max(0, elapsedMs), TOTAL_BUILD_DURATION_MS);
  const agentIndex = AGENT_CURSORS.findIndex((a) => a.id === agentId);
  const idx = agentIndex >= 0 ? agentIndex : 0;
  const { width: vw, height: vh } = viewport;

  const assignedSlots = ASSEMBLY_SLOTS.filter((s) => s.agentId === agentId).sort(
    (a, b) => a.wireframeAtMs - b.wireframeAtMs
  );

  const origin = getEdgeOrigin(idx, vw, vh);
  if (assignedSlots.length === 0) {
    return { x: origin.x, y: origin.y, opacity: 0, isClicking: false };
  }

  let opacity = 1;
  if (tMs < 300) {
    opacity = tMs / 300;
  } else if (tMs > TOTAL_BUILD_DURATION_MS - 450) {
    opacity = Math.max(0, (TOTAL_BUILD_DURATION_MS - tMs) / 450);
  }

  const waypoints: Array<{ t: number; x: number; y: number }> = [
    { t: 0, x: origin.x, y: origin.y },
  ];

  assignedSlots.forEach((slot, sIdx) => {
    const rect = rects.get(slot.slotId);
    const hasVisibleRect = Boolean(rect && rect.width > 0 && rect.height > 0);
    const rawX = hasVisibleRect && rect
      ? rect.left + Math.min(rect.width * 0.45, rect.width - 20)
      : vw * (0.18 + ((idx * 17 + sIdx * 23) % 60) / 100);
    // Keep off-screen/below-fold pointers neatly staged above the bottom-left SWARM_LOG ticker
    const rawY = hasVisibleRect && rect && rect.top >= 12 && rect.top <= vh - 150
      ? rect.top + Math.min(rect.height * 0.45, 42)
      : Math.max(96, vh - 165 - ((idx % 3) * 26));

    const startPt = clampPoint(rawX + slot.entryOffset.x * 1.4, rawY + slot.entryOffset.y * 1.4, vw, vh);
    const lockPt = clampPoint(rawX, rawY, vw, vh);

    waypoints.push({ t: Math.max(100, slot.wireframeAtMs), x: startPt.x, y: startPt.y });
    waypoints.push({ t: slot.snapAtMs, x: lockPt.x, y: lockPt.y });
  });

  const lastSlot = assignedSlots[assignedSlots.length - 1];
  const lastWp = waypoints[waypoints.length - 1];
  const parkPt = clampPoint(lastWp.x + 14, lastWp.y - 10, vw, vh);
  waypoints.push({
    t: Math.min(TOTAL_BUILD_DURATION_MS, lastSlot.snapAtMs + 600),
    x: parkPt.x,
    y: parkPt.y,
  });

  let segStart = waypoints[0];
  let segEnd = waypoints[waypoints.length - 1];
  for (let i = 0; i < waypoints.length - 1; i++) {
    if (tMs >= waypoints[i].t && tMs <= waypoints[i + 1].t) {
      segStart = waypoints[i];
      segEnd = waypoints[i + 1];
      break;
    }
  }
  if (tMs > segEnd.t) {
    segStart = segEnd;
  }

  const span = Math.max(1, segEnd.t - segStart.t);
  const progress = easeInOutCubic((tMs - segStart.t) / span);

  const isClicking = assignedSlots.some(
    (s) => tMs >= s.snapAtMs - 90 && tMs <= s.snapAtMs + 260
  );

  return {
    x: segStart.x + (segEnd.x - segStart.x) * progress,
    y: segStart.y + (segEnd.y - segStart.y) * progress,
    opacity,
    isClicking,
  };
}

/** Returns recent agent actions currently triggered at elapsedMs for the live activity ticker. */
export function getActiveTickerLogs(elapsedMs: number, maxItems = 4): SlotTiming[] {
  return ASSEMBLY_SLOTS.filter((slot) => elapsedMs >= slot.wireframeAtMs)
    .sort((a, b) => b.wireframeAtMs - a.wireframeAtMs)
    .slice(0, maxItems);
}

/** Determines the initial auto-start assembly state on page load or browser refresh. */
export function getInitialBuildState(prefersReducedMotion?: boolean): {
  phase: AgentBuildPhase;
  elapsedMs: number;
  reducedMotionApplied: boolean;
} {
  const reduced =
    prefersReducedMotion ??
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (reduced) {
    return {
      phase: 'completed',
      elapsedMs: TOTAL_BUILD_DURATION_MS,
      reducedMotionApplied: true,
    };
  }

  return {
    phase: 'assembling',
    elapsedMs: 0,
    reducedMotionApplied: false,
  };
}
