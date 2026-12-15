/**
 * Procedural 3D volumetric kinematics, feathered white serpent mesh, glowing crimson
 * sigil & cursed-aura tendril engine for the interactive dragon background.
 *
 * Combines high-reflex cursor pursuit, automatic 360-degree 3D orbital circling
 * around idle pointers (~1.35s dwell), click sonar dash pulses, hover-card perimeter
 * perching, scroll-velocity dives, and depth-sorted faceted 3D Eastern wyrm geometry
 * with overlapping white flame-plume tufts, swept ivory antlers, roaring jaw,
 * glowing crimson eyes, and swirling crimson-rimmed black aura tendrils.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface HoverBoxRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface SonarPulse {
  x: number;
  y: number;
  ageSec: number;
  strength: number;
}

export interface AuraEmber {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageSec: number;
  lifeSec: number;
  size: number;
}

export interface DragonTarget {
  x: number;
  y: number;
  active: boolean;
  hoverBox?: HoverBoxRect | null;
  scrollVelocityY?: number;
  pulseOrigin?: { x: number; y: number; seq: number } | null;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface DragonState {
  nodes: Vec2[];
  nodes3D: Vec3[];
  rollAngle: number;
  headAngle: number;
  headRenderAngle: number;
  dorsalFlip: 1 | -1;
  flipHoldTimer: number;
  speed: number;
  angularVelocity: number;
  wavePhase: number;
  wingFlex: number;
  wingFlexVelocity: number;
  segmentLength: number;
  scale: number;
  idleTimeSec: number;
  orbitAngle: number;
  lastPointerX: number;
  lastPointerY: number;
  pulses: SonarPulse[];
  lastPulseSeq: number;
  dashTimerSec: number;
  highlightBoost: number;
  embers: AuraEmber[];
  emberSpawnCarry: number;
}

export interface SpineRibbonOutline {
  leftEdge: Vec2[];
  rightEdge: Vec2[];
  forkTip: Vec2[];
  forkLeftEdge: Vec2[];
  forkRightEdge: Vec2[];
}

export interface WingBladeShape {
  rootTop: Vec2;
  rootBottom: Vec2;
  ctrlTop: Vec2;
  ctrlBottom: Vec2;
  tip: Vec2;
}

export interface HeadGeometryWorld {
  outerContour: Vec2[];
  eyeCutout: Vec2[];
}

export type FacetTone = 'ivory' | 'crimsonEye' | 'mouthInterior' | 'crimsonGlowTip';

export interface ProjectedFacet3D {
  pts: Vec2[];
  avgZ: number;
  shade: number;
  tone: FacetTone;
  isRecessedEye?: boolean;
}

export interface AuraTendrilRibbon {
  pts: Vec2[];
  ctrl: Vec2[];
  sidePts: Vec2[];
  avgZ: number;
  widthScale: number;
}

export const DRAGON_SEGMENT_COUNT = 38;
export const DRAGON_FORK_INDEX = 27;
export const DRAGON_SHOULDER_INDEX = 7;
export const IDLE_ORBIT_DELAY_SEC = 1.35;
export const PULSE_LIFETIME_SEC = 1.15;
export const CLICK_DASH_DURATION_SEC = 0.68;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function lerpAngle(from: number, to: number, alpha: number): number {
  const diff = normalizeAngle(to - from);
  return normalizeAngle(from + diff * clamp(alpha, 0, 1));
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function add3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function mul3(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalize3(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

export function computeDragonDimensions(viewport: ViewportSize): {
  segmentLength: number;
  scale: number;
} {
  const minDim = Math.min(Math.max(320, viewport.width), Math.max(480, viewport.height));
  const rawSeg = minDim * 0.0114;
  const segmentLength = clamp(rawSeg, 5.8, 10.4);
  const scale = segmentLength / 9.8;
  return { segmentLength, scale };
}

/**
 * Initializes the sculpted feathered white Eastern wyrm in an upright/coiled
 * S-curve frame matching the iconic crimson-ringed illustration silhouette.
 */
export function createInitialDragonState(viewport: ViewportSize): DragonState {
  const { segmentLength, scale } = computeDragonDimensions(viewport);

  const headX = viewport.width * (viewport.width >= 1024 ? 0.57 : 0.64);
  const headY = viewport.height * (viewport.width >= 1024 ? 0.29 : 0.25);

  const nodes: Vec2[] = [];
  const nodes3D: Vec3[] = [];
  for (let i = 0; i < DRAGON_SEGMENT_COUNT; i++) {
    const t = i / (DRAGON_SEGMENT_COUNT - 1);
    // Majestic upright S-coil cascading down and sweeping out into the tail
    const sOffset = t * 2.95 + Math.sin(t * Math.PI * 1.1) * 1.15;
    const theta = normalizeAngle(Math.PI * 1.05 - sOffset);
    const zWave = Math.sin(t * Math.PI * 2.0) * 34 * scale;

    if (i === 0) {
      nodes.push({ x: headX, y: headY });
      nodes3D.push({ x: headX, y: headY, z: 22 * scale });
    } else {
      const prev = nodes[i - 1];
      const pt = {
        x: prev.x + Math.cos(theta) * segmentLength,
        y: prev.y + Math.sin(theta) * segmentLength,
      };
      nodes.push(pt);
      nodes3D.push({ x: pt.x, y: pt.y, z: zWave });
    }
  }

  const initialHeading = 0.22;
  return {
    nodes,
    nodes3D,
    rollAngle: 0.12,
    headAngle: initialHeading,
    headRenderAngle: initialHeading,
    dorsalFlip: 1,
    flipHoldTimer: 0,
    speed: 64,
    angularVelocity: 0,
    wavePhase: 0,
    wingFlex: 0,
    wingFlexVelocity: 0,
    segmentLength,
    scale,
    idleTimeSec: 0,
    orbitAngle: -0.4,
    lastPointerX: headX,
    lastPointerY: headY,
    pulses: [],
    lastPulseSeq: 0,
    dashTimerSec: 0,
    highlightBoost: 0,
    embers: [],
    emberSpawnCarry: 0,
  };
}

/**
 * Advances high-reflex dragon motion, click sonar dash impulses, hover-card perimeter
 * perching, scroll-velocity vertical dives, ember aura trails, and 1.35s idle orbits.
 */
export function stepDragonKinematics(
  prev: DragonState,
  target: DragonTarget,
  dtSeconds: number,
  elapsedSeconds: number,
  viewport: ViewportSize
): DragonState {
  const dt = clamp(dtSeconds, 0.001, 0.045);
  const { segmentLength, scale } = computeDragonDimensions(viewport);

  const head = prev.nodes[0];
  const headZPrev = prev.nodes3D[0]?.z ?? 0;

  // Update active click sonar ripples & trigger dash impulse
  const agedPulses = prev.pulses
    .map((p) => ({ ...p, ageSec: p.ageSec + dt }))
    .filter((p) => p.ageSec < PULSE_LIFETIME_SEC);

  const hasNewPulse = Boolean(target.pulseOrigin && target.pulseOrigin.seq !== prev.lastPulseSeq);
  const lastPulseSeq = target.pulseOrigin ? target.pulseOrigin.seq : prev.lastPulseSeq;
  if (hasNewPulse && target.pulseOrigin) {
    agedPulses.push({
      x: target.pulseOrigin.x,
      y: target.pulseOrigin.y,
      ageSec: 0,
      strength: 1,
    });
  }
  const pulses = agedPulses.slice(-5);

  const dashTimerSec = hasNewPulse
    ? CLICK_DASH_DURATION_SEC
    : Math.max(0, prev.dashTimerSec - dt);
  const dashFactor = dashTimerSec / CLICK_DASH_DURATION_SEC;
  const highlightBoost = clamp(hasNewPulse ? 1 : prev.highlightBoost - dt * 1.75, 0, 1);

  // Cursor stillness detection for 1.35s idle 360-degree orbit
  const pointerMovedDist = target.active
    ? Math.hypot(target.x - prev.lastPointerX, target.y - prev.lastPointerY)
    : 0;
  const idleTimeSec = !target.active
    ? 0
    : hasNewPulse || pointerMovedDist > 3.5
      ? 0
      : prev.idleTimeSec + dt;

  const lastPointerX = target.active && pointerMovedDist > 3.5 ? target.x : prev.lastPointerX;
  const lastPointerY = target.active && pointerMovedDist > 3.5 ? target.y : prev.lastPointerY;

  const isOrbiting = target.active && idleTimeSec >= IDLE_ORBIT_DELAY_SEC;
  const orbitBlend = isOrbiting ? clamp((idleTimeSec - IDLE_ORBIT_DELAY_SEC) / 0.45, 0, 1) : 0;

  // Compute orbital advance synced from hovered card perimeter or pointer center
  const box = target.hoverBox;
  const hasCardPerch = Boolean(box && target.active);
  const perchCenterX = box ? (box.left + box.right) * 0.5 : target.x;
  const perchCenterY = box ? (box.top + box.bottom) * 0.5 : target.y;

  const orbitCenterX = hasCardPerch ? perchCenterX : target.x;
  const orbitCenterY = hasCardPerch ? perchCenterY : target.y;

  const baseOrbitRx = clamp(130 * scale, 76, 162);
  const baseOrbitRy = clamp(94 * scale, 54, 118);
  const orbitRadiusX = box
    ? clamp((box.right - box.left) * 0.5 + 26 * scale, baseOrbitRx, viewport.width * 0.41)
    : baseOrbitRx;
  const orbitRadiusY = box
    ? clamp((box.bottom - box.top) * 0.5 + 24 * scale, baseOrbitRy, viewport.height * 0.38)
    : baseOrbitRy;

  let orbitAngle = prev.orbitAngle;
  if (target.active && !isOrbiting) {
    orbitAngle = Math.atan2(head.y - orbitCenterY, head.x - orbitCenterX);
  } else if (isOrbiting) {
    const angularOrbitRate = hasCardPerch ? 1.48 : 1.78;
    orbitAngle = normalizeAngle(prev.orbitAngle + angularOrbitRate * dt);
  }

  const prePointerGoalX =
    viewport.width * (viewport.width >= 1024 ? 0.56 : 0.54) +
    Math.cos(elapsedSeconds * 0.62) * viewport.width * 0.16;
  const prePointerGoalY =
    viewport.height * 0.35 +
    Math.sin(elapsedSeconds * 1.24) * viewport.height * 0.10;

  const perimeterApproachAngle = Math.atan2(head.y - perchCenterY, head.x - perchCenterX);
  const perchPointX = clamp(
    orbitCenterX + Math.cos(perimeterApproachAngle) * orbitRadiusX,
    40,
    viewport.width - 40
  );
  const perchPointY = clamp(
    orbitCenterY + Math.sin(perimeterApproachAngle) * orbitRadiusY,
    50,
    viewport.height - 50
  );

  const directApproachGoalX = hasCardPerch && dashTimerSec <= 0.05 ? perchPointX : target.x;
  const directApproachGoalY = hasCardPerch && dashTimerSec <= 0.05 ? perchPointY : target.y;

  const orbitGoalX = clamp(orbitCenterX + Math.cos(orbitAngle) * orbitRadiusX, 40, viewport.width - 40);
  const orbitGoalY = clamp(orbitCenterY + Math.sin(orbitAngle) * orbitRadiusY, 50, viewport.height - 50);
  const orbitTargetZ = Math.sin(orbitAngle) * 115 * scale;

  const scrollVel = clamp(target.scrollVelocityY ?? 0, -2400, 2400);
  const diveIntensity = clamp((Math.abs(scrollVel) - 90) / 1300, 0, 1);
  const effectiveOrbitBlend = orbitBlend * (1 - diveIntensity * 0.85);
  const diveOffsetY = Math.sign(scrollVel) * diveIntensity * 145 * scale;

  const rawGoalX = target.active
    ? orbitGoalX * effectiveOrbitBlend + directApproachGoalX * (1 - effectiveOrbitBlend)
    : prePointerGoalX;
  const rawGoalY = target.active
    ? orbitGoalY * effectiveOrbitBlend + directApproachGoalY * (1 - effectiveOrbitBlend)
    : prePointerGoalY;

  const chaseGoalX = rawGoalX;
  const chaseGoalY = clamp(rawGoalY + diveOffsetY, 45, viewport.height - 45);

  const dxGoal = chaseGoalX - head.x;
  const dyGoal = chaseGoalY - head.y;
  const distToGoal = Math.hypot(dxGoal, dyGoal);
  const steerGoalBearing = distToGoal > 1e-3 ? Math.atan2(dyGoal, dxGoal) : prev.headAngle;

  const pointerDx = (target.active ? target.x : prePointerGoalX) - head.x;
  const pointerDy = (target.active ? target.y : prePointerGoalY) - head.y;
  const directPointerBearing =
    Math.hypot(pointerDx, pointerDy) > 1e-3 ? Math.atan2(pointerDy, pointerDx) : prev.headAngle;

  const standoffDist = (hasCardPerch ? 22 : 34) * scale * (1 - effectiveOrbitBlend);
  const approachFactor = clamp((distToGoal - standoffDist) / (190 * scale), 0, 1);

  const chaseSpeed =
    (88 * scale + Math.pow(approachFactor, 0.72) * 560 * scale) * (1 + dashFactor * 0.55);
  const orbitSpeed = Math.hypot(
    -Math.sin(orbitAngle) * orbitRadiusX * (hasCardPerch ? 1.48 : 1.78),
    Math.cos(orbitAngle) * orbitRadiusY * (hasCardPerch ? 1.48 : 1.78)
  );
  const desiredSpeed =
    (!target.active
      ? 95 * scale
      : orbitSpeed * effectiveOrbitBlend + chaseSpeed * (1 - effectiveOrbitBlend)) +
    diveIntensity * 340 * scale;

  const speed = prev.speed + (desiredSpeed - prev.speed) * clamp(dt * (8.5 + dashFactor * 5), 0, 1);

  const waveFreq = 3.2 + clamp(speed / (220 * scale), 0, 2.8) * 2.2 + dashFactor * 2.4;
  const wavePhase = prev.wavePhase + dt * waveFreq;

  const slitherWeave =
    Math.sin(wavePhase) * (0.14 + approachFactor * 0.24) * (1 - effectiveOrbitBlend * 0.65);
  const orbitalTangent = normalizeAngle(
    Math.atan2(Math.cos(orbitAngle) * orbitRadiusY, -Math.sin(orbitAngle) * orbitRadiusX)
  );
  const targetSteerAngle =
    effectiveOrbitBlend > 0.35
      ? lerpAngle(steerGoalBearing, orbitalTangent, effectiveOrbitBlend * 0.72)
      : steerGoalBearing;
  const desiredHeading = normalizeAngle(targetSteerAngle + slitherWeave);

  const angleDiff = normalizeAngle(desiredHeading - prev.headAngle);
  const maxTurnPerStep = (5.4 + approachFactor * 2.8 + dashFactor * 3.0) * dt;
  const clampedTurn = clamp(angleDiff, -maxTurnPerStep, maxTurnPerStep);
  const newHeadAngle = normalizeAngle(prev.headAngle + clampedTurn);

  const rawAngVel = clampedTurn / dt;
  const angularVelocity = prev.angularVelocity + (rawAngVel - prev.angularVelocity) * clamp(dt * 12, 0, 1);

  const stepDist = Math.min(speed * dt, Math.max(8 * scale * dt, distToGoal + effectiveOrbitBlend * 400));
  const scrollDragY = -scrollVel * dt * 0.16;
  const newHead: Vec2 = {
    x: clamp(head.x + Math.cos(newHeadAngle) * stepDist, -100, viewport.width + 100),
    y: clamp(head.y + Math.sin(newHeadAngle) * stepDist + scrollDragY * 0.4, -100, viewport.height + 100),
  };

  const chaseTargetZ =
    Math.sin(wavePhase * 0.65) * 42 * scale +
    clamp(approachFactor, 0, 1) * 32 * scale +
    diveIntensity * 52 * scale;
  const targetZ = orbitTargetZ * orbitBlend + chaseTargetZ * (1 - orbitBlend);
  const newHeadZ = headZPrev + (targetZ - headZPrev) * clamp(dt * 5.2, 0, 1);

  const nodes: Vec2[] = [newHead];
  const nodes3D: Vec3[] = [{ x: newHead.x, y: newHead.y, z: newHeadZ }];

  let prevLinkAngle = normalizeAngle(newHeadAngle + Math.PI);
  const maxBendPerSegment = 0.165;
  const lateralWaveAmp = (0.52 + approachFactor * 0.72 + dashFactor * 0.35) * scale;

  for (let i = 1; i < DRAGON_SEGMENT_COUNT; i++) {
    const leader = nodes[i - 1];
    const leader3D = nodes3D[i - 1];
    const current = prev.nodes[i] ?? { x: leader.x - segmentLength, y: leader.y };
    const current3D = prev.nodes3D[i] ?? { x: current.x, y: current.y, z: 0 };
    const t = i / (DRAGON_SEGMENT_COUNT - 1);

    const normalAngle = prevLinkAngle + Math.PI * 0.5;
    const envelope = Math.sin(t * Math.PI * 0.94);
    const wavePush = Math.sin(wavePhase - i * 0.34) * lateralWaveAmp * envelope * dt * 15.0;

    const pushedX = current.x + Math.cos(normalAngle) * wavePush;
    const pushedY = current.y + Math.sin(normalAngle) * wavePush + scrollDragY * t;

    let segAngle = Math.atan2(pushedY - leader.y, pushedX - leader.x);
    const bend = normalizeAngle(segAngle - prevLinkAngle);
    if (Math.abs(bend) > maxBendPerSegment) {
      segAngle = normalizeAngle(prevLinkAngle + clamp(bend, -maxBendPerSegment, maxBendPerSegment));
    }

    const pt2D = {
      x: leader.x + Math.cos(segAngle) * segmentLength,
      y: leader.y + Math.sin(segAngle) * segmentLength,
    };
    nodes.push(pt2D);

    const waveZ = Math.sin(wavePhase * 0.85 - i * 0.28) * 34 * scale * envelope;
    const followedZ = current3D.z + (leader3D.z + waveZ * dt * 6 - current3D.z) * clamp(dt * 9, 0, 1);
    nodes3D.push({
      x: pt2D.x,
      y: pt2D.y,
      z: clamp(followedZ, -170 * scale, 170 * scale),
    });

    prevLinkAngle = segAngle;
  }

  const neckForward = Math.atan2(nodes[0].y - nodes[3].y, nodes[0].x - nodes[3].x);
  const desiredFaceOffset = normalizeAngle(directPointerBearing - neckForward);
  const clampedFaceAngle = normalizeAngle(neckForward + clamp(desiredFaceOffset, -1.16, 1.16));
  const headTargetAngle = target.active ? clampedFaceAngle : newHeadAngle;
  const headRenderAngle = lerpAngle(prev.headRenderAngle, headTargetAngle, dt * (16.5 + dashFactor * 6));

  const cosAim = Math.cos(headRenderAngle);
  let dorsalFlip = prev.dorsalFlip;
  let flipHoldTimer = prev.flipHoldTimer;
  const wantedFlip: 1 | -1 = cosAim >= 0 ? 1 : -1;

  if (wantedFlip !== prev.dorsalFlip && Math.abs(cosAim) > 0.14) {
    flipHoldTimer += dt;
    if (flipHoldTimer > 0.045) {
      dorsalFlip = wantedFlip;
      flipHoldTimer = 0;
    }
  } else {
    flipHoldTimer = 0;
  }

  const targetRoll =
    clamp(-angularVelocity * (0.11 + dashFactor * 0.05), -0.78, 0.78) +
    orbitBlend * 0.38 * dorsalFlip +
    Math.sin(wavePhase * 0.9) * 0.12;
  const rollAngle = prev.rollAngle + (targetRoll - prev.rollAngle) * clamp(dt * 7.5, 0, 1);

  const targetFlex =
    clamp(-angularVelocity * 0.055, -0.45, 0.45) +
    Math.sin(wavePhase * 0.9) * 0.075 +
    diveIntensity * 0.22 * (scrollVel >= 0 ? 1 : -1);
  const accel = (targetFlex - prev.wingFlex) * 34 - prev.wingFlexVelocity * 6.0;
  const wingFlexVelocity = prev.wingFlexVelocity + accel * dt;
  const wingFlex = prev.wingFlex + wingFlexVelocity * dt;

  // Step & shed glowing crimson aura sparks drifting outward into the portfolio UI
  const embers: AuraEmber[] = [];
  for (const em of prev.embers) {
    const nextAge = em.ageSec + dt;
    if (nextAge < em.lifeSec) {
      embers.push({
        ...em,
        x: em.x + em.vx * dt,
        y: em.y + em.vy * dt - 18 * scale * dt,
        ageSec: nextAge,
      });
    }
  }

  let emberSpawnCarry = prev.emberSpawnCarry + dt * (14 + dashFactor * 26 + approachFactor * 10);
  let spawnSeed = Math.floor(elapsedSeconds * 1000) + nodes.length;
  while (emberSpawnCarry >= 1 && embers.length < 36) {
    emberSpawnCarry -= 1;
    spawnSeed = (spawnSeed * 1664525 + 1013904223) >>> 0;
    const u0 = (spawnSeed & 0xffff) / 65536;
    const nodeIdx = Math.min(DRAGON_SEGMENT_COUNT - 1, Math.floor(u0 * DRAGON_SEGMENT_COUNT));
    const emitter = nodes[nodeIdx];
    const spreadAng = ((spawnSeed >>> 16) / 65536) * Math.PI * 2;
    const driftSpeed = (32 + (u0 * 65 + dashFactor * 80)) * scale;
    embers.push({
      x: emitter.x + Math.cos(spreadAng) * 14 * scale,
      y: emitter.y + Math.sin(spreadAng) * 14 * scale,
      vx: Math.cos(spreadAng) * driftSpeed,
      vy: Math.sin(spreadAng) * driftSpeed,
      ageSec: 0,
      lifeSec: 0.9 + u0 * 1.1,
      size: (1.2 + u0 * 2.1) * scale,
    });
  }

  return {
    nodes,
    nodes3D,
    rollAngle,
    headAngle: newHeadAngle,
    headRenderAngle,
    dorsalFlip,
    flipHoldTimer,
    speed,
    angularVelocity,
    wavePhase,
    wingFlex,
    wingFlexVelocity,
    segmentLength,
    scale,
    idleTimeSec,
    orbitAngle,
    lastPointerX,
    lastPointerY,
    pulses,
    lastPulseSeq,
    dashTimerSec,
    highlightBoost,
    embers,
    emberSpawnCarry,
  };
}

/**
 * Muscular serpentine Eastern wyrm half-width along spine u in [0, 1].
 */
export function getSpineHalfWidth(u: number, scale: number): number {
  if (u <= 0.14) {
    const t = u / 0.14;
    return (5.4 - Math.sin(t * Math.PI) * 0.5 + t * 2.2) * scale;
  }
  if (u <= 0.45) {
    const t = (u - 0.14) / 0.31;
    const smooth = t * t * (3 - 2 * t);
    return (7.1 + smooth * 7.2) * scale;
  }
  if (u <= 0.78) {
    const t = (u - 0.45) / 0.33;
    return (14.3 - t * 6.8) * scale;
  }
  const t = clamp((u - 0.78) / 0.22, 0, 1);
  return Math.max(0, (1 - Math.pow(t, 0.85)) * 7.5 * scale);
}

/**
 * Preserved analytical silhouette outlines for compatibility and unit validation.
 */
export function computeSpineRibbonOutline(state: DragonState): SpineRibbonOutline {
  const { nodes, scale, wavePhase } = state;
  const count = nodes.length;
  const leftEdge: Vec2[] = [];
  const rightEdge: Vec2[] = [];

  for (let i = 0; i < count; i++) {
    const prevPt = nodes[Math.max(0, i - 1)];
    const nextPt = nodes[Math.min(count - 1, i + 1)];
    const tx = nextPt.x - prevPt.x;
    const ty = nextPt.y - prevPt.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const u = i / (count - 1);
    const hw = getSpineHalfWidth(u, scale);

    leftEdge.push({ x: nodes[i].x + nx * hw, y: nodes[i].y + ny * hw });
    rightEdge.push({ x: nodes[i].x - nx * hw, y: nodes[i].y - ny * hw });
  }

  const forkIdx = Math.min(DRAGON_FORK_INDEX, count - 3);
  const forkOrigin = nodes[forkIdx];
  const afterOrigin = nodes[forkIdx + 1];
  const baseAngle = Math.atan2(afterOrigin.y - forkOrigin.y, afterOrigin.x - forkOrigin.x);
  const tailRemaining = count - 1 - forkIdx;
  const forkLen = Math.max(5, Math.round(tailRemaining * 0.85));

  const forkCenters: Vec2[] = [];
  let cx = forkOrigin.x;
  let cy = forkOrigin.y;
  const step = state.segmentLength * 0.94;
  const forkSpreadSign = state.dorsalFlip;

  for (let j = 0; j < forkLen; j++) {
    const f = j / Math.max(1, forkLen - 1);
    const segAngle =
      baseAngle +
      forkSpreadSign * (0.28 - f * 0.14) +
      Math.sin(wavePhase - (forkIdx + j) * 0.34) * 0.06 * f;
    if (j === 0) {
      const sideShift = 2.4 * scale * forkSpreadSign;
      forkCenters.push({
        x: cx - Math.sin(baseAngle) * sideShift,
        y: cy + Math.cos(baseAngle) * sideShift,
      });
    } else {
      cx += Math.cos(segAngle) * step;
      cy += Math.sin(segAngle) * step;
      forkCenters.push({ x: cx, y: cy });
    }
  }

  const forkLeftEdge: Vec2[] = [];
  const forkRightEdge: Vec2[] = [];
  for (let j = 0; j < forkCenters.length; j++) {
    const pPrev = forkCenters[Math.max(0, j - 1)];
    const pNext = forkCenters[Math.min(forkCenters.length - 1, j + 1)];
    const tx = pNext.x - pPrev.x;
    const ty = pNext.y - pPrev.y;
    const len = Math.hypot(tx, ty) || 1;
    const nx = -ty / len;
    const ny = tx / len;

    const f = j / Math.max(1, forkCenters.length - 1);
    const hw = Math.max(0, (1 - Math.pow(f, 0.85)) * 3.8 * scale);
    forkLeftEdge.push({ x: forkCenters[j].x + nx * hw, y: forkCenters[j].y + ny * hw });
    forkRightEdge.push({ x: forkCenters[j].x - nx * hw, y: forkCenters[j].y - ny * hw });
  }

  return { leftEdge, rightEdge, forkTip: forkCenters, forkLeftEdge, forkRightEdge };
}

export function computeHeadGeometry(state: DragonState): HeadGeometryWorld {
  const { nodes, headRenderAngle, dorsalFlip, scale } = state;
  const origin = nodes[0];
  const cos = Math.cos(headRenderAngle);
  const sin = Math.sin(headRenderAngle);

  const toWorld = (lx: number, ly: number): Vec2 => {
    const scaledX = lx * scale;
    const scaledY = ly * scale * dorsalFlip;
    return {
      x: origin.x + scaledX * cos - scaledY * sin,
      y: origin.y + scaledX * sin + scaledY * cos,
    };
  };

  // Sculpted fierce Eastern wyrm crown, roaring jaws & sharp snout horn
  const localOuter: Array<[number, number]> = [
    [-4, -6],
    [-26, -24], // swept primary ivory antler
    [-10, -14],
    [-16, -20], // secondary mane plume horn
    [2, -12],
    [20, -11], // fierce brow crest
    [42, -5.5], // upper nasal ridge
    [49, -10.5], // sharp nose horn spike
    [54, -2.5], // upper jaw tip
    [36, 0.8], // snarling open mouth roof
    [49, 7.2], // lower jaw fang tip
    [30, 9.8], // angular jaw chin
    [12, 13.5], // swept cheek/beard tuft
    [18, 7.5],
    [-4, 6.5],
  ];

  const localEye: Array<[number, number]> = [
    [18, -6.5],
    [30, -4.5],
    [24, -1.8],
    [19, -3.5],
  ];

  return {
    outerContour: localOuter.map(([x, y]) => toWorld(x, y)),
    eyeCutout: localEye.map(([x, y]) => toWorld(x, y)),
  };
}

export function computeNeckSpines(state: DragonState): Array<[Vec2, Vec2, Vec2]> {
  const { nodes, dorsalFlip, scale } = state;
  const spikes: Array<[Vec2, Vec2, Vec2]> = [];
  const spineIndices = [2, 4, 6, 8];

  for (let k = 0; k < spineIndices.length; k++) {
    const idx = spineIndices[k];
    if (idx + 1 >= nodes.length) break;
    const pCurr = nodes[idx];
    const pPrev = nodes[idx - 1];
    const pNext = nodes[idx + 1];

    const fx = pPrev.x - pNext.x;
    const fy = pPrev.y - pNext.y;
    const fl = Math.hypot(fx, fy) || 1;
    const ux = fx / fl;
    const uy = fy / fl;

    const side = -dorsalFlip;
    const dx = -uy * side;
    const dy = ux * side;

    const u = idx / (nodes.length - 1);
    const dorsalOffset = Math.max(3.0, getSpineHalfWidth(u, scale) * 0.9);
    const spikeHeight = (12.0 - k * 1.1) * scale;
    const baseHalf = (4.6 - k * 0.3) * scale;

    const baseCenterX = pCurr.x + dx * dorsalOffset;
    const baseCenterY = pCurr.y + dy * dorsalOffset;

    spikes.push([
      { x: baseCenterX + ux * baseHalf, y: baseCenterY + uy * baseHalf },
      {
        x: baseCenterX - ux * (spikeHeight * 1.45) + dx * spikeHeight,
        y: baseCenterY - uy * (spikeHeight * 1.45) + dy * spikeHeight,
      },
      { x: baseCenterX - ux * baseHalf, y: baseCenterY - uy * baseHalf },
    ]);
  }

  return spikes;
}

export function computeWingBlades(state: DragonState): {
  shoulderStrut: Vec2[];
  blades: WingBladeShape[];
} {
  // Keeps structural helper parity: maps upper feathered mane crests sweeping backward
  const { nodes, dorsalFlip, scale, wingFlex } = state;
  const sIdx = Math.min(DRAGON_SHOULDER_INDEX, nodes.length - 4);
  const pShoulder = nodes[sIdx];
  const pAhead = nodes[Math.max(0, sIdx - 3)];
  const pBehind = nodes[sIdx + 3];

  const neckAngle = Math.atan2(pAhead.y - pBehind.y, pAhead.x - pBehind.x);
  const horizonAim = dorsalFlip === 1 ? 0 : Math.PI;
  const wingAxisAngle = lerpAngle(neckAngle, horizonAim, 0.35);
  const side = -dorsalFlip;

  const rootAnchor: Vec2 = {
    x: pShoulder.x - Math.sin(neckAngle) * side * 6 * scale,
    y: pShoulder.y + Math.cos(neckAngle) * side * 6 * scale,
  };
  const wingPeak: Vec2 = {
    x: rootAnchor.x + Math.cos(wingAxisAngle + side * 1.8) * 28 * scale,
    y: rootAnchor.y + Math.sin(wingAxisAngle + side * 1.8) * 28 * scale,
  };

  const blades: WingBladeShape[] = [0.95, 0.6, 0.25].map((t, idx) => {
    const rootTop = {
      x: rootAnchor.x + (wingPeak.x - rootAnchor.x) * t,
      y: rootAnchor.y + (wingPeak.y - rootAnchor.y) * t,
    };
    const rootBottom = {
      x: rootAnchor.x + (wingPeak.x - rootAnchor.x) * Math.max(0, t - 0.22),
      y: rootAnchor.y + (wingPeak.y - rootAnchor.y) * Math.max(0, t - 0.22),
    };
    const dir = normalizeAngle(wingAxisAngle + side * (Math.PI * (0.85 + idx * 0.08)) + wingFlex * 0.2);
    const len = (65 - idx * 8) * scale;
    const tip = { x: rootTop.x + Math.cos(dir) * len, y: rootTop.y + Math.sin(dir) * len };
    return {
      rootTop,
      rootBottom,
      ctrlTop: { x: (rootTop.x + tip.x) * 0.5, y: (rootTop.y + tip.y) * 0.5 },
      ctrlBottom: { x: (rootBottom.x + tip.x) * 0.5, y: (rootBottom.y + tip.y) * 0.5 },
      tip,
    };
  });

  return { shoulderStrut: [pAhead, rootAnchor, wingPeak, pBehind], blades };
}

/**
 * Generates dark ink tendrils edged in fiery crimson swirling off the dragon's flanks
 * out across the negative space behind portfolio panels.
 */
export function computeAuraTendrils(
  state: DragonState,
  elapsedSec: number
): AuraTendrilRibbon[] {
  const { nodes3D, scale, wavePhase, highlightBoost } = state;
  const anchors = [
    { idx: 4, dirSign: -1, baseAng: -0.95, len: 165, curl: 1.35 },
    { idx: 9, dirSign: 1, baseAng: 0.75, len: 185, curl: -1.45 },
    { idx: 15, dirSign: -1, baseAng: -0.65, len: 210, curl: 1.55 },
    { idx: 21, dirSign: 1, baseAng: 0.55, len: 195, curl: -1.35 },
    { idx: 27, dirSign: -1, baseAng: -0.45, len: 175, curl: 1.25 },
    { idx: 33, dirSign: 1, baseAng: 0.30, len: 150, curl: -1.10 },
  ];

  const tendrils: AuraTendrilRibbon[] = [];

  for (let a = 0; a < anchors.length; a++) {
    const spec = anchors[a];
    const idx = Math.min(nodes3D.length - 2, spec.idx);
    const p = nodes3D[idx];
    const pPrev = nodes3D[Math.max(0, idx - 1)];
    const segAng = Math.atan2(p.y - pPrev.y, p.x - pPrev.x);

    const sway = Math.sin(wavePhase * 0.65 + elapsedSec * 1.4 + a * 1.1) * 0.34;
    const startAng = normalizeAngle(segAng + spec.baseAng + sway);
    const len = spec.len * scale * (1 + highlightBoost * 0.22);

    const p0: Vec2 = { x: p.x, y: p.y };
    const pMid: Vec2 = {
      x: p.x + Math.cos(startAng) * len * 0.48,
      y: p.y + Math.sin(startAng) * len * 0.48,
    };
    const endAng = normalizeAngle(startAng + spec.curl * 0.85 + sway * 0.6);
    const pEnd: Vec2 = {
      x: pMid.x + Math.cos(endAng) * len * 0.65,
      y: pMid.y + Math.sin(endAng) * len * 0.65,
    };

    const thick = (15 + (a % 2) * 5) * scale;
    const normAng = startAng + spec.dirSign * Math.PI * 0.5;
    const side0: Vec2 = { x: p0.x + Math.cos(normAng) * thick, y: p0.y + Math.sin(normAng) * thick };
    const sideMid: Vec2 = {
      x: pMid.x + Math.cos(normAng + spec.curl * 0.4) * thick * 0.55,
      y: pMid.y + Math.sin(normAng + spec.curl * 0.4) * thick * 0.55,
    };

    tendrils.push({
      pts: [p0, pMid, pEnd],
      ctrl: [pMid],
      sidePts: [side0, sideMid],
      avgZ: p.z + (a % 2 === 0 ? -18 : 14) * scale,
      widthScale: scale,
    });
  }

  return tendrils;
}

/**
 * Generates the Z-sorted 3D faceted Feathered White Eastern Wyrm mesh:
 * gleaming alabaster layered flame-plume spines & flanks, snarling horned skull,
 * fiery glowing crimson eyes, and tapering plumed serpentine tail.
 */
export function computeProjectedDragonFacets(
  state: DragonState,
  viewport: ViewportSize
): ProjectedFacet3D[] {
  const { nodes3D, scale, dorsalFlip, headRenderAngle, rollAngle, wavePhase } = state;
  const cx = viewport.width * 0.5;
  const cy = viewport.height * 0.5;
  const focalLength = 980;

  // Dramatic lunar / crimson rim lighting illuminating white plume layers
  const lightDir = normalize3({ x: -0.32, y: -0.74, z: 0.59 });
  const halfVec = normalize3(add3(lightDir, { x: 0, y: 0, z: 1 }));

  const project = (p: Vec3): Vec2 => {
    const persp = focalLength / Math.max(260, focalLength - p.z);
    return {
      x: cx + (p.x - cx) * persp,
      y: cy + (p.y - cy) * persp,
    };
  };

  const facets: ProjectedFacet3D[] = [];

  const pushTri = (
    a: Vec3,
    b: Vec3,
    c: Vec3,
    doubleSided = true,
    boost = 0,
    tone: FacetTone = 'ivory',
    zBias = 0
  ) => {
    const rawNormal = normalize3(cross3(sub3(b, a), sub3(c, a)));
    const avgZ = (a.z + b.z + c.z) / 3 + zBias;
    const normal = doubleSided && rawNormal.z < 0 ? mul3(rawNormal, -1) : rawNormal;

    const ndotl = clamp(dot3(normal, lightDir), 0, 1);
    const specular = Math.pow(clamp(dot3(normal, halfVec), 0, 1), 16) * 0.32;
    const fresnel = Math.pow(1 - clamp(Math.abs(normal.z), 0, 1), 1.6) * 0.25;
    const depthCue = clamp((avgZ + 170 * scale) / (340 * scale), 0, 1) * 0.14;
    const shade = clamp(0.40 + ndotl * 0.42 + specular + fresnel + depthCue + boost, 0.28, 1);

    facets.push({
      pts: [project(a), project(b), project(c)],
      avgZ,
      shade,
      tone,
    });
  };

  const pushQuad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, boost = 0, tone: FacetTone = 'ivory') => {
    pushTri(a, b, c, true, boost, tone);
    pushTri(a, c, d, true, boost, tone);
  };

  const count = nodes3D.length;
  const rings: Array<{
    pos: Vec3;
    tang: Vec3;
    dorsalAxis: Vec3;
    sideAxis: Vec3;
    dorsal: Vec3;
    belly: Vec3;
    right: Vec3;
    left: Vec3;
    hw: number;
  }> = [];
  const side = -dorsalFlip;

  for (let i = 0; i < count; i++) {
    const pPrev = nodes3D[Math.max(0, i - 1)];
    const pNext = nodes3D[Math.min(count - 1, i + 1)];
    const tang = normalize3(sub3(pPrev, pNext));

    const u = i / (count - 1);
    const roll = rollAngle * (1 - u * 0.65);

    const flatDorsal = normalize3({ x: -tang.y * side, y: tang.x * side, z: 0 });
    const binormal = normalize3(cross3(tang, flatDorsal));
    const dorsalAxis = normalize3(
      add3(mul3(flatDorsal, Math.cos(roll)), mul3(binormal, Math.sin(roll)))
    );
    const sideAxis = normalize3(cross3(tang, dorsalAxis));

    const hw = getSpineHalfWidth(u, scale);
    const flankW = hw * 0.88;
    const p = nodes3D[i];

    rings.push({
      pos: p,
      tang,
      dorsalAxis,
      sideAxis,
      dorsal: add3(p, mul3(dorsalAxis, hw * 1.05)),
      belly: sub3(p, mul3(dorsalAxis, hw * 0.92)),
      right: add3(p, mul3(sideAxis, flankW)),
      left: sub3(p, mul3(sideAxis, flankW)),
      hw,
    });
  }

  // 1. Sculpted 3D White Serpent Core
  for (let i = 0; i < count - 1; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    pushQuad(r0.dorsal, r1.dorsal, r1.right, r0.right, 0.14);
    pushQuad(r0.left, r1.left, r1.dorsal, r0.dorsal, 0.12);
    pushQuad(r0.right, r1.right, r1.belly, r0.belly, -0.10);
    pushQuad(r0.belly, r1.belly, r1.left, r0.left, -0.12);
  }

  // 2. Signature White Feathered / Furred Flame Plume Tufts radiating down ENTIRE S-body
  // Mirrors the jagged white mane blades enveloping the chest, back & tail in the artwork
  for (let i = 2; i < count - 1; i++) {
    const u = i / (count - 1);
    const r = rings[i];
    const envelope = Math.sin(u * Math.PI * 0.96);
    const tuftFlutter = Math.sin(wavePhase - i * 0.45) * 0.16;

    // Dorsal cascading white fur plumes
    const dLen = (16 + envelope * 20) * scale * (1 - u * 0.32);
    const dBaseSpread = Math.max(2.5, r.hw * 0.55);
    const dRoot = add3(r.dorsal, mul3(r.tang, 2 * scale));
    const dFront = add3(dRoot, mul3(r.tang, dBaseSpread));
    const dBack = sub3(dRoot, mul3(r.tang, dBaseSpread * 0.85));
    const dSideL = add3(dRoot, mul3(r.sideAxis, r.hw * 0.42));
    const dSideR = sub3(dRoot, mul3(r.sideAxis, r.hw * 0.42));
    const dTip = add3(
      sub3(dRoot, mul3(r.tang, dLen * (1.1 + tuftFlutter * 0.25))),
      mul3(r.dorsalAxis, dLen * 0.85)
    );

    pushTri(dFront, dTip, dSideL, true, 0.20);
    pushTri(dFront, dSideR, dTip, true, 0.10);
    pushTri(dSideL, dTip, dBack, true, 0.12);
    pushTri(dBack, dTip, dSideR, true, -0.02);

    // Flank/ventral jagged white tufts (giving lush dragon plumage around S-bends!)
    if (i >= 4 && i % 2 === 0) {
      const fSideSign = i % 4 === 0 ? 1 : -1;
      const fLen = (14 + envelope * 19) * scale * (1 - u * 0.28);
      const fRoot = i % 4 === 0 ? r.left : r.right;
      const fOut = add3(mul3(r.sideAxis, fSideSign * 0.55), mul3(r.dorsalAxis, -0.58));
      const fTip = add3(sub3(fRoot, mul3(r.tang, fLen * 1.15)), mul3(fOut, fLen * 0.82));
      const fA = add3(fRoot, mul3(r.tang, r.hw * 0.48));
      const fB = sub3(fRoot, mul3(r.tang, r.hw * 0.45));
      const fC = add3(fRoot, mul3(r.dorsalAxis, r.hw * 0.38));

      pushTri(fA, fTip, fC, true, 0.16);
      pushTri(fC, fTip, fB, true, 0.05);
    }
  }

  // 3. Exploding Plumed Serpentine Tail Fin (split multi-frond tail sweep)
  const tailBase = rings[count - 5];
  const tailTip = nodes3D[count - 1];
  const tailDir = normalize3(sub3(tailTip, tailBase.pos));
  for (let f = -2; f <= 2; f++) {
    const spreadAng = f * 0.22 + Math.sin(wavePhase * 0.9 + f) * 0.08;
    const plumeLen = (48 - Math.abs(f) * 9) * scale;
    const tAnchor = tailBase.pos;
    const pDir = {
      x: tailDir.x * Math.cos(spreadAng) - tailDir.y * Math.sin(spreadAng),
      y: tailDir.x * Math.sin(spreadAng) + tailDir.y * Math.cos(spreadAng),
      z: tailDir.z + f * 0.14,
    };
    const frondTip = add3(tAnchor, mul3(normalize3(pDir), plumeLen));
    const fSide = add3(tAnchor, mul3(tailBase.sideAxis, 3.2 * scale));
    const fDor = add3(tAnchor, mul3(tailBase.dorsalAxis, 3.6 * scale));
    pushTri(fDor, frondTip, fSide, true, 0.22 - Math.abs(f) * 0.04);
    pushTri(fSide, frondTip, tailBase.belly, true, 0.06);
  }

  // 4. Sculpted Fierce White Wyrm Head + Twin Ivory Horns + Snarling Jaw + Glowing Crimson Eye
  const origin3 = nodes3D[0];
  const cosH = Math.cos(headRenderAngle);
  const sinH = Math.sin(headRenderAngle);
  const headBank = rollAngle * 0.82;
  const cosR = Math.cos(headBank);
  const sinR = Math.sin(headBank);

  const hWorld = (lx: number, ly: number, lz: number): Vec3 => {
    const sx = lx * scale;
    const sy = ly * scale * dorsalFlip;
    const sz = lz * scale;
    const ry = sy * cosR - sz * sinR;
    const rz = sy * sinR + sz * cosR;
    return {
      x: origin3.x + sx * cosH - ry * sinH,
      y: origin3.y + sx * sinH + ry * cosH,
      z: origin3.z + rz,
    };
  };

  // Sculpted Skull Frame
  const neckT = hWorld(-4, -6, 0);
  const neckB = hWorld(-4, 6.2, 0);
  const neckL = hWorld(-4, 0, 5.5);
  const neckR = hWorld(-4, 0, -5.5);

  const browPeak = hWorld(20, -11.5, 0);
  const cheekL = hWorld(14, -2, 8.2);
  const cheekR = hWorld(14, -2, -8.2);

  // Swept-back fierce twin antler crown horns + feathered mane spurs
  const antlerMainL = hWorld(-30, -28, 7.5);
  const antlerMainR = hWorld(-30, -28, -7.5);
  const antlerSpurL = hWorld(-18, -21, 10.5);
  const antlerSpurR = hWorld(-18, -21, -10.5);
  const crestMid = hWorld(2, -13, 0);

  // Mane flare plumes behind cheek
  const cheekPlumeL = hWorld(-16, 4, 11);
  const cheekPlumeR = hWorld(-16, 4, -11);

  // Upper snarling muzzle & upturned dragon nose horn
  const snoutTop = hWorld(42, -5.8, 0);
  const noseHorn = hWorld(50, -11.8, 0);
  const upperSnoutL = hWorld(45, -1.5, 4.2);
  const upperSnoutR = hWorld(45, -1.5, -4.2);
  const upperTip = hWorld(55.5, -2.5, 0);
  const mouthRoof = hWorld(32, 0.8, 0);

  // Roaring open lower jaw + sharp fang tip + chin beard spikes
  const jawHinge = hWorld(14, 5.5, 0);
  const lowerJawL = hWorld(32, 7.2, 3.6);
  const lowerJawR = hWorld(32, 7.2, -3.6);
  const lowerTip = hWorld(49.5, 8.2, 0);
  const chinSpike1 = hWorld(22, 13.5, 2.2);
  const chinSpike2 = hWorld(6, 15.2, 0);

  // Cranium + cheek planes
  pushTri(neckT, neckL, cheekL, true, 0.14);
  pushTri(neckT, cheekL, browPeak, true, 0.20);
  pushTri(neckT, browPeak, cheekR, true, 0.08);
  pushTri(neckT, cheekR, neckR, true, -0.04);

  // Primary & secondary swept ivory horns
  pushTri(crestMid, antlerMainL, cheekL, true, 0.25);
  pushTri(crestMid, cheekR, antlerMainR, true, 0.14);
  pushTri(browPeak, antlerSpurL, cheekL, true, 0.22);
  pushTri(browPeak, cheekR, antlerSpurR, true, 0.10);

  // Sweeping cheek plume flare
  pushTri(cheekL, cheekPlumeL, neckL, true, 0.18);
  pushTri(cheekR, neckR, cheekPlumeR, true, 0.05);

  // Snout ridge & nose horn
  pushQuad(browPeak, snoutTop, upperSnoutL, cheekL, 0.22);
  pushQuad(browPeak, cheekR, upperSnoutR, snoutTop, 0.08);
  pushTri(snoutTop, noseHorn, upperTip, true, 0.26);
  pushTri(snoutTop, upperTip, upperSnoutL, true, 0.18);
  pushTri(snoutTop, upperSnoutR, upperTip, true, 0.06);

  // Snarling dark roaring mouth cavity (deep contrasting obsidian recess between jaws!)
  pushTri(jawHinge, mouthRoof, lowerTip, true, 0, 'mouthInterior', -0.4);
  pushTri(mouthRoof, upperTip, lowerTip, true, 0, 'mouthInterior', -0.4);

  // Open lower mandible & spiky white chin beard
  pushQuad(cheekL, upperSnoutL, mouthRoof, jawHinge, 0.04);
  pushQuad(cheekR, jawHinge, mouthRoof, upperSnoutR, -0.06);
  pushTri(jawHinge, lowerJawL, lowerTip, true, 0.14);
  pushTri(jawHinge, lowerTip, lowerJawR, true, 0.02);
  pushTri(neckL, chinSpike1, lowerJawL, true, 0.16);
  pushTri(neckL, chinSpike2, chinSpike1, true, 0.12);
  pushTri(neckB, neckR, chinSpike2, true, -0.02);

  // Fierce glowing CRIMSON-RED PREDATORY EYES on visible skull cheeks
  const addCrimsonEye = (zSide: number) => {
    const e0 = hWorld(18.5, -6.4, zSide);
    const e1 = hWorld(31.5, -4.4, zSide * 0.78);
    const e2 = hWorld(24.5, -1.6, zSide * 0.90);
    const e3 = hWorld(19.0, -3.6, zSide);
    const avgZ = (e0.z + e1.z + e2.z + e3.z) / 4;
    if (zSide * Math.cos(headBank) >= -0.35 || avgZ >= origin3.z) {
      facets.push({
        pts: [project(e0), project(e1), project(e2), project(e3)],
        avgZ: avgZ + 1.2,
        shade: 1,
        tone: 'crimsonEye',
        isRecessedEye: true,
      });
    }
  };
  addCrimsonEye(7.4);
  addCrimsonEye(-7.4);

  facets.sort((a, b) => a.avgZ - b.avgZ);
  return facets;
}
