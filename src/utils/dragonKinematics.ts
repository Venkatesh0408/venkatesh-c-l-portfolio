/**
 * Procedural kinematics and calligraphic silhouette geometry engine for the
 * interactive monochrome dragon background.
 *
 * Models a 36-segment sinuous serpent spine with smooth open S-curve undulation,
 * direct cursor-aiming head orientation, dorsal neck spikes, 3 calligraphic
 * crescent wing blades lifted cleanly into dorsal space, and a bifurcated twin tail.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface DragonTarget {
  x: number;
  y: number;
  active: boolean;
}

export interface ViewportSize {
  width: number;
  height: number;
}

export interface DragonState {
  nodes: Vec2[];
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

export const DRAGON_SEGMENT_COUNT = 36;
export const DRAGON_FORK_INDEX = 25;
export const DRAGON_SHOULDER_INDEX = 7;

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

export function computeDragonDimensions(viewport: ViewportSize): {
  segmentLength: number;
  scale: number;
} {
  const minDim = Math.min(Math.max(320, viewport.width), Math.max(480, viewport.height));
  const rawSeg = minDim * 0.0112;
  const segmentLength = clamp(rawSeg, 5.8, 10.2);
  const scale = segmentLength / 9.8;
  return { segmentLength, scale };
}

/**
 * Generates an initial artistic S-curve posture matching the iconic lunar
 * dragon silhouette on first paint before any pointer input occurs.
 */
export function createInitialDragonState(viewport: ViewportSize): DragonState {
  const { segmentLength, scale } = computeDragonDimensions(viewport);

  // Place upper body gracefully inside open lunar sky region
  const headX = viewport.width * (viewport.width >= 1024 ? 0.59 : 0.65);
  const headY = viewport.height * (viewport.width >= 1024 ? 0.41 : 0.31);

  // Sample classic sweeping S-curve matching the reference lunar dragon:
  // Neck sweeps left-down around chest, belly arcs proudly forward-right, twin tail trails cleanly down-right
  const nodes: Vec2[] = [];
  for (let i = 0; i < DRAGON_SEGMENT_COUNT; i++) {
    const t = i / (DRAGON_SEGMENT_COUNT - 1);
    const sOffset = t * 2.75 + Math.sin(t * Math.PI) * 0.92;
    const theta = normalizeAngle(Math.PI + 0.36 - sOffset);
    if (i === 0) {
      nodes.push({ x: headX, y: headY });
    } else {
      const prev = nodes[i - 1];
      nodes.push({
        x: prev.x + Math.cos(theta) * segmentLength,
        y: prev.y + Math.sin(theta) * segmentLength,
      });
    }
  }

  const initialHeading = 0.36; // poised down-right just like the uploaded illustration
  return {
    nodes,
    headAngle: initialHeading,
    headRenderAngle: initialHeading,
    dorsalFlip: 1,
    flipHoldTimer: 0,
    speed: 28,
    angularVelocity: 0,
    wavePhase: 0,
    wingFlex: 0,
    wingFlexVelocity: 0,
    segmentLength,
    scale,
  };
}

/**
 * Advances snake physics and cursor tracking smoothly using frame-rate-independent dt.
 * Maintains an open graceful S-curve (never knotting on itself when pointer pauses),
 * while continuously pointing the head snout straight toward the mouse cursor.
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

  // Calm figure-8 idle patrol across Hero negative space before first pointer movement
  const idleGoalX =
    viewport.width * (viewport.width >= 1024 ? 0.55 : 0.53) +
    Math.cos(elapsedSeconds * 0.35) * viewport.width * 0.14;
  const idleGoalY =
    viewport.height * 0.38 +
    Math.sin(elapsedSeconds * 0.70) * viewport.height * 0.10;

  const goalX = target.active ? target.x : idleGoalX;
  const goalY = target.active ? target.y : idleGoalY;

  const dx = goalX - head.x;
  const dy = goalY - head.y;
  const distToGoal = Math.hypot(dx, dy);
  const directPointerBearing = distToGoal > 1e-3 ? Math.atan2(dy, dx) : prev.headAngle;

  // Stand-off cruise curve: glides smoothly toward far pointer, then settles into a poised
  // breathing S-curve facing the mouse (never collapsing into an inward tight ring).
  const standoffDist = 72 * scale;
  const approachFactor = clamp((distToGoal - standoffDist) / (230 * scale), 0, 1);
  const isPoisedNearPointer = target.active && distToGoal <= standoffDist * 1.35;

  const desiredSpeed = target.active
    ? isPoisedNearPointer
      ? Math.max(0, distToGoal - standoffDist * 0.65) * 0.42
      : 38 * scale + Math.pow(approachFactor, 0.82) * 330 * scale
    : 46 * scale;

  const speed = prev.speed + (desiredSpeed - prev.speed) * clamp(dt * 4.5, 0, 1);
  const poiseBlend = clamp(1 - speed / (56 * scale), 0, 1);

  const waveFreq = 2.0 + (speed / (300 * scale)) * 2.2;
  const wavePhase = prev.wavePhase + dt * waveFreq;

  // Steer toward pointer smoothly while cruising; lock steady attentive heading when poised
  let steerHeading = directPointerBearing;
  if (!isPoisedNearPointer) {
    const slitherWeave = Math.sin(wavePhase) * (0.14 + approachFactor * 0.22);
    steerHeading = normalizeAngle(directPointerBearing + slitherWeave);
  }

  const angleDiff = normalizeAngle(steerHeading - prev.headAngle);
  const maxTurnPerStep = (2.8 + approachFactor * 1.6) * dt;
  const clampedTurn = clamp(angleDiff, -maxTurnPerStep, maxTurnPerStep);
  const newHeadAngle = normalizeAngle(prev.headAngle + clampedTurn);

  const rawAngVel = clampedTurn / dt;
  const angularVelocity = prev.angularVelocity + (rawAngVel - prev.angularVelocity) * clamp(dt * 7, 0, 1);

  // When poised beside pointer, hover gently with breathing drift instead of crashing onto target
  const bobX = isPoisedNearPointer ? Math.cos(elapsedSeconds * 1.1) * 4.0 * scale * dt : 0;
  const bobY = isPoisedNearPointer ? Math.sin(elapsedSeconds * 1.5) * 5.0 * scale * dt : 0;
  const newHead: Vec2 = {
    x: clamp(head.x + Math.cos(newHeadAngle) * speed * dt + bobX, -90, viewport.width + 90),
    y: clamp(head.y + Math.sin(newHeadAngle) * speed * dt + bobY, -90, viewport.height + 90),
  };

  // Follow-the-leader chain blended with calligraphic resting S-curve when poised
  const nodes: Vec2[] = [newHead];
  let prevLinkAngle = normalizeAngle(newHeadAngle + Math.PI);
  const maxBendPerSegment = 0.145;
  const lateralWaveAmp = (0.32 + approachFactor * 0.56) * scale;

  for (let i = 1; i < DRAGON_SEGMENT_COUNT; i++) {
    const leader = nodes[i - 1];
    const current = prev.nodes[i] ?? { x: leader.x - segmentLength, y: leader.y };
    const t = i / (DRAGON_SEGMENT_COUNT - 1);

    const normalAngle = prevLinkAngle + Math.PI * 0.5;
    const envelope = Math.sin(t * Math.PI * 0.94);
    const wavePush = Math.sin(wavePhase - i * 0.30) * lateralWaveAmp * envelope * dt * 11.0;

    const pushedX = current.x + Math.cos(normalAngle) * wavePush;
    const pushedY = current.y + Math.sin(normalAngle) * wavePush;

    let segAngle = Math.atan2(pushedY - leader.y, pushedX - leader.x);

    // Classic calligraphic S-curve target tangent relative to neck axis when hovering near cursor
    const sOffset = t * 2.75 + Math.sin(t * Math.PI) * 0.92;
    const liveRipple = Math.sin(wavePhase - i * 0.28) * 0.14 * envelope;
    const idealPoiseTheta = normalizeAngle(
      prev.headRenderAngle + Math.PI - prev.dorsalFlip * sOffset + liveRipple
    );
    const nextT = Math.min(1, (i + 1) / (DRAGON_SEGMENT_COUNT - 1));
    const prevT = Math.max(0, (i - 1) / (DRAGON_SEGMENT_COUNT - 1));
    const arcChordAngle = normalizeAngle(
      prev.headRenderAngle +
        Math.PI -
        prev.dorsalFlip * ((nextT + prevT) * 0.5 * 2.75 + Math.sin(((nextT + prevT) * 0.5) * Math.PI) * 0.92) +
        liveRipple
    );
    const desiredPoiseSeg = lerpAngle(idealPoiseTheta, arcChordAngle, 0.35);

    if (poiseBlend > 0.02) {
      segAngle = lerpAngle(segAngle, desiredPoiseSeg, dt * 2.8 * poiseBlend);
    }

    const bend = normalizeAngle(segAngle - prevLinkAngle);
    if (Math.abs(bend) > maxBendPerSegment) {
      segAngle = normalizeAngle(prevLinkAngle + clamp(bend, -maxBendPerSegment, maxBendPerSegment));
    }

    nodes.push({
      x: leader.x + Math.cos(segAngle) * segmentLength,
      y: leader.y + Math.sin(segAngle) * segmentLength,
    });

    prevLinkAngle = segAngle;
  }

  // Head snout explicitly tracks pointer angle cleanly within biomechanical neck turn range
  const neckForward = Math.atan2(nodes[0].y - nodes[3].y, nodes[0].x - nodes[3].x);
  const desiredFaceOffset = normalizeAngle(directPointerBearing - neckForward);
  const clampedFaceAngle = normalizeAngle(neckForward + clamp(desiredFaceOffset, -1.08, 1.08));
  const headTargetAngle = target.active ? clampedFaceAngle : newHeadAngle;
  const headRenderAngle = lerpAngle(prev.headRenderAngle, headTargetAngle, dt * 11.5);

  // Hysteresis keeps wings & crests facing upright dorsally without flickering at vertical angles
  const cosAim = Math.cos(headRenderAngle);
  let dorsalFlip = prev.dorsalFlip;
  let flipHoldTimer = prev.flipHoldTimer;
  const wantedFlip: 1 | -1 = cosAim >= 0 ? 1 : -1;

  if (wantedFlip !== prev.dorsalFlip && Math.abs(cosAim) > 0.14) {
    flipHoldTimer += dt;
    if (flipHoldTimer > 0.06) {
      dorsalFlip = wantedFlip;
      flipHoldTimer = 0;
    }
  } else {
    flipHoldTimer = 0;
  }

  // Gentle breathing wing flex + turn bank trail
  const targetFlex = clamp(-angularVelocity * 0.05, -0.35, 0.35) + Math.sin(wavePhase * 0.85) * 0.055;
  const accel = (targetFlex - prev.wingFlex) * 24 - prev.wingFlexVelocity * 5.6;
  const wingFlexVelocity = prev.wingFlexVelocity + accel * dt;
  const wingFlex = prev.wingFlex + wingFlexVelocity * dt;

  return {
    nodes,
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
  };
}

/**
 * Calligraphic half-width profile along normalized spine u in [0, 1].
 * Slim predatory neck -> full S-curve chest/ribs -> crisp tapered twin tail.
 */
export function getSpineHalfWidth(u: number, scale: number): number {
  if (u <= 0.15) {
    const t = u / 0.15;
    return (3.6 - Math.sin(t * Math.PI) * 0.45 + t * 1.6) * scale;
  }
  if (u <= 0.42) {
    const t = (u - 0.15) / 0.27;
    const smooth = t * t * (3 - 2 * t);
    return (4.75 + smooth * 5.85) * scale;
  }
  if (u <= 0.72) {
    const t = (u - 0.42) / 0.30;
    return (10.6 - t * 5.6) * scale;
  }
  const t = clamp((u - 0.72) / 0.28, 0, 1);
  return Math.max(0, (1 - Math.pow(t, 0.88)) * 4.4 * scale);
}

/**
 * Generates left/right body edges plus the bifurcated secondary forked tail blade.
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

  // Secondary diverging crescent tail scythe matching exact reference split tail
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
      Math.sin(wavePhase - (forkIdx + j) * 0.30) * 0.06 * f;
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

  return {
    leftEdge,
    rightEdge,
    forkTip: forkCenters,
    forkLeftEdge,
    forkRightEdge,
  };
}

/**
 * Generates exact head silhouette and negative-space eye polygon in world coordinates.
 * Sculpted specifically to replicate the upturned horn snout, twin rear skull horns,
 * angular chin spur, and razor-slanted eye of the reference artwork.
 */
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
    [-12.5, -14.8], // rear cranium ear horn
    [-1.5, -9.2],
    [6.5, -12.4], // upper brow spur
    [9.8, -7.8],
    [16.5, -8.5], // forehead ridge
    [43.5, -2.6], // sleek nose bridge
    [54.5, -10.4], // upturned nose horn tip
    [62.5, 0.2], // beveled razor muzzle tip
    [57.2, 3.6], // upper beak tip
    [47.5, 3.4], // mouth notch
    [33.5, 6.8], // slender lower jaw
    [14.2, 9.6], // sharp angular cheek barb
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

/**
 * Generates the 4 sharp backward-swept dorsal sawtooth spines along the neck curve.
 */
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

    const baseFront: Vec2 = {
      x: baseCenterX + ux * baseHalf,
      y: baseCenterY + uy * baseHalf,
    };
    const baseBack: Vec2 = {
      x: baseCenterX - ux * baseHalf,
      y: baseCenterY - uy * baseHalf,
    };
    const tip: Vec2 = {
      x: baseCenterX - ux * (spikeHeight * 1.15) + dx * spikeHeight,
      y: baseCenterY - uy * (spikeHeight * 1.15) + dy * spikeHeight,
    };

    spikes.push([baseFront, tip, baseBack]);
  }

  return spikes;
}

/**
 * Generates the signature dorsal shoulder strut and 3 boldly arched crescent
 * wing blades sweeping cleanly backward into open dorsal space behind the dragon.
 */
export function computeWingBlades(state: DragonState): {
  shoulderStrut: Vec2[];
  blades: WingBladeShape[];
} {
  const { nodes, dorsalFlip, scale, wingFlex } = state;
  const sIdx = Math.min(DRAGON_SHOULDER_INDEX, nodes.length - 4);
  const pShoulder = nodes[sIdx];
  const pAhead = nodes[Math.max(0, sIdx - 3)];
  const pBehind = nodes[sIdx + 3];

  // Local neck/shoulder tangent blended cleanly with horizontal flight reference
  // so wings stay soaring dorsally above the back even during steep dives/climbs.
  const neckAngle = Math.atan2(pAhead.y - pBehind.y, pAhead.x - pBehind.x);
  const horizonAim = dorsalFlip === 1 ? 0 : Math.PI;
  const wingAxisAngle = lerpAngle(neckAngle, horizonAim, 0.45);
  const side = -dorsalFlip;

  const rootAnchor: Vec2 = {
    x: pShoulder.x - Math.sin(neckAngle) * side * 3.2 * scale,
    y: pShoulder.y + Math.cos(neckAngle) * side * 3.2 * scale,
  };

  // Proud upright shoulder wrist strut rising diagonally above the dorsal ridge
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

  // Tapered dorsal wrist spar connecting cleanly from neck to wing shoulder elbow
  const shoulderStrut: Vec2[] = [
    frontNeckMerge,
    wingPeak,
    {
      x: wingPeak.x * 0.45 + backMerge.x * 0.55 + Math.cos(wingAxisAngle + Math.PI) * 7 * scale,
      y: wingPeak.y * 0.45 + backMerge.y * 0.55 + Math.sin(wingAxisAngle + Math.PI) * 7 * scale,
    },
    backMerge,
  ];

  // Three sweeping curved wing blades matching exact arch crest & spacing of reference image
  const bladeSpecs = [
    {
      rootT0: 1.0,
      rootT1: 0.74,
      backFraction: 0.99,
      archFraction: 0.82,
      midThickness: 5.2,
      length: 255 * scale,
    },
    {
      rootT0: 0.66,
      rootT1: 0.43,
      backFraction: 1.06,
      archFraction: 0.94,
      midThickness: 4.5,
      length: 235 * scale,
    },
    {
      rootT0: 0.35,
      rootT1: 0.12,
      backFraction: 1.15,
      archFraction: 1.04,
      midThickness: 4.0,
      length: 212 * scale,
    },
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

    // Pronounced upward crescent arch crest produces the iconic sweeping calligraphic blade contour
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
