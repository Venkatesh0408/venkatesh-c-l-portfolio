/**
 * Articulated Mini Humanoid Robot (~2.45 cm / 94 px tall) kinematics, drag-and-drop
 * gravity physics, drop-impact 360° head-spinning angry reaction, and DOM card /
 * detail-box wall-climbing state machine.
 */

export type RobotMode =
  | 'walking'
  | 'idle'
  | 'jumping'
  | 'climbing'
  | 'dragging'
  | 'falling'
  | 'angrySpin';

export interface ViewportSize {
  width: number;
  height: number;
}

export interface ClimbWallRect {
  id: string;
  left: number;
  top: number;
  right: number;
  bottom: number;
  kind: 'card' | 'input';
}

export interface RobotSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageSec: number;
  lifeSec: number;
  size: number;
  tone: 'cyan' | 'angry' | 'dust' | 'steam';
}

export interface RobotDragInput {
  active: boolean;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  dropSeq?: number;
  calmMode?: boolean;
}

export interface RobotState {
  x: number; // Horizontal center of robot chassis
  feetY: number; // Bottom sole contact coordinate
  vx: number;
  vy: number;
  facing: 1 | -1; // +1 facing right, -1 facing left
  mode: RobotMode;
  heightPx: number; // ~2.49 cm (94 px at 96 DPI; strictly 76..112 px)
  walkCycle: number;
  climbCycle: number;
  idleTimerSec: number;
  jumpCooldownSec: number;
  angrySpinTimerSec: number;
  headSpinAngle: number; // Continuous radians for 360° drop-anger head spins
  tiltAngle: number; // Body lean during drag inertia / falling / running
  wasUserDropped: boolean;
  fallStartY: number;
  activeWallId: string | null;
  activeWallSide: 'left' | 'right' | null;
  climbingDir: -1 | 1; // -1 ascending wall toward top, +1 descending wall
  groundedWallId: string | null;
  wallIgnoreId: string | null;
  wallIgnoreTimerSec: number;
  blinkTimerSec: number;
  lastDropSeq: number;
  squash: number; // 0 = normal, >0 = landing impact compression
  sparks: RobotSpark[];
  sparkSeed: number;
}

/** Compact mini robot height (~56 px desktop / ~48 px mobile; strictly within 46..64 px). */
export const ROBOT_DEFAULT_HEIGHT_PX = 56;
export const ROBOT_MIN_HEIGHT_PX = 46;
export const ROBOT_MAX_HEIGHT_PX = 64;
export const ROBOT_HALF_WIDTH_PX = 12;
export const ANGRY_SPIN_DURATION_SEC = 2.4;
export const WALK_SPEED_PX_SEC = 58;
export const GRAVITY_PX_SEC2 = 1620;
export const DROP_ANGER_MIN_FALL_PX = 95;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeRobotHeightPx(viewport: ViewportSize): number {
  const raw = viewport.width < 640 ? 48 : ROBOT_DEFAULT_HEIGHT_PX;
  return clamp(raw, ROBOT_MIN_HEIGHT_PX, ROBOT_MAX_HEIGHT_PX);
}

function getWallHuggingX(
  edgeX: number,
  side: 'left' | 'right',
  heightPx: number,
  minX: number,
  maxX: number
): number {
  const wallOffsetPx = 9.5 * (heightPx / ROBOT_DEFAULT_HEIGHT_PX);
  return side === 'left'
    ? clamp(edgeX - wallOffsetPx, minX, maxX)
    : clamp(edgeX + wallOffsetPx, minX, maxX);
}

export function getFloorY(viewport: ViewportSize): number {
  return Math.max(160, viewport.height - 6);
}

export function createInitialRobotState(viewport: ViewportSize): RobotState {
  const heightPx = computeRobotHeightPx(viewport);
  const startX = clamp(viewport.width * 0.5, 48, Math.max(64, viewport.width - 48));
  const floorY = getFloorY(viewport);

  return {
    x: startX,
    feetY: floorY,
    vx: WALK_SPEED_PX_SEC,
    vy: 0,
    facing: 1,
    mode: 'walking',
    heightPx,
    walkCycle: 0,
    climbCycle: 0,
    idleTimerSec: 0,
    jumpCooldownSec: 0.4,
    angrySpinTimerSec: 0,
    headSpinAngle: 0,
    tiltAngle: 0,
    wasUserDropped: false,
    fallStartY: floorY,
    activeWallId: null,
    activeWallSide: null,
    climbingDir: -1,
    groundedWallId: null,
    wallIgnoreId: null,
    wallIgnoreTimerSec: 0,
    blinkTimerSec: 1.8,
    lastDropSeq: 0,
    squash: 0,
    sparks: [],
    sparkSeed: 1337,
  };
}

function nextRand(seed: number): [number, number] {
  const next = (seed * 1664525 + 1013904223) >>> 0;
  return [(next & 0xffff) / 65536, next];
}

function emitBurstSparks(
  sparks: RobotSpark[],
  seedIn: number,
  x: number,
  y: number,
  count: number,
  tone: RobotSpark['tone'],
  spreadSpeed: number,
  upBias: number
): [RobotSpark[], number] {
  let seed = seedIn;
  const out = [...sparks];
  for (let i = 0; i < count && out.length < 44; i += 1) {
    let r1: number;
    let r2: number;
    [r1, seed] = nextRand(seed);
    [r2, seed] = nextRand(seed);
    const angle = -Math.PI * 0.5 + (r1 - 0.5) * Math.PI * 1.45;
    const mag = spreadSpeed * (0.45 + r2 * 0.85);
    out.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag - upBias,
      ageSec: 0,
      lifeSec: tone === 'steam' ? 0.55 + r2 * 0.35 : 0.42 + r1 * 0.3,
      size: tone === 'steam' ? 3.2 + r2 * 3.8 : 1.6 + r1 * 2.2,
      tone,
    });
  }
  return [out, seed];
}

function isSurfaceReachable(wall: ClimbWallRect, viewport: ViewportSize): boolean {
  const minRoofY = 74; // Keep below 64px sticky navbar
  return (
    wall.right - wall.left >= 56 &&
    wall.bottom - wall.top >= 24 &&
    wall.top >= minRoofY &&
    wall.top <= viewport.height - 20 &&
    wall.right > 24 &&
    wall.left < viewport.width - 24
  );
}

/**
 * Resolves vertical collision with walkable horizontal ledges (cards & detail boxes)
 * ONLY when falling downward across their top border (so objects dropped *inside*
 * a tall outer card pass cleanly down onto inner input/detail boxes).
 */
function findLandingSurface(
  prevFeetY: number,
  nextFeetY: number,
  x: number,
  walls: ClimbWallRect[],
  viewport: ViewportSize
): { y: number; wallId: string | null; landed: boolean } {
  const floorY = getFloorY(viewport);
  let bestY = floorY;
  let bestWallId: string | null = null;

  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (!isSurfaceReachable(w, viewport)) continue;
    if (x < w.left + 8 || x > w.right - 8) continue;
    // Land on top only if crossing top boundary from above
    if (prevFeetY <= w.top + 14 && nextFeetY >= w.top - 2) {
      if (w.top < bestY) {
        bestY = w.top;
        bestWallId = w.id;
      }
    }
  }

  const landed = bestWallId !== null || nextFeetY >= floorY - 1;
  return { y: Math.min(bestY, floorY), wallId: bestWallId, landed };
}

/**
 * Checks whether a walking/jumping robot makes side contact with a card or detail-box edge
 * suitable for scaling as a vertical climbing wall.
 */
function findSideWallToClimb(
  x: number,
  prevX: number,
  feetY: number,
  facing: 1 | -1,
  heightPx: number,
  walls: ClimbWallRect[],
  wallIgnoreId: string | null,
  groundedWallId: string | null,
  viewport: ViewportSize
): { wall: ClimbWallRect; side: 'left' | 'right' } | null {
  const headY = feetY - heightPx * 0.72;
  const hitMargin = 14;

  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (!isSurfaceReachable(w, viewport)) continue;
    if (w.id === wallIgnoreId || w.id === groundedWallId) continue;

    // Require vertical overlap between the robot and the card wall
    if (feetY <= w.top + 16 || headY >= w.bottom + 10) continue;

    const grabLeftX = w.left - ROBOT_HALF_WIDTH_PX * 0.75;
    const grabRightX = w.right + ROBOT_HALF_WIDTH_PX * 0.75;

    if (facing === 1 && prevX <= grabLeftX + 18 && x >= grabLeftX - hitMargin && x <= w.left + 20) {
      return { wall: w, side: 'left' };
    }
    if (facing === -1 && prevX >= grabRightX - 18 && x <= grabRightX + hitMargin && x >= w.right - 20) {
      return { wall: w, side: 'right' };
    }
  }

  return null;
}

/**
 * Checks if a card or detail box sits just above & ahead of the walking robot,
 * allowing an energetic thruster jump to latch onto its side wall and climb it.
 */
function findJumpClimbCandidate(
  x: number,
  feetY: number,
  facing: 1 | -1,
  walls: ClimbWallRect[],
  wallIgnoreId: string | null,
  groundedWallId: string | null,
  viewport: ViewportSize
): ClimbWallRect | null {
  let closest: ClimbWallRect | null = null;
  let bestScore = Infinity;

  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (!isSurfaceReachable(w, viewport)) continue;
    if (w.id === wallIgnoreId || w.id === groundedWallId) continue;
    if (w.top > feetY - 26) continue; // Needs to be noticeably higher than current ledge

    const targetSideX = facing === 1 ? w.left : w.right;
    const horizGap = (targetSideX - x) * facing;
    const heightGap = feetY - w.bottom;

    // Within thruster hop horizontal reach and climb-capture range
    if (horizGap >= -22 && horizGap <= 155 && heightGap <= 235 && feetY - w.top >= 45) {
      const score = Math.abs(horizGap) + Math.max(0, heightGap);
      if (score < bestScore) {
        bestScore = score;
        closest = w;
      }
    }
  }
  return closest;
}

/**
 * Advances mini humanoid robot kinematics, mouse drag & drop, angry head-spin recovery,
 * autonomous walking across screen and card ledges, and vertical wall climbing.
 */
export function stepRobotKinematics(
  prev: RobotState,
  drag: RobotDragInput,
  walls: ClimbWallRect[],
  dtSeconds: number,
  viewport: ViewportSize
): RobotState {
  const dt = clamp(dtSeconds, 0.001, 0.05);
  const heightPx = computeRobotHeightPx(viewport);
  const floorY = getFloorY(viewport);
  const minX = ROBOT_HALF_WIDTH_PX + 4;
  const maxX = Math.max(minX + 10, viewport.width - ROBOT_HALF_WIDTH_PX - 4);

  // Step & prune sparks
  let sparks: RobotSpark[] = [];
  for (let i = 0; i < prev.sparks.length; i += 1) {
    const s = prev.sparks[i];
    const nextAge = s.ageSec + dt;
    if (nextAge < s.lifeSec) {
      sparks.push({
        ...s,
        x: s.x + s.vx * dt,
        y: s.y + s.vy * dt + (s.tone === 'steam' ? -18 * dt : 140 * dt),
        ageSec: nextAge,
      });
    }
  }
  let sparkSeed = prev.sparkSeed;

  let blinkTimerSec = prev.blinkTimerSec - dt;
  if (blinkTimerSec <= -0.14) {
    let r: number;
    [r, sparkSeed] = nextRand(sparkSeed);
    blinkTimerSec = 2.1 + r * 2.4;
  }

  let jumpCooldownSec = Math.max(0, prev.jumpCooldownSec - dt);
  let wallIgnoreTimerSec = Math.max(0, prev.wallIgnoreTimerSec - dt);
  let wallIgnoreId = wallIgnoreTimerSec > 0 ? prev.wallIgnoreId : null;
  let squash = Math.max(0, prev.squash - dt * 4.5);

  // Handle manual drop impulse from keyboard 'r' shortcut or drop action
  const hasNewDropCmd = Boolean(drag.dropSeq && drag.dropSeq !== prev.lastDropSeq);
  const lastDropSeq = drag.dropSeq ?? prev.lastDropSeq;

  // Calm Mode / Reduced motion hold
  if (drag.calmMode && !drag.active && !hasNewDropCmd) {
    return {
      ...prev,
      mode: 'idle',
      vx: 0,
      vy: 0,
      feetY: Math.min(prev.feetY, floorY),
      x: clamp(prev.x, minX, maxX),
      heightPx,
      headSpinAngle: 0,
      angrySpinTimerSec: 0,
      tiltAngle: prev.tiltAngle * 0.85,
      squash,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // Trigger dramatic elevated drop -> landing head-spin when invoked by command
  if (hasNewDropCmd && prev.mode !== 'dragging') {
    const elevatedY = Math.max(150, prev.feetY - 190);
    return {
      ...prev,
      feetY: elevatedY,
      vx: prev.facing * 35,
      vy: 80,
      mode: 'falling',
      wasUserDropped: true,
      fallStartY: elevatedY,
      activeWallId: null,
      activeWallSide: null,
      groundedWallId: null,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // 1) Active Mouse Drag State
  if (drag.active) {
    const targetCenterX = clamp(drag.x, minX, maxX);
    const targetFeetY = clamp(drag.y + heightPx * 0.45, heightPx + 14, floorY);
    const instVx = clamp((targetCenterX - prev.x) / dt, -1400, 1400);
    const instVy = clamp((targetFeetY - prev.feetY) / dt, -1400, 1400);
    const smoothedVx = drag.vx ?? prev.vx * 0.4 + instVx * 0.6;
    const smoothedVy = drag.vy ?? prev.vy * 0.4 + instVy * 0.6;
    const nextFacing: 1 | -1 = Math.abs(smoothedVx) > 25 ? (smoothedVx > 0 ? 1 : -1) : prev.facing;

    return {
      ...prev,
      x: targetCenterX,
      feetY: targetFeetY,
      vx: smoothedVx,
      vy: smoothedVy,
      facing: nextFacing,
      mode: 'dragging',
      heightPx,
      walkCycle: prev.walkCycle + dt * 11, // Kicking feet mid-air while held
      tiltAngle: clamp(-smoothedVx * 0.00055, -0.45, 0.45),
      wasUserDropped: true,
      fallStartY: targetFeetY,
      activeWallId: null,
      activeWallSide: null,
      groundedWallId: null,
      angrySpinTimerSec: 0,
      headSpinAngle: 0,
      squash: 0,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // Release transition right after mouse drop!
  if (prev.mode === 'dragging') {
    return {
      ...prev,
      mode: 'falling',
      vy: clamp(prev.vy * 0.35, -360, 420),
      vx: clamp(prev.vx * 0.42, -480, 480),
      wasUserDropped: true,
      fallStartY: prev.feetY,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // 2) Slow, Smooth Angry Head-Spinning Reaction after being dropped (calm posture)
  if (prev.mode === 'angrySpin') {
    const nextTimer = Math.max(0, prev.angrySpinTimerSec - dt);
    const progress = clamp(1 - nextTimer / ANGRY_SPIN_DURATION_SEC, 0, 1);
    const smoothEase = progress * progress * (3 - 2 * progress);
    // 2 slow, silky 360° rotations (~0.83 rev/s) landing cleanly back facing front
    const nextHeadAngle = smoothEase * Math.PI * 4;

    if (nextTimer <= 0) {
      // Cool down and resume slow friendly walking
      return {
        ...prev,
        mode: 'walking',
        angrySpinTimerSec: 0,
        headSpinAngle: 0,
        tiltAngle: 0,
        vx: prev.facing * WALK_SPEED_PX_SEC,
        wasUserDropped: false,
        walkCycle: prev.walkCycle + dt * 2,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec: 0.9,
        wallIgnoreId,
        wallIgnoreTimerSec,
        lastDropSeq,
      };
    }

    return {
      ...prev,
      mode: 'angrySpin',
      angrySpinTimerSec: nextTimer,
      headSpinAngle: nextHeadAngle,
      tiltAngle: 0,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // 3) Mid-Air Falling & Jumping State (gravity + ledge/wall capture)
  if (prev.mode === 'falling' || prev.mode === 'jumping') {
    const nextVy = clamp(prev.vy + GRAVITY_PX_SEC2 * dt, -920, 1250);
    const nextVx = prev.vx * (prev.mode === 'falling' ? 1 - dt * 1.4 : 1);
    const prevX = prev.x;
    const prevFeetY = prev.feetY;

    let nextX = prevX + nextVx * dt;
    let nextFacing = prev.facing;
    if (nextX <= minX) {
      nextX = minX;
      nextFacing = 1;
    } else if (nextX >= maxX) {
      nextX = maxX;
      nextFacing = -1;
    }
    const rawFeetY = prevFeetY + nextVy * dt;

    // Thruster jet sparks while propelling upward during a wall jump
    if (prev.mode === 'jumping' && nextVy < 60) {
      let rJet: number;
      [rJet, sparkSeed] = nextRand(sparkSeed);
      if (rJet < dt * 28) {
        [sparks, sparkSeed] = emitBurstSparks(sparks, sparkSeed, nextX, rawFeetY, 2, 'cyan', 55, -75);
      }
    }

    // Grab onto a card/box side wall if brushing against it mid-air!
    const wallGrab = findSideWallToClimb(
      nextX,
      prevX,
      rawFeetY,
      nextFacing,
      heightPx,
      walls,
      wallIgnoreId,
      null,
      viewport
    );
    if (wallGrab && (prev.mode === 'jumping' || !prev.wasUserDropped)) {
      const edgeX = wallGrab.side === 'left' ? wallGrab.wall.left : wallGrab.wall.right;
      const snappedX = getWallHuggingX(edgeX, wallGrab.side, heightPx, minX, maxX);
      const climbFacing: 1 | -1 = wallGrab.side === 'left' ? 1 : -1;
      [sparks, sparkSeed] = emitBurstSparks(
        sparks,
        sparkSeed,
        edgeX,
        rawFeetY - heightPx * 0.45,
        4,
        'cyan',
        65,
        12
      );
      return {
        ...prev,
        x: snappedX,
        feetY: clamp(rawFeetY, wallGrab.wall.top + 8, wallGrab.wall.bottom + 8),
        vx: 0,
        vy: -75,
        facing: climbFacing,
        mode: 'climbing',
        activeWallId: wallGrab.wall.id,
        activeWallSide: wallGrab.side,
        climbingDir: -1,
        groundedWallId: null,
        tiltAngle: wallGrab.side === 'left' ? 0.24 : -0.24,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec,
        wallIgnoreId,
        wallIgnoreTimerSec,
        lastDropSeq,
      };
    }

    // Check downward collision onto card/input roofs or viewport floor
    if (nextVy >= 0) {
      const landing = findLandingSurface(prevFeetY, rawFeetY, nextX, walls, viewport);
      if (landing.landed) {
        const landedY = landing.y;
        const fallDist = landedY - prev.fallStartY;
        const shouldRage = prev.wasUserDropped || fallDist >= DROP_ANGER_MIN_FALL_PX;

        [sparks, sparkSeed] = emitBurstSparks(
          sparks,
          sparkSeed,
          nextX,
          landedY,
          shouldRage ? 4 : 3,
          'dust',
          shouldRage ? 65 : 50,
          18
        );

        if (shouldRage) {
          return {
            ...prev,
            x: nextX,
            feetY: landedY,
            vx: 0,
            vy: 0,
            facing: nextFacing,
            mode: 'angrySpin',
            angrySpinTimerSec: ANGRY_SPIN_DURATION_SEC,
            headSpinAngle: 0.02,
            tiltAngle: 0,
            wasUserDropped: false,
            groundedWallId: landing.wallId,
            activeWallId: null,
            activeWallSide: null,
            squash: 0.22,
            heightPx,
            sparks,
            sparkSeed,
            blinkTimerSec,
            jumpCooldownSec: 0.7,
            wallIgnoreId,
            wallIgnoreTimerSec,
            lastDropSeq,
          };
        }

        return {
          ...prev,
          x: nextX,
          feetY: landedY,
          vx: nextFacing * WALK_SPEED_PX_SEC,
          vy: 0,
          facing: nextFacing,
          mode: 'walking',
          tiltAngle: 0,
          wasUserDropped: false,
          groundedWallId: landing.wallId,
          squash: 0.16,
          heightPx,
          sparks,
          sparkSeed,
          blinkTimerSec,
          jumpCooldownSec: 0.8,
          wallIgnoreId,
          wallIgnoreTimerSec,
          lastDropSeq,
        };
      }
    }

    return {
      ...prev,
      x: nextX,
      feetY: clamp(rawFeetY, heightPx + 10, floorY),
      vx: nextVx,
      vy: nextVy,
      facing: nextFacing,
      tiltAngle: clamp(nextVx * 0.0005, -0.25, 0.25),
      walkCycle: prev.walkCycle + dt * 6,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // 4) Vertical Wall Climbing up/down a Card or Detail-Entry Box
  if (prev.mode === 'climbing') {
    const wall = walls.find((w) => w.id === prev.activeWallId);
    if (!wall || !isSurfaceReachable(wall, viewport)) {
      return {
        ...prev,
        mode: 'falling',
        vy: 0,
        activeWallId: null,
        activeWallSide: null,
        fallStartY: prev.feetY,
        wasUserDropped: false,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec,
        wallIgnoreId,
        wallIgnoreTimerSec,
        lastDropSeq,
      };
    }

    // Pulsed hand-over-hand athletic climbing cadence (reach -> pull surge -> plant)
    const pullPulse = 0.35 + 1.15 * Math.pow(Math.abs(Math.sin(prev.climbCycle)), 1.3);
    const climbSpeed = 68 * pullPulse;
    const nextFeetY = prev.feetY + prev.climbingDir * climbSpeed * dt;
    const side: 'left' | 'right' = prev.activeWallSide === 'right' ? 'right' : 'left';
    const edgeX = side === 'left' ? wall.left : wall.right;
    const bodyX = getWallHuggingX(edgeX, side, heightPx, minX, maxX);

    // Emit subtle magnetic hand/boot grip sparks on peak pull contact
    let rClimb: number;
    [rClimb, sparkSeed] = nextRand(sparkSeed);
    if (pullPulse > 1.1 && rClimb < dt * 7) {
      [sparks, sparkSeed] = emitBurstSparks(
        sparks,
        sparkSeed,
        edgeX,
        nextFeetY - heightPx * 0.56,
        2,
        'cyan',
        35,
        8
      );
    }

    // Reached top roof of card -> mantle gracefully onto edge corner
    if (prev.climbingDir === -1 && nextFeetY <= wall.top) {
      const vaultDirection: 1 | -1 = side === 'left' ? 1 : -1;
      const stepX = clamp(
        side === 'left' ? wall.left + 10 : wall.right - 10,
        wall.left + 8,
        wall.right - 8
      );
      [sparks, sparkSeed] = emitBurstSparks(sparks, sparkSeed, stepX, wall.top, 3, 'cyan', 45, 16);
      return {
        ...prev,
        x: clamp(stepX, minX, maxX),
        feetY: wall.top,
        vx: vaultDirection * WALK_SPEED_PX_SEC,
        vy: 0,
        facing: vaultDirection,
        mode: 'walking',
        activeWallId: null,
        activeWallSide: null,
        groundedWallId: wall.id,
        wallIgnoreId: wall.id,
        wallIgnoreTimerSec: 0.95,
        squash: 0.2,
        tiltAngle: vaultDirection * 0.08,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec: 0.7,
        lastDropSeq,
      };
    }

    // Reached bottom while climbing down -> drop off cleanly
    if (prev.climbingDir === 1 && nextFeetY >= Math.min(wall.bottom, floorY)) {
      return {
        ...prev,
        x: bodyX,
        feetY: Math.min(wall.bottom, floorY),
        vx: (side === 'left' ? -1 : 1) * WALK_SPEED_PX_SEC,
        vy: 20,
        facing: side === 'left' ? -1 : 1,
        mode: nextFeetY >= floorY - 2 ? 'walking' : 'falling',
        activeWallId: null,
        activeWallSide: null,
        groundedWallId: null,
        wallIgnoreId: wall.id,
        wallIgnoreTimerSec: 1.2,
        fallStartY: nextFeetY,
        wasUserDropped: false,
        tiltAngle: 0,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec: 0.8,
        lastDropSeq,
      };
    }

    const leanIn =
      prev.climbingDir === -1
        ? side === 'left'
          ? 0.24
          : -0.24
        : side === 'left'
          ? -0.14
          : 0.14;

    return {
      ...prev,
      x: bodyX,
      feetY: nextFeetY,
      climbCycle: prev.climbCycle + dt * 5.8,
      tiltAngle: leanIn,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // 5) Brief Curious Scan Idle
  if (prev.mode === 'idle') {
    const nextIdle = prev.idleTimerSec - dt;
    if (nextIdle <= 0) {
      let rDir: number;
      [rDir, sparkSeed] = nextRand(sparkSeed);
      const turnDir: 1 | -1 = rDir > 0.35 ? prev.facing : ((prev.facing * -1) as 1 | -1);
      return {
        ...prev,
        mode: 'walking',
        facing: turnDir,
        vx: turnDir * WALK_SPEED_PX_SEC,
        idleTimerSec: 0,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec,
        wallIgnoreId,
        wallIgnoreTimerSec,
        lastDropSeq,
      };
    }
    return {
      ...prev,
      idleTimerSec: nextIdle,
      tiltAngle: prev.tiltAngle * 0.85,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // 6) Slow Natural Walking Mode (Floor + Card/Detail-Box Rooftops)
  let nextFacing = prev.facing;
  const speed = WALK_SPEED_PX_SEC;
  const prevX = prev.x;
  let nextX = prevX + nextFacing * speed * dt;
  let feetY = prev.feetY;
  let groundedWallId = prev.groundedWallId;

  // Keep grounded cleanly on tracked surface roof if it scrolled vertically
  if (groundedWallId) {
    const roof = walls.find((w) => w.id === groundedWallId);
    if (!roof || !isSurfaceReachable(roof, viewport)) {
      groundedWallId = null;
      return {
        ...prev,
        x: clamp(nextX, minX, maxX),
        mode: 'falling',
        vy: 0,
        groundedWallId: null,
        fallStartY: feetY,
        wasUserDropped: false,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        jumpCooldownSec,
        wallIgnoreId,
        wallIgnoreTimerSec,
        lastDropSeq,
      };
    }

    feetY = roof.top;

    // Reached left or right ledge edge of the card/box platform
    if (nextX < roof.left + 8 || nextX > roof.right - 8) {
      let rEdge: number;
      [rEdge, sparkSeed] = nextRand(sparkSeed);
      if (rEdge < 0.45 && feetY < floorY - 40) {
        // Climb down opposite wall edge gracefully
        const side: 'left' | 'right' = nextX < roof.left + 8 ? 'left' : 'right';
        const climbX = getWallHuggingX(side === 'left' ? roof.left : roof.right, side, heightPx, minX, maxX);
        return {
          ...prev,
          x: climbX,
          feetY: roof.top + 16,
          vx: 0,
          vy: 120,
          facing: side === 'left' ? 1 : -1,
          mode: 'climbing',
          activeWallId: roof.id,
          activeWallSide: side,
          climbingDir: 1,
          groundedWallId: null,
          heightPx,
          sparks,
          sparkSeed,
          blinkTimerSec,
          jumpCooldownSec,
          wallIgnoreId,
          wallIgnoreTimerSec,
          lastDropSeq,
        };
      } else if (rEdge < 0.75) {
        // Step off card roof cleanly and drop back down without getting mad (small controlled hop)
        return {
          ...prev,
          x: clamp(nextX, minX, maxX),
          feetY: roof.top + 2,
          vx: nextFacing * 95,
          vy: -135,
          groundedWallId: null,
          mode: 'falling',
          fallStartY: roof.top + 2, // Reset so short card hop stays playful unless high drop
          wasUserDropped: false,
          wallIgnoreId: roof.id,
          wallIgnoreTimerSec: 1.1,
          heightPx,
          sparks,
          sparkSeed,
          blinkTimerSec,
          jumpCooldownSec: 0.9,
          lastDropSeq,
        };
      } else {
        // Turn around and patrol across the card roof
        nextFacing = (nextFacing * -1) as 1 | -1;
        nextX = clamp(nextX, roof.left + 12, roof.right - 12);
      }
    }
  } else {
    // Walking along viewport bottom floor
    feetY = floorY;
    if (nextX <= minX) {
      nextX = minX;
      nextFacing = 1;
    } else if (nextX >= maxX) {
      nextX = maxX;
      nextFacing = -1;
    }
  }

  // Side collision with a vertical card or detail-box wall -> immediately latch & climb it!
  const hitWall = findSideWallToClimb(
    nextX,
    prevX,
    feetY,
    nextFacing,
    heightPx,
    walls,
    wallIgnoreId,
    groundedWallId,
    viewport
  );
  if (hitWall) {
    const edgeX = hitWall.side === 'left' ? hitWall.wall.left : hitWall.wall.right;
    const snappedX = getWallHuggingX(edgeX, hitWall.side, heightPx, minX, maxX);
    [sparks, sparkSeed] = emitBurstSparks(
      sparks,
      sparkSeed,
      edgeX,
      feetY - heightPx * 0.4,
      3,
      'cyan',
      48,
      12
    );
    return {
      ...prev,
      x: snappedX,
      feetY: clamp(feetY, hitWall.wall.top + 8, floorY),
      vx: 0,
      vy: -75,
      facing: hitWall.side === 'left' ? 1 : -1,
      mode: 'climbing',
      activeWallId: hitWall.wall.id,
      activeWallSide: hitWall.side,
      climbingDir: -1,
      groundedWallId: null,
      tiltAngle: hitWall.side === 'left' ? 0.24 : -0.24,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  // Thruster hop toward reachable hovering cards above the floor
  if (jumpCooldownSec <= 0) {
    const climbTarget = findJumpClimbCandidate(
      nextX,
      feetY,
      nextFacing,
      walls,
      wallIgnoreId,
      groundedWallId,
      viewport
    );
    let rHop: number;
    [rHop, sparkSeed] = nextRand(sparkSeed);
    if (climbTarget && rHop < dt * 2.4) {
      const targetEdgeX = nextFacing === 1 ? climbTarget.left : climbTarget.right;
      const dxEdge = targetEdgeX - nextX;
      const launchVx = clamp(dxEdge * 2.6, -240, 240) || nextFacing * 115;
      const needHeight = Math.max(80, feetY - (climbTarget.bottom - 24));
      const launchVy = -clamp(Math.sqrt(2 * GRAVITY_PX_SEC2 * needHeight) * 1.06, 460, 860);
      [sparks, sparkSeed] = emitBurstSparks(sparks, sparkSeed, nextX, feetY, 7, 'cyan', 95, 30);

      return {
        ...prev,
        x: nextX,
        feetY: feetY - 2,
        vx: launchVx,
        vy: launchVy,
        facing: nextFacing,
        mode: 'jumping',
        groundedWallId: null,
        fallStartY: feetY,
        wasUserDropped: false,
        jumpCooldownSec: 2.2,
        heightPx,
        sparks,
        sparkSeed,
        blinkTimerSec,
        wallIgnoreId,
        wallIgnoreTimerSec,
        lastDropSeq,
      };
    }
  }

  // Rare brief idle scan pause so the robot feels alive and observant
  let rPause: number;
  [rPause, sparkSeed] = nextRand(sparkSeed);
  if (rPause < dt * 0.14) {
    return {
      ...prev,
      x: nextX,
      feetY,
      facing: nextFacing,
      mode: 'idle',
      idleTimerSec: 0.55 + rPause * 3.0,
      vx: 0,
      groundedWallId,
      heightPx,
      sparks,
      sparkSeed,
      blinkTimerSec,
      jumpCooldownSec,
      wallIgnoreId,
      wallIgnoreTimerSec,
      lastDropSeq,
    };
  }

  return {
    ...prev,
    x: nextX,
    feetY,
    vx: nextFacing * speed,
    vy: 0,
    facing: nextFacing,
    mode: 'walking',
    groundedWallId,
    walkCycle: prev.walkCycle + dt * 4.4,
    tiltAngle: nextFacing * 0.02,
    heightPx,
    sparks,
    sparkSeed,
    blinkTimerSec,
    jumpCooldownSec,
    wallIgnoreId,
    wallIgnoreTimerSec,
    lastDropSeq,
  };
}
