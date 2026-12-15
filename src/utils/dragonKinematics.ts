/**
 * Procedural 3D volumetric kinematics, crimson breath-charge physics, and
 * feathered white Eastern wyrm geometry engine.
 *
 * Models cursor pursuit with rapid predator reflexes, 1.35s idle 360-degree 3D orbits,
 * click sonar dash ripples, hold-to-charge / double-click Crimson Breath blasts,
 * hover-card perimeter perching, scroll-velocity vertical dives, eye-glint light trails,
 * and depth-sorted 3D wyrm & crimson aura geometry.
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

export interface BreathParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageSec: number;
  lifeSec: number;
  size: number;
  heat: number; // 0 (deep black-crimson smoke) -> 1 (white-hot crimson core)
}

export interface DragonTarget {
  x: number;
  y: number;
  active: boolean;
  hoverBox?: HoverBoxRect | null;
  scrollVelocityY?: number;
  pulseOrigin?: { x: number; y: number; seq: number } | null;
  charging?: boolean;
  breathBurstSeq?: number;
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
  chargeLevel: number; // 0..1 while user holds pointer
  jawOpen: number; // 0..1 dynamic roaring jaw opening
  breathParticles: BreathParticle[];
  lastBreathSeq: number;
  breathStreamSec: number;
  eyeTrail: Vec2[];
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
  forkTip?: Vec2;
  forkCtrl?: Vec2;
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
  const rawSeg = minDim * 0.0118;
  const segmentLength = clamp(rawSeg, 6.0, 10.8);
  const scale = segmentLength / 9.8;
  return { segmentLength, scale };
}

/**
 * Generates an initial sculpted S-coil matching the iconic upright feathered white wyrm.
 */
export function createInitialDragonState(viewport: ViewportSize): DragonState {
  const { segmentLength, scale } = computeDragonDimensions(viewport);

  const headX = viewport.width * (viewport.width >= 1024 ? 0.56 : 0.62);
  const headY = viewport.height * (viewport.width >= 1024 ? 0.30 : 0.25);

  const nodes: Vec2[] = [];
  const nodes3D: Vec3[] = [];
  for (let i = 0; i < DRAGON_SEGMENT_COUNT; i++) {
    const t = i / (DRAGON_SEGMENT_COUNT - 1);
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
    chargeLevel: 0,
    jawOpen: 0.38,
    breathParticles: [],
    lastBreathSeq: 0,
    breathStreamSec: 0,
    eyeTrail: [],
  };
}

/**
 * Advances wyrm kinematics, click sonar dash, breath-charge energy blasts,
 * hover-card perimeter perching, scroll-velocity dives, and 1.35s idle 3D orbits.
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

  // Sonar ripples & click dash reflexes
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

  // Hold-to-charge & Double-Click / Spacebar Crimson Dragon Breath
  const isCharging = Boolean(target.charging);
  const nextCharge = isCharging
    ? clamp(prev.chargeLevel + dt * 1.45, 0, 1)
    : Math.max(0, prev.chargeLevel - dt * 2.6);

  const hasNewBreathBurst = Boolean(
    target.breathBurstSeq && target.breathBurstSeq !== prev.lastBreathSeq
  );
  const lastBreathSeq = target.breathBurstSeq ?? prev.lastBreathSeq;
  const releasedStrongCharge = !isCharging && prev.chargeLevel >= 0.32;
  const breathStreamSec =
    hasNewBreathBurst || releasedStrongCharge
      ? 0.55
      : Math.max(0, prev.breathStreamSec - dt);

  const highlightBoost = clamp(
    hasNewPulse || hasNewBreathBurst
      ? 1
      : isCharging
        ? Math.max(prev.highlightBoost, 0.35 + nextCharge * 0.65)
        : prev.highlightBoost - dt * 1.75,
    0,
    1
  );

  // Cursor stillness check for 1.35s idle 360-degree orbital circling
  const pointerMovedDist = target.active
    ? Math.hypot(target.x - prev.lastPointerX, target.y - prev.lastPointerY)
    : 0;
  const idleTimeSec = !target.active
    ? 0
    : hasNewPulse || isCharging || hasNewBreathBurst || pointerMovedDist > 3.5
      ? 0
      : prev.idleTimeSec + dt;

  const lastPointerX = target.active && pointerMovedDist > 3.5 ? target.x : prev.lastPointerX;
  const lastPointerY = target.active && pointerMovedDist > 3.5 ? target.y : prev.lastPointerY;

  const isOrbiting = target.active && idleTimeSec >= IDLE_ORBIT_DELAY_SEC;
  const orbitBlend = isOrbiting ? clamp((idleTimeSec - IDLE_ORBIT_DELAY_SEC) / 0.45, 0, 1) : 0;

  const box = target.hoverBox;
  const hasCardPerch = Boolean(box && target.active);
  const perchCenterX = box ? (box.left + box.right) * 0.5 : target.x;
  const perchCenterY = box ? (box.top + box.bottom) * 0.5 : target.y;

  const orbitCenterX = hasCardPerch ? perchCenterX : target.x;
  const orbitCenterY = hasCardPerch ? perchCenterY : target.y;

  const baseOrbitRx = clamp(132 * scale, 78, 165);
  const baseOrbitRy = clamp(96 * scale, 56, 120);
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

  const poiseDist = 36 * scale;
  const pointerApproachAngle = Math.atan2(head.y - target.y, head.x - target.x);
  const poiseX = clamp(target.x + Math.cos(pointerApproachAngle) * poiseDist, 40, viewport.width - 40);
  const poiseY = clamp(target.y + Math.sin(pointerApproachAngle) * poiseDist, 50, viewport.height - 50);

  const directApproachGoalX = hasCardPerch && dashTimerSec <= 0.05 ? perchPointX : poiseX;
  const directApproachGoalY = hasCardPerch && dashTimerSec <= 0.05 ? perchPointY : poiseY;

  const startOrbitRx = poiseDist;
  const startOrbitRy = poiseDist;
  const smoothOrbitRx = startOrbitRx + (orbitRadiusX - startOrbitRx) * orbitBlend;
  const smoothOrbitRy = startOrbitRy + (orbitRadiusY - startOrbitRy) * orbitBlend;
  const entryLeadAngle = isOrbiting ? normalizeAngle(orbitAngle + (1 - orbitBlend) * 0.42) : orbitAngle;
  const orbitGoalX = clamp(orbitCenterX + Math.cos(entryLeadAngle) * smoothOrbitRx, 40, viewport.width - 40);
  const orbitGoalY = clamp(orbitCenterY + Math.sin(entryLeadAngle) * smoothOrbitRy, 50, viewport.height - 50);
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

  const approachFactor = clamp(distToGoal / (195 * scale), 0, 1);
  const poiseGlide = clamp(distToGoal / (26 * scale), 0.12, 1);

  const chaseSpeed =
    (88 * scale * poiseGlide + Math.pow(approachFactor, 0.72) * 560 * scale) * (1 + dashFactor * 0.55);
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
    effectiveOrbitBlend > 0.05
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
  const clampedFaceAngle = normalizeAngle(neckForward + clamp(desiredFaceOffset, -1.36, 1.36));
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

  // Dynamic roaring jaw opening (expands on breath charge, blast, and high-speed strikes)
  const targetJaw = clamp(
    0.34 + nextCharge * 0.56 + (breathStreamSec > 0 ? 0.62 : 0) + dashFactor * 0.32 + approachFactor * 0.14,
    0.25,
    1.0
  );
  const jawOpen = prev.jawOpen + (targetJaw - prev.jawOpen) * clamp(dt * 11, 0, 1);

  // Track glowing crimson eye-glint ribbon trail
  const eyeWorldX =
    newHead.x + Math.cos(headRenderAngle) * 23 * scale - Math.sin(headRenderAngle) * (-4 * dorsalFlip * scale);
  const eyeWorldY =
    newHead.y + Math.sin(headRenderAngle) * 23 * scale + Math.cos(headRenderAngle) * (-4 * dorsalFlip * scale);
  const eyeTrail = [{ x: eyeWorldX, y: eyeWorldY }, ...prev.eyeTrail].slice(0, 10);

  // Ambient crimson embers + breath flame burst particles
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

  let emberSpawnCarry =
    prev.emberSpawnCarry + dt * (16 + dashFactor * 28 + approachFactor * 12 + nextCharge * 18);
  let spawnSeed = Math.floor(elapsedSeconds * 1000) + nodes.length;
  while (emberSpawnCarry >= 1 && embers.length < 44) {
    emberSpawnCarry -= 1;
    spawnSeed = (spawnSeed * 1664525 + 1013904223) >>> 0;
    const u0 = (spawnSeed & 0xffff) / 65536;
    const nodeIdx = Math.min(DRAGON_SEGMENT_COUNT - 1, Math.floor(u0 * DRAGON_SEGMENT_COUNT));
    const emitter = nodes[nodeIdx];
    const spreadAng = ((spawnSeed >>> 16) / 65536) * Math.PI * 2;
    const driftSpeed = (34 + (u0 * 72 + dashFactor * 85)) * scale;
    embers.push({
      x: emitter.x + Math.cos(spreadAng) * 16 * scale,
      y: emitter.y + Math.sin(spreadAng) * 16 * scale,
      vx: Math.cos(spreadAng) * driftSpeed,
      vy: Math.sin(spreadAng) * driftSpeed,
      ageSec: 0,
      lifeSec: 0.9 + u0 * 1.15,
      size: (1.2 + u0 * 2.2) * scale,
    });
  }

  // Step & emit roaring Crimson Dragon Breath stream particles
  const breathParticles: BreathParticle[] = [];
  for (const bp of prev.breathParticles) {
    const nextAge = bp.ageSec + dt;
    if (nextAge < bp.lifeSec) {
      const turb = Math.sin(elapsedSeconds * 14 + bp.ageSec * 12) * 38 * scale * dt;
      breathParticles.push({
        ...bp,
        x: bp.x + bp.vx * dt,
        y: bp.y + bp.vy * dt + turb,
        vx: bp.vx * Math.exp(-dt * 1.4),
        vy: bp.vy * Math.exp(-dt * 1.4),
        ageSec: nextAge,
      });
    }
  }

  if (breathStreamSec > 0) {
    const snoutOriginX = newHead.x + Math.cos(headRenderAngle) * 52 * scale;
    const snoutOriginY = newHead.y + Math.sin(headRenderAngle) * 52 * scale;
    const emitCount = hasNewBreathBurst || releasedStrongCharge ? 18 : 4;
    for (let k = 0; k < emitCount && breathParticles.length < 72; k++) {
      spawnSeed = (spawnSeed * 1664525 + 1013904223) >>> 0;
      const u1 = (spawnSeed & 0xffff) / 65536;
      const u2 = ((spawnSeed >>> 16) & 0xffff) / 65536;
      const cone = (u1 - 0.5) * 0.44;
      const shotSpeed = (390 + u2 * 340) * scale;
      const ang = headRenderAngle + cone;
      breathParticles.push({
        x: snoutOriginX,
        y: snoutOriginY,
        vx: Math.cos(ang) * shotSpeed,
        vy: Math.sin(ang) * shotSpeed,
        ageSec: 0,
        lifeSec: 0.38 + u2 * 0.36,
        size: (3.2 + u1 * 7.5) * scale,
        heat: 0.5 + u2 * 0.5,
      });
    }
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
    chargeLevel: nextCharge,
    jawOpen,
    breathParticles,
    lastBreathSeq,
    breathStreamSec,
    eyeTrail,
  };
}

/**
 * Rich muscular serpentine spine profile matching the iconic coiled Eastern wyrm.
 */
export function getSpineHalfWidth(u: number, scale: number): number {
  if (u <= 0.14) {
    const t = u / 0.14;
    return (6.2 - Math.sin(t * Math.PI) * 0.5 + t * 2.8) * scale;
  }
  if (u <= 0.46) {
    const t = (u - 0.14) / 0.32;
    const smooth = t * t * (3 - 2 * t);
    return (8.5 + smooth * 8.2) * scale;
  }
  if (u <= 0.80) {
    const t = (u - 0.46) / 0.34;
    return (16.7 - t * 8.4) * scale;
  }
  const t = clamp((u - 0.80) / 0.20, 0, 1);
  return Math.max(0, (1 - Math.pow(t, 0.85)) * 8.3 * scale);
}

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
    const hw = Math.max(0, (1 - Math.pow(f, 0.85)) * 4.0 * scale);
    forkLeftEdge.push({ x: forkCenters[j].x + nx * hw, y: forkCenters[j].y + ny * hw });
    forkRightEdge.push({ x: forkCenters[j].x - nx * hw, y: forkCenters[j].y - ny * hw });
  }

  return { leftEdge, rightEdge, forkTip: forkCenters, forkLeftEdge, forkRightEdge };
}

export function computeHeadGeometry(state: DragonState): HeadGeometryWorld {
  const { nodes, headRenderAngle, dorsalFlip, scale, jawOpen } = state;
  const origin = nodes[0];
  const cos = Math.cos(headRenderAngle);
  const sin = Math.sin(headRenderAngle);
  const jawDrop = jawOpen * 5.2;

  const toWorld = (lx: number, ly: number): Vec2 => {
    const scaledX = lx * scale;
    const scaledY = ly * scale * dorsalFlip;
    return {
      x: origin.x + scaledX * cos - scaledY * sin,
      y: origin.y + scaledX * sin + scaledY * cos,
    };
  };

  const localOuter: Array<[number, number]> = [
    [-4, -6],
    [-28, -26],
    [-11, -15],
    [-18, -22],
    [2, -13],
    [20, -12],
    [43, -6],
    [51, -11.5],
    [56, -2.5],
    [35, 1.0],
    [49, 5.5 + jawDrop],
    [29, 8.2 + jawDrop * 0.7],
    [12, 13.5],
    [18, 7.5],
    [-4, 6.5],
  ];

  const localEye: Array<[number, number]> = [
    [18, -6.5],
    [31, -4.5],
    [24.5, -1.6],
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
    const spikeHeight = (12.5 - k * 1.1) * scale;
    const baseHalf = (4.8 - k * 0.3) * scale;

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
    const len = (68 - idx * 8) * scale;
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
 * Generates multi-forked swirling dark-flame ribbons rimmed in crimson wrapping around
 * and sweeping dramatically outward across the viewport background.
 */
export function computeAuraTendrils(
  state: DragonState,
  elapsedSec: number
): AuraTendrilRibbon[] {
  const { nodes3D, scale, wavePhase, highlightBoost } = state;
  const anchors = [
    { idx: 3, dirSign: -1, baseAng: -1.15, len: 215, curl: 1.55 },
    { idx: 7, dirSign: 1, baseAng: 0.92, len: 245, curl: -1.65 },
    { idx: 12, dirSign: -1, baseAng: -0.78, len: 270, curl: 1.72 },
    { idx: 17, dirSign: 1, baseAng: 0.72, len: 255, curl: -1.55 },
    { idx: 22, dirSign: -1, baseAng: -0.62, len: 235, curl: 1.45 },
    { idx: 28, dirSign: 1, baseAng: 0.48, len: 220, curl: -1.30 },
    { idx: 33, dirSign: -1, baseAng: -0.35, len: 185, curl: 1.15 },
    { idx: 36, dirSign: 1, baseAng: 0.18, len: 165, curl: -0.95 },
  ];

  const tendrils: AuraTendrilRibbon[] = [];

  for (let a = 0; a < anchors.length; a++) {
    const spec = anchors[a];
    const idx = Math.min(nodes3D.length - 2, spec.idx);
    const p = nodes3D[idx];
    const pPrev = nodes3D[Math.max(0, idx - 1)];
    const segAng = Math.atan2(p.y - pPrev.y, p.x - pPrev.x);

    const sway = Math.sin(wavePhase * 0.65 + elapsedSec * 1.4 + a * 1.1) * 0.36;
    const startAng = normalizeAngle(segAng + spec.baseAng + sway);
    const len = spec.len * scale * (1 + highlightBoost * 0.24);

    const p0: Vec2 = { x: p.x, y: p.y };
    const pMid: Vec2 = {
      x: p.x + Math.cos(startAng) * len * 0.48,
      y: p.y + Math.sin(startAng) * len * 0.48,
    };
    const endAng = normalizeAngle(startAng + spec.curl * 0.88 + sway * 0.6);
    const pEnd: Vec2 = {
      x: pMid.x + Math.cos(endAng) * len * 0.68,
      y: pMid.y + Math.sin(endAng) * len * 0.68,
    };

    const thick = (20 + (a % 3) * 5) * scale;
    const normAng = startAng + spec.dirSign * Math.PI * 0.5;
    const side0: Vec2 = { x: p0.x + Math.cos(normAng) * thick, y: p0.y + Math.sin(normAng) * thick };
    const sideMid: Vec2 = {
      x: pMid.x + Math.cos(normAng + spec.curl * 0.42) * thick * 0.58,
      y: pMid.y + Math.sin(normAng + spec.curl * 0.42) * thick * 0.58,
    };

    // Secondary jagged flame fork branching mid-tendril
    const forkAng = normalizeAngle(endAng - spec.curl * 0.52);
    const forkCtrl: Vec2 = {
      x: pMid.x + Math.cos(forkAng) * len * 0.25,
      y: pMid.y + Math.sin(forkAng) * len * 0.25,
    };
    const forkTip: Vec2 = {
      x: pMid.x + Math.cos(forkAng + sway * 0.4) * len * 0.52,
      y: pMid.y + Math.sin(forkAng + sway * 0.4) * len * 0.52,
    };

    tendrils.push({
      pts: [p0, pMid, pEnd],
      ctrl: [pMid],
      sidePts: [side0, sideMid],
      avgZ: p.z + (a % 2 === 0 ? -18 : 14) * scale,
      widthScale: scale,
      forkTip,
      forkCtrl,
    });
  }

  return tendrils;
}

/**
 * Generates Z-sorted 3D faceted wyrm geometry for testing and analytical shading,
 * paired cleanly with the silky painterly Bezier plume renderer in DragonBackground.
 */
export function computeProjectedDragonFacets(
  state: DragonState,
  viewport: ViewportSize
): ProjectedFacet3D[] {
  const { nodes3D, scale, dorsalFlip, headRenderAngle, rollAngle, wavePhase, jawOpen } = state;
  const cx = viewport.width * 0.5;
  const cy = viewport.height * 0.5;
  const focalLength = 980;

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
  const side = -dorsalFlip;
  const rings: Array<{ dorsal: Vec3; belly: Vec3; right: Vec3; left: Vec3; hw: number; pos: Vec3; tang: Vec3; dorsalAxis: Vec3; sideAxis: Vec3 }> = [];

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

  for (let i = 0; i < count - 1; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    pushQuad(r0.dorsal, r1.dorsal, r1.right, r0.right, 0.14);
    pushQuad(r0.left, r1.left, r1.dorsal, r0.dorsal, 0.12);
    pushQuad(r0.right, r1.right, r1.belly, r0.belly, -0.10);
    pushQuad(r0.belly, r1.belly, r1.left, r0.left, -0.12);
  }

  for (let i = 2; i < count - 1; i++) {
    const u = i / (count - 1);
    const r = rings[i];
    const envelope = Math.sin(u * Math.PI * 0.96);
    const dLen = (16 + envelope * 20) * scale * (1 - u * 0.32);
    const dTip = add3(sub3(r.dorsal, mul3(r.tang, dLen)), mul3(r.dorsalAxis, dLen * 0.85));
    pushTri(r.dorsal, dTip, r.left, true, 0.18);
    pushTri(r.dorsal, r.right, dTip, true, 0.10);
  }

  const origin3 = nodes3D[0];
  const cosH = Math.cos(headRenderAngle);
  const sinH = Math.sin(headRenderAngle);
  const headBank = rollAngle * 0.82;
  const cosR = Math.cos(headBank);
  const sinR = Math.sin(headBank);
  const jawDrop = jawOpen * 5.2;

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

  const neckT = hWorld(-4, -6, 0);
  const browPeak = hWorld(20, -11.5, 0);
  const cheekL = hWorld(14, -2, 8.2);
  const cheekR = hWorld(14, -2, -8.2);
  const upperTip = hWorld(55.5, -2.5, 0);
  const lowerTip = hWorld(49.5, 6.0 + jawDrop, 0);
  const jawHinge = hWorld(14, 5.5, 0);
  const mouthRoof = hWorld(32, 0.8, 0);

  pushTri(neckT, browPeak, cheekL, true, 0.20);
  pushTri(neckT, cheekR, browPeak, true, 0.10);
  pushTri(browPeak, upperTip, cheekL, true, 0.22);
  pushTri(browPeak, cheekR, upperTip, true, 0.08);
  pushTri(jawHinge, mouthRoof, lowerTip, true, 0, 'mouthInterior', -0.4);
  pushTri(jawHinge, lowerTip, cheekL, true, 0.14);

  const addCrimsonEye = (zSide: number) => {
    const e0 = hWorld(18.5, -6.4, zSide);
    const e1 = hWorld(31.5, -4.4, zSide * 0.78);
    const e2 = hWorld(24.5, -1.6, zSide * 0.90);
    const e3 = hWorld(19.0, -3.6, zSide);
    const avgZ = (e0.z + e1.z + e2.z + e3.z) / 4;
    facets.push({
      pts: [project(e0), project(e1), project(e2), project(e3)],
      avgZ: avgZ + 1.2 + Math.sin(wavePhase) * 0.01,
      shade: 1,
      tone: 'crimsonEye',
      isRecessedEye: true,
    });
  };
  addCrimsonEye(7.4);

  facets.sort((a, b) => a.avgZ - b.avgZ);
  return facets;
}
