/**
 * Procedural 3D volumetric kinematics and calligraphic mesh generator for the
 * interactive monochrome dragon background.
 *
 * Combines high-reflex cursor pursuit, automatic 360-degree 3D orbital circling
 * around an idle pointer (~1.4s dwell), and a real-time depth-sorted 3D diamond-keeled
 * polygonal mesh preserving the iconic horned snout, hollow eye, dorsal spines,
 * 3 swept crescent wings, and bifurcated twin tail silhouette.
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

export interface ProjectedFacet3D {
  pts: Vec2[];
  avgZ: number;
  shade: number; // 0 (deep shadow) -> 1 (bright lunar specular highlight)
  isRecessedEye?: boolean;
}

export const DRAGON_SEGMENT_COUNT = 36;
export const DRAGON_FORK_INDEX = 25;
export const DRAGON_SHOULDER_INDEX = 7;
export const IDLE_ORBIT_DELAY_SEC = 1.35;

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
  const segmentLength = clamp(rawSeg, 5.9, 10.4);
  const scale = segmentLength / 9.8;
  return { segmentLength, scale };
}

/**
 * Generates an initial sculpted 3D S-curve pose inside the upper lunar area.
 */
export function createInitialDragonState(viewport: ViewportSize): DragonState {
  const { segmentLength, scale } = computeDragonDimensions(viewport);

  const headX = viewport.width * (viewport.width >= 1024 ? 0.59 : 0.65);
  const headY = viewport.height * (viewport.width >= 1024 ? 0.41 : 0.31);

  const nodes: Vec2[] = [];
  const nodes3D: Vec3[] = [];
  for (let i = 0; i < DRAGON_SEGMENT_COUNT; i++) {
    const t = i / (DRAGON_SEGMENT_COUNT - 1);
    const sOffset = t * 2.75 + Math.sin(t * Math.PI) * 0.92;
    const theta = normalizeAngle(Math.PI + 0.36 - sOffset);
    const zWave = Math.sin(t * Math.PI * 1.6) * 28 * scale;

    if (i === 0) {
      nodes.push({ x: headX, y: headY });
      nodes3D.push({ x: headX, y: headY, z: 18 * scale });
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

  const initialHeading = 0.36;
  return {
    nodes,
    nodes3D,
    rollAngle: 0.14,
    headAngle: initialHeading,
    headRenderAngle: initialHeading,
    dorsalFlip: 1,
    flipHoldTimer: 0,
    speed: 60,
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
  };
}

export const PULSE_LIFETIME_SEC = 1.15;
export const CLICK_DASH_DURATION_SEC = 0.68;

/**
 * Advances high-reflex dragon motion, click sonar dash impulses, hover-card perimeter
 * perching, scroll-velocity vertical dives, and 1.35s idle 360-degree 3D pointer orbits.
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

  // Update active click sonar ripples & trigger dash impulse on new clicks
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
  const highlightBoost = clamp(
    hasNewPulse ? 1 : prev.highlightBoost - dt * 1.85,
    0,
    1
  );

  // Detect cursor stillness vs movement/clicks to trigger 1.35s idle circular orbiting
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

  // Compute orbital advance smoothly synced from current angle around cursor or hovered card
  const box = target.hoverBox;
  const hasCardPerch = Boolean(box && target.active);
  const perchCenterX = box ? (box.left + box.right) * 0.5 : target.x;
  const perchCenterY = box ? (box.top + box.bottom) * 0.5 : target.y;

  const orbitCenterX = hasCardPerch ? perchCenterX : target.x;
  const orbitCenterY = hasCardPerch ? perchCenterY : target.y;

  const baseOrbitRx = clamp(128 * scale, 74, 158);
  const baseOrbitRy = clamp(92 * scale, 52, 114);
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

  // Agile idle showcase orbit before first pointer movement
  const prePointerGoalX =
    viewport.width * (viewport.width >= 1024 ? 0.56 : 0.54) +
    Math.cos(elapsedSeconds * 0.62) * viewport.width * 0.17;
  const prePointerGoalY =
    viewport.height * 0.38 +
    Math.sin(elapsedSeconds * 1.24) * viewport.height * 0.11;

  // Perimeter perch waypoint keeps dragon outside hovered reading cards instead of covering lines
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

  // Scroll velocity vertical dive bias (breaks gently out of stationary orbit when wheel/trackpad scrolls)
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

  // True pointer bearing so face looks straight at pointer during chase, dash, perch & idle orbit
  const pointerDx = (target.active ? target.x : prePointerGoalX) - head.x;
  const pointerDy = (target.active ? target.y : prePointerGoalY) - head.y;
  const directPointerBearing =
    Math.hypot(pointerDx, pointerDy) > 1e-3 ? Math.atan2(pointerDy, pointerDx) : prev.headAngle;

  // High-reflex speed scaling: snappy pursuit + click dash burst + scroll dive acceleration
  const standoffDist = (hasCardPerch ? 22 : 34) * scale * (1 - effectiveOrbitBlend);
  const approachFactor = clamp((distToGoal - standoffDist) / (190 * scale), 0, 1);

  const chaseSpeed =
    (88 * scale + Math.pow(approachFactor, 0.72) * 560 * scale) *
    (1 + dashFactor * 0.55);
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

  // Fast predator turn reflexes (sharp response to clicks, dives & pointer reversals)
  const slitherWeave =
    Math.sin(wavePhase) * (0.14 + approachFactor * 0.24) * (1 - effectiveOrbitBlend * 0.65);
  const orbitalTangent = normalizeAngle(
    Math.atan2(
      Math.cos(orbitAngle) * orbitRadiusY,
      -Math.sin(orbitAngle) * orbitRadiusX
    )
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

  // Move head swiftly in X, Y and 3D depth Z (applying subtle vertical inertia opposite page scroll)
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

  // Follow-the-leader 3D spine with traveling lateral + depth wave & scroll parallax drag
  const nodes: Vec2[] = [newHead];
  const nodes3D: Vec3[] = [{ x: newHead.x, y: newHead.y, z: newHeadZ }];

  let prevLinkAngle = normalizeAngle(newHeadAngle + Math.PI);
  const maxBendPerSegment = 0.165;
  const lateralWaveAmp = (0.48 + approachFactor * 0.72 + dashFactor * 0.35) * scale;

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

  // Snappy reflex head orientation pointing toward mouse pointer (even while orbiting around it!)
  const neckForward = Math.atan2(nodes[0].y - nodes[3].y, nodes[0].x - nodes[3].x);
  const desiredFaceOffset = normalizeAngle(directPointerBearing - neckForward);
  const clampedFaceAngle = normalizeAngle(neckForward + clamp(desiredFaceOffset, -1.16, 1.16));
  const headTargetAngle = target.active ? clampedFaceAngle : newHeadAngle;
  const headRenderAngle = lerpAngle(prev.headRenderAngle, headTargetAngle, dt * (16.5 + dashFactor * 6));

  // Dorsal left/right orientation hysteresis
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

  // 3D aerodynamic banking roll into sharp turns, dashes & orbital circles
  const targetRoll =
    clamp(-angularVelocity * (0.11 + dashFactor * 0.05), -0.78, 0.78) +
    orbitBlend * 0.38 * dorsalFlip +
    Math.sin(wavePhase * 0.9) * 0.12;
  const rollAngle = prev.rollAngle + (targetRoll - prev.rollAngle) * clamp(dt * 7.5, 0, 1);

  // Spring-damped aerodynamic wing flex + dive flare
  const targetFlex =
    clamp(-angularVelocity * 0.055, -0.45, 0.45) +
    Math.sin(wavePhase * 0.9) * 0.075 +
    diveIntensity * 0.22 * (scrollVel >= 0 ? 1 : -1);
  const accel = (targetFlex - prev.wingFlex) * 34 - prev.wingFlexVelocity * 6.0;
  const wingFlexVelocity = prev.wingFlexVelocity + accel * dt;
  const wingFlex = prev.wingFlex + wingFlexVelocity * dt;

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
  };
}

export function getSpineHalfWidth(u: number, scale: number): number {
  if (u <= 0.15) {
    const t = u / 0.15;
    return (3.7 - Math.sin(t * Math.PI) * 0.45 + t * 1.65) * scale;
  }
  if (u <= 0.42) {
    const t = (u - 0.15) / 0.27;
    const smooth = t * t * (3 - 2 * t);
    return (4.9 + smooth * 5.9) * scale;
  }
  if (u <= 0.72) {
    const t = (u - 0.42) / 0.30;
    return (10.8 - t * 5.8) * scale;
  }
  const t = clamp((u - 0.72) / 0.28, 0, 1);
  return Math.max(0, (1 - Math.pow(t, 0.88)) * 4.5 * scale);
}

/**
 * Generates 2D ribbon outline (used alongside 3D mesh for unit tests and edge validation).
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
  const forkLen = Math.max(5, Math.round(tailRemaining * 0.82));

  const forkCenters: Vec2[] = [];
  let cx = forkOrigin.x;
  let cy = forkOrigin.y;
  const step = state.segmentLength * 0.94;
  const forkSpreadSign = state.dorsalFlip;

  for (let j = 0; j < forkLen; j++) {
    const f = j / Math.max(1, forkLen - 1);
    const segAngle =
      baseAngle +
      forkSpreadSign * (0.30 - f * 0.16) +
      Math.sin(wavePhase - (forkIdx + j) * 0.34) * 0.06 * f;
    if (j === 0) {
      const sideShift = 2.1 * scale * forkSpreadSign;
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
    const hw = Math.max(0, (1 - Math.pow(f, 0.85)) * 3.1 * scale);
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

  const localOuter: Array<[number, number]> = [
    [-2, -4.1],
    [-12.5, -14.8],
    [-1.5, -9.2],
    [6.5, -12.4],
    [9.8, -7.8],
    [16.5, -8.5],
    [43.5, -2.6],
    [54.5, -10.4],
    [62.5, 0.2],
    [57.2, 3.6],
    [47.5, 3.4],
    [33.5, 6.8],
    [14.2, 9.6],
    [20.2, 5.0],
    [-2, 4.1],
  ];

  const localEye: Array<[number, number]> = [
    [19.5, -4.5],
    [35.2, -2.0],
    [26.8, 0.7],
    [20.4, -1.7],
  ];

  return {
    outerContour: localOuter.map(([x, y]) => toWorld(x, y)),
    eyeCutout: localEye.map(([x, y]) => toWorld(x, y)),
  };
}

export function computeNeckSpines(state: DragonState): Array<[Vec2, Vec2, Vec2]> {
  const { nodes, dorsalFlip, scale } = state;
  const spikes: Array<[Vec2, Vec2, Vec2]> = [];
  const spineIndices = [1, 2, 3, 4];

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
    const dorsalOffset = Math.max(2.0, getSpineHalfWidth(u, scale) - 0.6 * scale);
    const spikeHeight = (6.8 - k * 0.75) * scale;
    const baseHalf = (3.4 - k * 0.25) * scale;

    const baseCenterX = pCurr.x + dx * dorsalOffset;
    const baseCenterY = pCurr.y + dy * dorsalOffset;

    spikes.push([
      { x: baseCenterX + ux * baseHalf, y: baseCenterY + uy * baseHalf },
      {
        x: baseCenterX - ux * (spikeHeight * 1.15) + dx * spikeHeight,
        y: baseCenterY - uy * (spikeHeight * 1.15) + dy * spikeHeight,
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
  const wingAxisAngle = lerpAngle(neckAngle, horizonAim, 0.45);
  const side = -dorsalFlip;

  const rootAnchor: Vec2 = {
    x: pShoulder.x - Math.sin(neckAngle) * side * 3.2 * scale,
    y: pShoulder.y + Math.cos(neckAngle) * side * 3.2 * scale,
  };

  const strutAngle = wingAxisAngle + side * (Math.PI * 0.62) + wingFlex * 0.12;
  const strutLen = 40 * scale;
  const wingPeak: Vec2 = {
    x: rootAnchor.x + Math.cos(strutAngle) * strutLen,
    y: rootAnchor.y + Math.sin(strutAngle) * strutLen,
  };

  const frontNeckMerge: Vec2 = {
    x: pAhead.x - Math.sin(neckAngle) * side * 2.6 * scale,
    y: pAhead.y + Math.cos(neckAngle) * side * 2.6 * scale,
  };
  const backMerge: Vec2 = {
    x: pBehind.x - Math.sin(neckAngle) * side * 2.4 * scale,
    y: pBehind.y + Math.cos(neckAngle) * side * 2.4 * scale,
  };

  const shoulderStrut: Vec2[] = [
    frontNeckMerge,
    wingPeak,
    {
      x: wingPeak.x * 0.45 + backMerge.x * 0.55 + Math.cos(wingAxisAngle + Math.PI) * 7 * scale,
      y: wingPeak.y * 0.45 + backMerge.y * 0.55 + Math.sin(wingAxisAngle + Math.PI) * 7 * scale,
    },
    backMerge,
  ];

  const bladeSpecs = [
    { rootT0: 1.0, rootT1: 0.74, backFraction: 0.99, archFraction: 0.82, midThickness: 5.2, length: 255 * scale },
    { rootT0: 0.66, rootT1: 0.43, backFraction: 1.06, archFraction: 0.94, midThickness: 4.5, length: 235 * scale },
    { rootT0: 0.35, rootT1: 0.12, backFraction: 1.15, archFraction: 1.04, midThickness: 4.0, length: 212 * scale },
  ];

  const blades: WingBladeShape[] = bladeSpecs.map((spec, idx) => {
    const lerpPoint = (t: number): Vec2 => ({
      x: rootAnchor.x + (wingPeak.x - rootAnchor.x) * t,
      y: rootAnchor.y + (wingPeak.y - rootAnchor.y) * t,
    });

    const rootTop = lerpPoint(spec.rootT0);
    const rootBottom = lerpPoint(spec.rootT1);
    const midRoot: Vec2 = {
      x: (rootTop.x + rootBottom.x) * 0.5,
      y: (rootTop.y + rootBottom.y) * 0.5,
    };

    const flexDelta = wingFlex * (0.28 + idx * 0.08);
    const tipDir = normalizeAngle(wingAxisAngle + side * Math.PI * spec.backFraction + flexDelta);
    const tip: Vec2 = {
      x: midRoot.x + Math.cos(tipDir) * spec.length,
      y: midRoot.y + Math.sin(tipDir) * spec.length,
    };

    const archDir = normalizeAngle(wingAxisAngle + side * Math.PI * spec.archFraction + flexDelta * 0.42);
    const ctrlMidDist = spec.length * 0.48;
    const ctrlCenter: Vec2 = {
      x: midRoot.x + Math.cos(archDir) * ctrlMidDist,
      y: midRoot.y + Math.sin(archDir) * ctrlMidDist,
    };

    const normalX = -Math.sin(tipDir);
    const normalY = Math.cos(tipDir);
    const midHalfThick = spec.midThickness * scale;

    return {
      rootTop,
      rootBottom,
      ctrlTop: {
        x: ctrlCenter.x - normalX * side * midHalfThick,
        y: ctrlCenter.y - normalY * side * midHalfThick,
      },
      ctrlBottom: {
        x: ctrlCenter.x + normalX * side * midHalfThick,
        y: ctrlCenter.y + normalY * side * midHalfThick,
      },
      tip,
    };
  });

  return { shoulderStrut, blades };
}

/**
 * Projects 3D world geometry into screen coordinates with real perspective foreshortening,
 * lunar directional Lambert + Blinn-Phong specular lighting, Fresnel rim, and Z-sorted facets.
 */
export function computeProjectedDragonFacets(
  state: DragonState,
  viewport: ViewportSize
): ProjectedFacet3D[] {
  const { nodes3D, scale, dorsalFlip, headRenderAngle, rollAngle, wavePhase } = state;
  const cx = viewport.width * 0.5;
  const cy = viewport.height * 0.5;
  const focalLength = 980;

  // Lunar key light shining down-left from upper moon + viewer rim
  const lightDir = normalize3({ x: 0.36, y: -0.68, z: 0.64 });
  const halfVec = normalize3(add3(lightDir, { x: 0, y: 0, z: 1 }));

  const project = (p: Vec3): Vec2 => {
    const persp = focalLength / Math.max(260, focalLength - p.z);
    return {
      x: cx + (p.x - cx) * persp,
      y: cy + (p.y - cy) * persp,
    };
  };

  const facets: ProjectedFacet3D[] = [];

  const pushTri = (a: Vec3, b: Vec3, c: Vec3, doubleSided = false, boost = 0, isRecessedEye = false) => {
    const rawNormal = normalize3(cross3(sub3(b, a), sub3(c, a)));
    const avgZ = (a.z + b.z + c.z) / 3;
    const normal = doubleSided && rawNormal.z < 0 ? mul3(rawNormal, -1) : rawNormal;

    const ndotl = clamp(dot3(normal, lightDir), 0, 1);
    const specular = Math.pow(clamp(dot3(normal, halfVec), 0, 1), 16) * 0.32;
    const fresnel = Math.pow(1 - clamp(Math.abs(normal.z), 0, 1), 1.8) * 0.24;
    const depthCue = clamp((avgZ + 170 * scale) / (340 * scale), 0, 1) * 0.14;
    const shade = clamp(0.46 + ndotl * 0.38 + specular + fresnel + depthCue + boost, 0.38, 1);

    facets.push({
      pts: [project(a), project(b), project(c)],
      avgZ,
      shade,
      isRecessedEye,
    });
  };

  const pushQuad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, doubleSided = false, boost = 0) => {
    pushTri(a, b, c, doubleSided, boost);
    pushTri(a, c, d, doubleSided, boost);
  };

  // Compute local 3D Darboux ring bases per spine segment (dorsal crest, lateral ribs, ventral keel)
  const count = nodes3D.length;
  const rings: Array<{ dorsal: Vec3; belly: Vec3; right: Vec3; left: Vec3 }> = [];
  const side = -dorsalFlip;

  for (let i = 0; i < count; i++) {
    const pPrev = nodes3D[Math.max(0, i - 1)];
    const pNext = nodes3D[Math.min(count - 1, i + 1)];
    const tang = normalize3(sub3(pPrev, pNext)); // forward toward skull

    const u = i / (count - 1);
    const roll = rollAngle * (1 - u * 0.65);

    // Base dorsal direction rotated dynamically with aerodynamic bank roll
    const flatDorsal = normalize3({ x: -tang.y * side, y: tang.x * side, z: 0 });
    const binormal = normalize3(cross3(tang, flatDorsal));
    const dorsalAxis = normalize3(
      add3(mul3(flatDorsal, Math.cos(roll)), mul3(binormal, Math.sin(roll)))
    );
    const sideAxis = normalize3(cross3(tang, dorsalAxis));

    const hw = getSpineHalfWidth(u, scale);
    const dzThickness = hw * 0.78;
    const p = nodes3D[i];

    rings.push({
      dorsal: add3(p, mul3(dorsalAxis, hw * 1.08)),
      belly: sub3(p, mul3(dorsalAxis, hw * 0.88)),
      right: add3(p, mul3(sideAxis, dzThickness)),
      left: sub3(p, mul3(sideAxis, dzThickness)),
    });
  }

  // 1. 3D Sculpted Diamond-Keeled Torso & Primary Crescent Tail
  for (let i = 0; i < count - 1; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    // Dorsal right & left flanks (double-sided for clean winding under curved S-twists)
    pushQuad(r0.dorsal, r1.dorsal, r1.right, r0.right, true, 0.08);
    pushQuad(r0.left, r1.left, r1.dorsal, r0.dorsal, true, 0.08);
    // Ventral right & left belly ribs
    pushQuad(r0.right, r1.right, r1.belly, r0.belly, true, -0.06);
    pushQuad(r0.belly, r1.belly, r1.left, r0.left, true, -0.06);
  }

  // 2. Bifurcated 3D Twin Tail Fork
  const forkIdx = Math.min(DRAGON_FORK_INDEX, count - 3);
  const fOrigin = nodes3D[forkIdx];
  const fAfter = nodes3D[forkIdx + 1];
  const baseAngle = Math.atan2(fAfter.y - fOrigin.y, fAfter.x - fOrigin.x);
  const forkLen = Math.max(5, Math.round((count - 1 - forkIdx) * 0.84));

  const forkRings: Array<{ dorsal: Vec3; belly: Vec3; right: Vec3; left: Vec3 }> = [];
  let fx = fOrigin.x;
  let fy = fOrigin.y;
  let fz = fOrigin.z;
  const step = state.segmentLength * 0.94;
  const forkSpreadSign = dorsalFlip;

  for (let j = 0; j < forkLen; j++) {
    const f = j / Math.max(1, forkLen - 1);
    const segAng =
      baseAngle +
      forkSpreadSign * (0.31 - f * 0.16) +
      Math.sin(wavePhase - (forkIdx + j) * 0.34) * 0.07 * f;
    if (j === 0) {
      const shift = 2.0 * scale * forkSpreadSign;
      fx -= Math.sin(baseAngle) * shift;
      fy += Math.cos(baseAngle) * shift;
    } else {
      fx += Math.cos(segAng) * step;
      fy += Math.sin(segAng) * step;
      fz += (Math.sin(wavePhase * 0.7 - j * 0.4) * 2.5 - 1.2 * dorsalFlip) * scale;
    }

    const hw = Math.max(0, (1 - Math.pow(f, 0.85)) * 3.1 * scale);
    const dAxis = { x: -Math.sin(segAng) * side, y: Math.cos(segAng) * side, z: 0 };
    const sAxis = { x: 0, y: 0, z: 1 };
    const pt = { x: fx, y: fy, z: fz };
    forkRings.push({
      dorsal: add3(pt, mul3(dAxis, hw)),
      belly: sub3(pt, mul3(dAxis, hw)),
      right: add3(pt, mul3(sAxis, hw * 0.72)),
      left: sub3(pt, mul3(sAxis, hw * 0.72)),
    });
  }

  for (let j = 0; j < forkRings.length - 1; j++) {
    const a = forkRings[j];
    const b = forkRings[j + 1];
    pushQuad(a.dorsal, b.dorsal, b.right, a.right, true, 0.05);
    pushQuad(a.left, b.left, b.dorsal, a.dorsal, true, 0.05);
    pushQuad(a.right, b.right, b.belly, a.belly, true, -0.05);
    pushQuad(a.belly, b.belly, b.left, a.left, true, -0.05);
  }

  // 3. Four 3D Pyramidal Dorsal Neck Spines
  const spineIndices = [1, 2, 3, 4];
  for (let k = 0; k < spineIndices.length; k++) {
    const idx = spineIndices[k];
    if (idx + 1 >= nodes3D.length) break;
    const pCurr = nodes3D[idx];
    const pPrev = nodes3D[idx - 1];
    const pNext = nodes3D[idx + 1];
    const tang = normalize3(sub3(pPrev, pNext));
    const flatDorsal = normalize3({ x: -tang.y * side, y: tang.x * side, z: 0 });
    const binorm = normalize3(cross3(tang, flatDorsal));
    const dorsalAxis = normalize3(
      add3(mul3(flatDorsal, Math.cos(rollAngle)), mul3(binorm, Math.sin(rollAngle)))
    );
    const sideAxis = normalize3(cross3(tang, dorsalAxis));

    const u = idx / (nodes3D.length - 1);
    const dOff = Math.max(1.8 * scale, getSpineHalfWidth(u, scale) - 0.5 * scale);
    const sHeight = (7.2 - k * 0.8) * scale;
    const baseHalf = (3.4 - k * 0.25) * scale;
    const baseZ = (2.1 - k * 0.15) * scale;

    const root = add3(pCurr, mul3(dorsalAxis, dOff));
    const front = add3(root, mul3(tang, baseHalf));
    const back = sub3(root, mul3(tang, baseHalf));
    const leftBase = add3(root, mul3(sideAxis, baseZ));
    const rightBase = sub3(root, mul3(sideAxis, baseZ));
    const tip = add3(sub3(root, mul3(tang, sHeight * 1.1)), mul3(dorsalAxis, sHeight));

    pushTri(front, tip, leftBase, true, 0.12);
    pushTri(front, rightBase, tip, true, 0.04);
    pushTri(leftBase, tip, back, true, 0.08);
    pushTri(back, tip, rightBase, true, -0.04);
  }

  // 4. Sculpted 3D Wing Wrist Strut + 3 Beveled Crescent Blades
  const sIdx = Math.min(DRAGON_SHOULDER_INDEX, nodes3D.length - 4);
  const pShoulder = nodes3D[sIdx];
  const pAhead = nodes3D[Math.max(0, sIdx - 3)];
  const pBehind = nodes3D[sIdx + 3];

  const neckAngle = Math.atan2(pAhead.y - pBehind.y, pAhead.x - pBehind.x);
  const horizonAim = dorsalFlip === 1 ? 0 : Math.PI;
  const wingAxisAngle = lerpAngle(neckAngle, horizonAim, 0.45);

  const rootAnchor3: Vec3 = {
    x: pShoulder.x - Math.sin(neckAngle) * side * 3.0 * scale,
    y: pShoulder.y + Math.cos(neckAngle) * side * 3.0 * scale,
    z: pShoulder.z,
  };

  const strutAngle = wingAxisAngle + side * (Math.PI * 0.62) + state.wingFlex * 0.12;
  const strutLen = 40 * scale;
  const wingFlapZ = Math.sin(wavePhase * 0.9) * 18 * scale + rollAngle * 36 * scale;
  const wingPeak3: Vec3 = {
    x: rootAnchor3.x + Math.cos(strutAngle) * strutLen,
    y: rootAnchor3.y + Math.sin(strutAngle) * strutLen,
    z: rootAnchor3.z + wingFlapZ * 0.5,
  };

  const frontMerge3: Vec3 = {
    x: pAhead.x - Math.sin(neckAngle) * side * 2.5 * scale,
    y: pAhead.y + Math.cos(neckAngle) * side * 2.5 * scale,
    z: pAhead.z,
  };
  const backMerge3: Vec3 = {
    x: pBehind.x - Math.sin(neckAngle) * side * 2.3 * scale,
    y: pBehind.y + Math.cos(neckAngle) * side * 2.3 * scale,
    z: pBehind.z,
  };
  const strutMid = {
    x: (wingPeak3.x + rootAnchor3.x) * 0.5,
    y: (wingPeak3.y + rootAnchor3.y) * 0.5,
    z: (wingPeak3.z + rootAnchor3.z) * 0.5 + 4.5 * scale,
  };

  // Sculpted 3D dorsal wing spar prism
  pushTri(frontMerge3, wingPeak3, strutMid, true, 0.12);
  pushTri(strutMid, wingPeak3, backMerge3, true, 0.04);
  pushTri(frontMerge3, strutMid, backMerge3, true, 0.06);

  const bladeSpecs = [
    { rootT0: 1.0, rootT1: 0.74, backFraction: 0.99, archFraction: 0.82, midThickness: 5.2, length: 255 * scale, zOffset: 24 * scale },
    { rootT0: 0.66, rootT1: 0.43, backFraction: 1.06, archFraction: 0.94, midThickness: 4.5, length: 235 * scale, zOffset: 6 * scale },
    { rootT0: 0.35, rootT1: 0.12, backFraction: 1.15, archFraction: 1.04, midThickness: 4.0, length: 212 * scale, zOffset: -14 * scale },
  ];

  const bladeStations = 8;
  for (let bIdx = 0; bIdx < bladeSpecs.length; bIdx++) {
    const spec = bladeSpecs[bIdx];
    const lerp3 = (t: number): Vec3 => ({
      x: rootAnchor3.x + (wingPeak3.x - rootAnchor3.x) * t,
      y: rootAnchor3.y + (wingPeak3.y - rootAnchor3.y) * t,
      z: rootAnchor3.z + (wingPeak3.z - rootAnchor3.z) * t,
    });

    const rTop = lerp3(spec.rootT0);
    const rBot = lerp3(spec.rootT1);
    const midRoot: Vec3 = {
      x: (rTop.x + rBot.x) * 0.5,
      y: (rTop.y + rBot.y) * 0.5,
      z: (rTop.z + rBot.z) * 0.5,
    };

    const flexDelta = state.wingFlex * (0.28 + bIdx * 0.08);
    const tipDir = normalizeAngle(wingAxisAngle + side * Math.PI * spec.backFraction + flexDelta);
    const tip3: Vec3 = {
      x: midRoot.x + Math.cos(tipDir) * spec.length,
      y: midRoot.y + Math.sin(tipDir) * spec.length,
      z: midRoot.z + wingFlapZ + spec.zOffset,
    };

    const archDir = normalizeAngle(wingAxisAngle + side * Math.PI * spec.archFraction + flexDelta * 0.42);
    const ctrlMidDist = spec.length * 0.48;
    const ctrlCenter: Vec3 = {
      x: midRoot.x + Math.cos(archDir) * ctrlMidDist,
      y: midRoot.y + Math.sin(archDir) * ctrlMidDist,
      z: midRoot.z + (wingFlapZ + spec.zOffset) * 0.55,
    };

    const normalX = -Math.sin(tipDir);
    const normalY = Math.cos(tipDir);
    const midHalf = spec.midThickness * scale;
    const ctrlTop3: Vec3 = {
      x: ctrlCenter.x - normalX * side * midHalf,
      y: ctrlCenter.y - normalY * side * midHalf,
      z: ctrlCenter.z,
    };
    const ctrlBot3: Vec3 = {
      x: ctrlCenter.x + normalX * side * midHalf,
      y: ctrlCenter.y + normalY * side * midHalf,
      z: ctrlCenter.z,
    };

    const evalQuad = (p0: Vec3, p1: Vec3, p2: Vec3, u: number): Vec3 => {
      const iu = 1 - u;
      return {
        x: iu * iu * p0.x + 2 * iu * u * p1.x + u * u * p2.x,
        y: iu * iu * p0.y + 2 * iu * u * p1.y + u * u * p2.y,
        z: iu * iu * p0.z + 2 * iu * u * p1.z + u * u * p2.z,
      };
    };

    const topPts: Vec3[] = [];
    const botPts: Vec3[] = [];
    const ridgePts: Vec3[] = [];
    for (let s = 0; s <= bladeStations; s++) {
      const u = s / bladeStations;
      const tp = evalQuad(rTop, ctrlTop3, tip3, u);
      const bp = evalQuad(rBot, ctrlBot3, tip3, u);
      const midP: Vec3 = {
        x: (tp.x + bp.x) * 0.5,
        y: (tp.y + bp.y) * 0.5,
        z: (tp.z + bp.z) * 0.5 + (1 - u) * 3.8 * scale,
      };
      topPts.push(tp);
      botPts.push(bp);
      ridgePts.push(midP);
    }

    for (let s = 0; s < bladeStations; s++) {
      // Sculpted upper & lower wing bevel facets give metallic 3D wing depth
      pushQuad(topPts[s], topPts[s + 1], ridgePts[s + 1], ridgePts[s], true, 0.12);
      pushQuad(ridgePts[s], ridgePts[s + 1], botPts[s + 1], botPts[s], true, -0.07);
    }
  }

  // 5. True 3D Sculpted Dragon Skull (Chiseled Nasal Bridge + Cheekbones + Hollow Orbital Socket)
  const origin3 = nodes3D[0];
  const cosH = Math.cos(headRenderAngle);
  const sinH = Math.sin(headRenderAngle);
  const headBank = rollAngle * 0.85;
  const cosR = Math.cos(headBank);
  const sinR = Math.sin(headBank);

  const headToWorld = (lx: number, ly: number, lz: number): Vec3 => {
    const sx = lx * scale;
    const sy = ly * scale * dorsalFlip;
    const sz = lz * scale;
    // Apply longitudinal 3D bank roll first around snout +X axis
    const ry = sy * cosR - sz * sinR;
    const rz = sy * sinR + sz * cosR;
    return {
      x: origin3.x + sx * cosH - ry * sinH,
      y: origin3.y + sx * sinH + ry * cosH,
      z: origin3.z + rz,
    };
  };

  // Sculpted volumetric head coordinates matching exact silhouette
  const neckTop = headToWorld(-2, -4.1, 0);
  const neckBot = headToWorld(-2, 4.1, 0);
  const neckL = headToWorld(-2, 0, 3.6);
  const neckR = headToWorld(-2, 0, -3.6);

  const craniumTop = headToWorld(16.5, -8.5, 0);
  const craniumL = headToWorld(14.5, -2.5, 6.2);
  const craniumR = headToWorld(14.5, -2.5, -6.2);
  const cheekBarbL = headToWorld(14.2, 9.6, 3.2);
  const cheekBarbR = headToWorld(14.2, 9.6, -3.2);

  const earTipL = headToWorld(-12.5, -14.8, 3.6);
  const earTipR = headToWorld(-12.5, -14.8, -3.6);
  const earNotch = headToWorld(-1.5, -9.2, 0);
  const browTip = headToWorld(6.5, -12.4, 0);
  const browBase = headToWorld(9.8, -7.8, 0);

  const snoutMidTop = headToWorld(43.5, -2.6, 0);
  const snoutMidL = headToWorld(38.0, 0.5, 3.2);
  const snoutMidR = headToWorld(38.0, 0.5, -3.2);
  const jawMid = headToWorld(33.5, 6.8, 0);

  const noseHornTip = headToWorld(54.5, -10.4, 0);
  const muzzleTip = headToWorld(62.5, 0.2, 0);
  const beakTip = headToWorld(57.2, 3.6, 0);
  const mouthNotch = headToWorld(47.5, 3.4, 0);
  const cheekIn = headToWorld(20.2, 5.0, 0);

  // Rear cranium & sculpted cheek planes
  pushTri(neckTop, neckL, craniumL, true, 0.08);
  pushTri(neckTop, craniumL, craniumTop, true, 0.14);
  pushTri(neckTop, craniumTop, craniumR, true, 0.05);
  pushTri(neckTop, craniumR, neckR, true, -0.02);

  // Twin rear cranial horns + brow spur
  pushTri(neckTop, earTipL, earNotch, true, 0.16);
  pushTri(neckTop, earNotch, earTipR, true, 0.06);
  pushTri(earNotch, browTip, browBase, true, 0.14);

  // Upper jaw & chiseled nasal bridge
  pushQuad(craniumTop, snoutMidTop, snoutMidL, craniumL, true, 0.15);
  pushQuad(craniumTop, craniumR, snoutMidR, snoutMidTop, true, 0.04);

  // Upturned snout horn + razor beveled muzzle tip
  pushTri(snoutMidTop, noseHornTip, muzzleTip, true, 0.18);
  pushTri(snoutMidTop, muzzleTip, snoutMidL, true, 0.12);
  pushTri(snoutMidTop, snoutMidR, muzzleTip, true, 0.02);
  pushQuad(snoutMidL, muzzleTip, beakTip, mouthNotch, true, 0.09);
  pushQuad(snoutMidR, mouthNotch, beakTip, muzzleTip, true, -0.04);

  // Lower cheekbone, mandible barb & underside chin bevel
  pushTri(craniumL, snoutMidL, jawMid, true, 0.06);
  pushTri(craniumL, jawMid, cheekBarbL, true, 0.02);
  pushTri(neckL, cheekBarbL, cheekIn, true, -0.04);
  pushTri(neckL, cheekIn, neckBot, true, -0.08);

  pushTri(craniumR, jawMid, snoutMidR, true, -0.06);
  pushTri(craniumR, cheekBarbR, jawMid, true, -0.08);
  pushTri(neckR, cheekIn, cheekBarbR, true, -0.10);
  pushTri(neckR, neckBot, cheekIn, true, -0.12);

  pushTri(jawMid, snoutMidL, mouthNotch, true, 0.04);
  pushTri(jawMid, mouthNotch, snoutMidR, true, -0.08);
  pushQuad(cheekIn, cheekBarbL, jawMid, cheekBarbR, true, -0.10);

  // Deep recessed 3D dark eye apertures on outward-facing skull cheeks
  const addEyeRecess = (zSide: number) => {
    const e0 = headToWorld(19.5, -4.5, zSide);
    const e1 = headToWorld(35.2, -2.0, zSide * 0.72);
    const e2 = headToWorld(26.8, 0.7, zSide * 0.86);
    const e3 = headToWorld(20.4, -1.7, zSide);
    const avgZ = (e0.z + e1.z + e2.z + e3.z) / 4;
    // Render eye socket recessed directly onto the visible cheek plane facing camera
    if (zSide * Math.cos(headBank) >= -0.4 || avgZ >= origin3.z) {
      facets.push({
        pts: [project(e0), project(e1), project(e2), project(e3)],
        avgZ: avgZ + 0.6,
        shade: 0,
        isRecessedEye: true,
      });
    }
  };
  addEyeRecess(5.8);
  addEyeRecess(-5.8);

  // Back-to-front Painter's depth sorting
  facets.sort((a, b) => a.avgZ - b.avgZ);
  return facets;
}
