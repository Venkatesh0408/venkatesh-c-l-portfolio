import { useEffect, useRef, useState } from 'react';
import {
  clamp,
  createInitialRobotState,
  getFloorY,
  ROBOT_HALF_WIDTH_PX,
  stepRobotKinematics,
  type ClimbWallRect,
  type RobotDragInput,
  type RobotMode,
  type RobotSpark,
  type RobotState,
} from '../../utils/robotKinematics';
import { playSonarPing, playUiTick } from '../../utils/soundEngine';

interface HumanoidRobotStageProps {
  calmMode?: boolean;
  dropImpulseSeq?: number;
}

function collectClimbWalls(): ClimbWallRect[] {
  if (typeof document === 'undefined') return [];
  const vh = window.innerHeight;
  const vw = window.innerWidth;
  const walls: ClimbWallRect[] = [];

  const cardEls = document.querySelectorAll('[data-glass-card], .hud-panel');
  cardEls.forEach((el, idx) => {
    if (el.closest('[role="dialog"]')) return;
    const r = el.getBoundingClientRect();
    if (r.width < 80 || r.height < 40) return;
    if (r.bottom < 68 || r.top > vh - 12 || r.right < 20 || r.left > vw - 20) return;
    walls.push({
      id: `card-${idx}`,
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      kind: 'card',
    });
  });

  // Individual detail/form entry boxes act as climbable inner ledges & walls when interacted with
  const inputEls = document.querySelectorAll(
    '#contact form input[type="text"], #contact form input[type="email"], #contact form textarea'
  );
  inputEls.forEach((el, idx) => {
    if (el.closest('[role="dialog"]')) return;
    const r = el.getBoundingClientRect();
    if (r.width < 80 || r.height < 28) return;
    if (r.bottom < 68 || r.top > vh - 12) return;
    walls.push({
      id: `input-${idx}`,
      left: r.left,
      top: r.top,
      right: r.right,
      bottom: r.bottom,
      kind: 'input',
    });
  });

  return walls;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawJointedLimbSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  isForeground: boolean,
  angry: boolean
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = isForeground ? '#1e293b' : '#0f172a';
  ctx.lineWidth = thickness + 1.8;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  if (isForeground) {
    grad.addColorStop(0, '#f1f5f9');
    grad.addColorStop(1, '#94a3b8');
  } else {
    grad.addColorStop(0, '#94a3b8');
    grad.addColorStop(1, '#475569');
  }
  ctx.strokeStyle = grad;
  ctx.lineWidth = thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  // Joint servo ring accent
  ctx.fillStyle = isForeground ? (angry ? '#ff2a3c' : '#38bdf8') : '#64748b';
  ctx.beginPath();
  ctx.arc(x1, y1, thickness * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBoot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  s: number,
  isForeground: boolean,
  accentColor: string,
  ankleAngle: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ankleAngle);
  if (facing < 0) ctx.scale(-1, 1);

  drawRoundedRectPath(ctx, -4.5 * s, -2 * s, 12.5 * s, 6.2 * s, 2.5 * s);
  ctx.fillStyle = isForeground ? '#e2e8f0' : '#64748b';
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Magnetic traction sole LED strip
  ctx.fillStyle = accentColor;
  ctx.fillRect(-3.5 * s, 2.8 * s, 10.5 * s, 1.8 * s);
  ctx.restore();
}

function drawSparks(ctx: CanvasRenderingContext2D, sparks: RobotSpark[]): void {
  for (let i = 0; i < sparks.length; i += 1) {
    const sp = sparks[i];
    const ratio = clamp(1 - sp.ageSec / Math.max(sp.lifeSec, 0.01), 0, 1);
    if (ratio <= 0) continue;

    ctx.save();
    if (sp.tone === 'steam') {
      const steamAlpha = ratio * 0.65;
      ctx.fillStyle = `rgba(255, 226, 232, ${steamAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * (1.2 + (1 - ratio) * 1.4), 0, Math.PI * 2);
      ctx.fill();
    } else if (sp.tone === 'angry') {
      ctx.fillStyle = `rgba(255, 38, 56, ${(ratio * 0.92).toFixed(3)})`;
      ctx.shadowColor = 'rgba(255, 24, 42, 0.9)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * ratio, 0, Math.PI * 2);
      ctx.fill();
    } else if (sp.tone === 'cyan') {
      ctx.fillStyle = `rgba(56, 189, 248, ${(ratio * 0.92).toFixed(3)})`;
      ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * ratio, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(226, 232, 240, ${(ratio * 0.55).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * ratio, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawAmbientBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  botX: number,
  botY: number,
  isAngry: boolean,
  timeSec: number
): void {
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, width, height);

  // Follow mini robot softly with ambient telemetry glow behind glass cards
  const r = Math.max(width, height) * 0.45;
  const g = ctx.createRadialGradient(botX, botY, 16, botX, botY, r);
  if (isAngry) {
    g.addColorStop(0, 'rgba(239, 32, 54, 0.24)');
    g.addColorStop(0.45, 'rgba(130, 12, 26, 0.11)');
  } else {
    const breathe = 0.14 + Math.sin(timeSec * 1.4) * 0.025;
    g.addColorStop(0, `rgba(220, 28, 52, ${breathe.toFixed(3)})`);
    g.addColorStop(0.42, 'rgba(30, 58, 92, 0.09)');
  }
  g.addColorStop(1, 'rgba(5, 5, 7, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

function drawArticulatedMiniHumanoid(
  ctx: CanvasRenderingContext2D,
  state: RobotState,
  walls: ClimbWallRect[],
  hovered: boolean,
  timeSec: number
): void {
  const s = state.heightPx / 94;
  const isAngry = state.mode === 'angrySpin';
  const isDragging = state.mode === 'dragging';
  const isClimbing = state.mode === 'climbing';
  const isAirborne = state.mode === 'falling' || state.mode === 'jumping' || isDragging;
  const accent = isAngry ? '#ff2438' : '#38bdf8';

  // Subtle magnetic grip track highlight when scaling a card or detail box wall
  if (isClimbing && state.activeWallId) {
    const activeWall = walls.find((w) => w.id === state.activeWallId);
    if (activeWall) {
      const wx = state.activeWallSide === 'left' ? activeWall.left : activeWall.right;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.9)';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(wx, clamp(state.feetY - 58 * s, activeWall.top, activeWall.bottom));
      ctx.lineTo(wx, clamp(state.feetY, activeWall.top, activeWall.bottom));
      ctx.stroke();
      ctx.restore();
    }
  }

  // Soft ground shadow directly below robot when grounded or falling near floor
  const floorDist = isAirborne ? 18 : 0;
  if (!isClimbing) {
    ctx.save();
    ctx.fillStyle = hovered
      ? 'rgba(56, 189, 248, 0.28)'
      : isAngry
        ? 'rgba(255, 36, 56, 0.25)'
        : 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.ellipse(
      state.x,
      state.feetY + 2 * s,
      (hovered ? 22 : 16) * s * (1 - floorDist * 0.01),
      4.2 * s,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Pose joint angles computed cleanly by state
  let bobY = 0;
  let lHip = 0;
  let lKnee = 0.08;
  let rHip = 0;
  let rKnee = 0.08;
  let lShoulder = 0;
  let lElbow = -0.3;
  let rShoulder = 0;
  let rElbow = -0.3;

  if (state.mode === 'walking') {
    const wc = state.walkCycle;
    bobY = Math.abs(Math.sin(wc)) * -3.5 * s;
    lHip = Math.sin(wc) * 0.62;
    lKnee = Math.max(0.06, -Math.cos(wc) * 0.72 + 0.22);
    rHip = -Math.sin(wc) * 0.62;
    rKnee = Math.max(0.06, Math.cos(wc) * 0.72 + 0.22);
    lShoulder = -Math.sin(wc) * 0.55;
    lElbow = -0.38 - Math.max(0, Math.sin(wc)) * 0.3;
    rShoulder = Math.sin(wc) * 0.55;
    rElbow = -0.38 - Math.max(0, -Math.sin(wc)) * 0.3;
  } else if (isClimbing) {
    const cc = state.climbCycle;
    lHip = -0.55 + Math.sin(cc) * 0.45;
    lKnee = 0.85 - Math.sin(cc) * 0.35;
    rHip = -0.55 - Math.sin(cc) * 0.45;
    rKnee = 0.85 + Math.sin(cc) * 0.35;
    // Reaching alternately up the wall
    lShoulder = -2.2 + Math.cos(cc) * 0.55;
    lElbow = -0.55;
    rShoulder = -2.2 - Math.cos(cc) * 0.55;
    rElbow = -0.55;
  } else if (isDragging) {
    const wc = state.walkCycle;
    lHip = Math.sin(wc) * 0.65 - 0.15;
    lKnee = 0.55 + Math.cos(wc) * 0.35;
    rHip = -Math.sin(wc) * 0.65 - 0.15;
    rKnee = 0.55 - Math.cos(wc) * 0.35;
    // Flailing arms raised in startled grab
    lShoulder = -2.3 + Math.sin(wc * 1.2) * 0.35;
    lElbow = -0.4;
    rShoulder = -2.1 - Math.sin(wc * 1.2) * 0.35;
    rElbow = -0.4;
  } else if (state.mode === 'falling' || state.mode === 'jumping') {
    lHip = -0.25;
    lKnee = 0.42;
    rHip = 0.2;
    rKnee = 0.32;
    lShoulder = state.mode === 'jumping' ? -1.8 : -2.35;
    lElbow = -0.45;
    rShoulder = state.mode === 'jumping' ? -1.6 : -2.15;
    rElbow = -0.45;
  } else if (isAngry) {
    const stomp = Math.abs(Math.sin(state.walkCycle * 1.3));
    bobY = -stomp * 4.5 * s;
    lHip = Math.sin(state.walkCycle * 1.3) * 0.25;
    lKnee = 0.32;
    rHip = -Math.sin(state.walkCycle * 1.3) * 0.25;
    rKnee = 0.32;
    // Clenched trembling fists!
    lShoulder = -0.65 + Math.sin(timeSec * 38) * 0.14;
    lElbow = -1.35;
    rShoulder = -0.7 + Math.cos(timeSec * 38) * 0.14;
    rElbow = -1.35;
  } else {
    // Idle breathing bounce
    bobY = Math.sin(timeSec * 3.1) * 1.4 * s;
    lShoulder = -0.1 + Math.sin(timeSec * 2.2) * 0.06;
    rShoulder = 0.1 - Math.sin(timeSec * 2.2) * 0.06;
  }

  const squashScaleY = 1 - state.squash * 0.38;
  const squashScaleX = 1 + state.squash * 0.26;
  const thighLen = 16.5 * s;
  const shinLen = 16.5 * s;
  const upperArmLen = 12 * s;
  const forearmLen = 12 * s;

  ctx.save();
  ctx.translate(state.x, state.feetY);
  ctx.scale(squashScaleX, squashScaleY);
  ctx.rotate(state.tiltAngle);
  if (state.facing < 0) ctx.scale(-1, 1);

  const hipX = 0;
  const hipY = -36 * s + bobY;
  const shoulderX = 1.5 * s;
  const shoulderY = -58 * s + bobY;

  // Limb endpoint helper (angle 0 = straight down +Y, positive swings forward +X)
  const calcLimb = (ox: number, oy: number, a1: number, l1: number, a2: number, l2: number) => {
    const midX = ox + Math.sin(a1) * l1;
    const midY = oy + Math.cos(a1) * l1;
    const endX = midX + Math.sin(a1 + a2) * l2;
    const endY = midY + Math.cos(a1 + a2) * l2;
    return { midX, midY, endX, endY };
  };

  // Back arm & back leg drawn behind torso
  const backLeg = calcLimb(hipX - 2.5 * s, hipY, rHip, thighLen, -rKnee, shinLen);
  drawJointedLimbSegment(ctx, hipX - 2.5 * s, hipY, backLeg.midX, backLeg.midY, 5.2 * s, false, isAngry);
  drawJointedLimbSegment(ctx, backLeg.midX, backLeg.midY, backLeg.endX, backLeg.endY, 4.4 * s, false, isAngry);
  drawBoot(ctx, backLeg.endX, backLeg.endY, 1, s, false, accent, 0);

  const backArm = calcLimb(shoulderX - 3 * s, shoulderY, -rShoulder, upperArmLen, -rElbow, forearmLen);
  drawJointedLimbSegment(ctx, shoulderX - 3 * s, shoulderY, backArm.midX, backArm.midY, 4.2 * s, false, isAngry);
  drawJointedLimbSegment(ctx, backArm.midX, backArm.midY, backArm.endX, backArm.endY, 3.6 * s, false, isAngry);

  // Armored Torso Chassis
  ctx.save();
  drawRoundedRectPath(ctx, -10.5 * s, shoulderY - 4 * s, 21 * s, 26 * s, 6 * s);
  const torsoGrad = ctx.createLinearGradient(-10 * s, shoulderY - 4 * s, 10 * s, hipY);
  torsoGrad.addColorStop(0, '#f8fafc');
  torsoGrad.addColorStop(0.5, '#cbd5e1');
  torsoGrad.addColorStop(1, '#475569');
  ctx.fillStyle = torsoGrad;
  ctx.fill();
  ctx.strokeStyle = hovered ? '#38bdf8' : isAngry ? '#ff2438' : '#1e293b';
  ctx.lineWidth = hovered ? 1.8 : 1.3;
  ctx.stroke();

  // Chest Telemetry Arc Core
  ctx.shadowColor = accent;
  ctx.shadowBlur = isAngry ? 12 : 8;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(3.5 * s, shoulderY + 8 * s, 3.4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(3.5 * s, shoulderY + 8 * s, 1.4 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head & Articulated 360° Swivel Visor Dome
  const neckY = shoulderY - 6 * s;
  ctx.fillStyle = '#334155';
  ctx.fillRect(-3.2 * s, neckY - 3 * s, 6.4 * s, 6 * s);

  const yaw = state.headSpinAngle;
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const panOffset = sinYaw * 3.5 * s;
  const domeW = 24 * s * (0.88 + 0.12 * Math.abs(cosYaw));
  const domeH = 20.5 * s;
  const headCenterY = neckY - 12 * s;

  ctx.save();
  ctx.translate(panOffset * 0.4, headCenterY);

  // Top telemetry whip antenna
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath();
  ctx.moveTo(-2 * s, -domeH * 0.5);
  ctx.lineTo(-4 * s, -domeH * 0.5 - 7.5 * s);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-4 * s, -domeH * 0.5 - 8 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();

  // Head chassis dome
  drawRoundedRectPath(ctx, -domeW * 0.5, -domeH * 0.5, domeW, domeH, 6.5 * s);
  const headGrad = ctx.createLinearGradient(0, -domeH * 0.5, 0, domeH * 0.5);
  headGrad.addColorStop(0, '#ffffff');
  headGrad.addColorStop(0.6, '#cbd5e1');
  headGrad.addColorStop(1, '#64748b');
  ctx.fillStyle = headGrad;
  ctx.fill();
  ctx.strokeStyle = isAngry ? '#ff2438' : '#1e293b';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // 360° Depth Turn: Front Visor vs Back Exhaust Vent Plate
  if (cosYaw >= -0.08) {
    const faceScaleX = clamp(Math.abs(cosYaw), 0.25, 1);
    const visorShiftX = sinYaw * 4.5 * s + 2.2 * s;
    ctx.save();
    ctx.translate(visorShiftX, 0);
    ctx.scale(faceScaleX, 1);

    // Glossy obsidian OLED visor screen
    drawRoundedRectPath(ctx, -8 * s, -5.8 * s, 16 * s, 11.6 * s, 3.6 * s);
    ctx.fillStyle = '#070b14';
    ctx.fill();
    ctx.strokeStyle = isAngry ? 'rgba(255, 36, 56, 0.7)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Expressive LED Eyes inside Visor
    ctx.shadowColor = accent;
    ctx.shadowBlur = isAngry ? 10 : 6;
    if (isAngry) {
      // Furious crimson > < angled eyes + scowl LED zig-zag
      ctx.strokeStyle = '#ff2438';
      ctx.lineWidth = 2.1 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.2 * s, -2.5 * s);
      ctx.lineTo(-1.8 * s, -0.4 * s);
      ctx.moveTo(5.2 * s, -2.5 * s);
      ctx.lineTo(1.8 * s, -0.4 * s);
      ctx.stroke();

      // Angry glowing mouth grid
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.moveTo(-4 * s, 3.1 * s);
      ctx.lineTo(-2 * s, 1.8 * s);
      ctx.lineTo(0, 3.1 * s);
      ctx.lineTo(2 * s, 1.8 * s);
      ctx.lineTo(4 * s, 3.1 * s);
      ctx.stroke();
    } else if (isDragging) {
      // Wide startled rings while dangling in mid-air
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.arc(-3.1 * s, -0.6 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3.4 * s, -0.6 * s, 2.2 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else if (state.blinkTimerSec < 0) {
      // Natural closed blink line
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.moveTo(-4.8 * s, 0);
      ctx.lineTo(-1.4 * s, 0);
      ctx.moveTo(1.6 * s, 0);
      ctx.lineTo(5 * s, 0);
      ctx.stroke();
    } else {
      // Crisp bright cyan digital eyes
      ctx.fillStyle = '#38bdf8';
      drawRoundedRectPath(ctx, -4.8 * s, -2.3 * s, 3.2 * s, 4.4 * s, 1.4 * s);
      ctx.fill();
      drawRoundedRectPath(ctx, 1.8 * s, -2.3 * s, 3.2 * s, 4.4 * s, 1.4 * s);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // Back of spinning head shows metallic cooling slots + crimson rear LED!
    ctx.fillStyle = '#334155';
    drawRoundedRectPath(ctx, -6 * s, -4 * s, 12 * s, 8 * s, 2.2 * s);
    ctx.fill();
    ctx.fillStyle = isAngry ? '#ff2438' : '#ef4444';
    ctx.fillRect(-3.5 * s, -1 * s, 7 * s, 2.2 * s);
  }

  // Ear servo pods
  ctx.fillStyle = isAngry ? '#ff2438' : '#475569';
  drawRoundedRectPath(ctx, -domeW * 0.5 - 2 * s, -3.5 * s, 3.5 * s, 7 * s, 1.5 * s);
  ctx.fill();
  ctx.restore();

  // Head-spin dizzy halos & comic anger mark during angrySpin
  if (isAngry) {
    ctx.save();
    ctx.translate(0, headCenterY - 14 * s);
    // Swirl motion rings around spinning helmet
    ctx.strokeStyle = 'rgba(255, 56, 72, 0.78)';
    ctx.lineWidth = 1.6 * s;
    ctx.beginPath();
    ctx.ellipse(0, 4 * s, 16 * s, 4.5 * s, 0, Math.sin(timeSec * 16), Math.sin(timeSec * 16) + 4.4);
    ctx.stroke();

    // 3 orbiting dizzy crimson stars
    for (let k = 0; k < 3; k += 1) {
      const a = state.headSpinAngle * 0.7 + (k * Math.PI * 2) / 3;
      const sx = Math.cos(a) * 16 * s;
      const sy = Math.sin(a) * 4.5 * s;
      ctx.fillStyle = k === 0 ? '#ffffff' : '#ff2438';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Comic anger vein pop mark
    const pulse = 1 + Math.sin(timeSec * 22) * 0.14;
    ctx.save();
    ctx.translate(15 * s, -3 * s);
    ctx.scale(pulse, pulse);
    ctx.strokeStyle = '#ff2438';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(-3 * s, -3 * s);
    ctx.quadraticCurveTo(-1 * s, -1 * s, -3 * s, 1 * s);
    ctx.moveTo(3 * s, -3 * s);
    ctx.quadraticCurveTo(1 * s, -1 * s, 3 * s, 1 * s);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  // Front Leg + Boot drawn in front of torso
  const frontLeg = calcLimb(hipX + 2.5 * s, hipY, lHip, thighLen, -lKnee, shinLen);
  drawJointedLimbSegment(ctx, hipX + 2.5 * s, hipY, frontLeg.midX, frontLeg.midY, 5.6 * s, true, isAngry);
  drawJointedLimbSegment(ctx, frontLeg.midX, frontLeg.midY, frontLeg.endX, frontLeg.endY, 4.8 * s, true, isAngry);
  drawBoot(ctx, frontLeg.endX, frontLeg.endY, 1, s, true, accent, 0);

  // Front Arm + Twin-Prong Gripper Claw drawn in front of torso
  const frontArm = calcLimb(shoulderX + 2.5 * s, shoulderY, -lShoulder, upperArmLen, -lElbow, forearmLen);
  drawJointedLimbSegment(ctx, shoulderX + 2.5 * s, shoulderY, frontArm.midX, frontArm.midY, 4.5 * s, true, isAngry);
  drawJointedLimbSegment(ctx, frontArm.midX, frontArm.midY, frontArm.endX, frontArm.endY, 3.9 * s, true, isAngry);

  // Articulated 2-prong robotic claw tip
  ctx.save();
  ctx.translate(frontArm.endX, frontArm.endY);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.7 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(3.5 * s, 3 * s);
  ctx.moveTo(0, 0);
  ctx.lineTo(-2.5 * s, 3.5 * s);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function HumanoidRobotStage({
  calmMode = false,
  dropImpulseSeq = 0,
}: HumanoidRobotStageProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitboxRef = useRef<HTMLButtonElement | null>(null);

  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  const [isDraggingState, setIsDraggingState] = useState(false);
  const [isHoveredState, setIsHoveredState] = useState(false);
  const [robotModeLabel, setRobotModeLabel] = useState<RobotMode>('walking');

  const isDraggingRef = useRef(false);
  const enteredDraggingRef = useRef(false);
  const isHoveredRef = useRef(false);

  const dragInputRef = useRef<RobotDragInput>({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    dropSeq: 0,
    calmMode: false,
  });

  useEffect(() => {
    if (dropImpulseSeq > 0) {
      dragInputRef.current.dropSeq = dropImpulseSeq;
    }
  }, [dropImpulseSeq]);

  useEffect(() => {
    const bgCanvas = bgCanvasRef.current;
    const fgCanvas = fgCanvasRef.current;
    if (!bgCanvas || !fgCanvas) return;

    const bgCtx = bgCanvas.getContext('2d');
    const fgCtx = fgCanvas.getContext('2d');
    if (!bgCtx || !fgCtx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const canvas of [bgCanvas, fgCanvas]) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let state = createInitialRobotState({ width, height });
    let cachedWalls = collectClimbWalls();
    let lastWallScanMs = performance.now();
    let lastTime = performance.now();
    let lastDragMoveMs = performance.now();
    let lastReportedMode: RobotMode = state.mode;
    let rafId = 0;

    const handleWallInvalidate = () => {
      cachedWalls = collectClimbWalls();
      lastWallScanMs = performance.now();
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isDraggingRef.current) return;
      const now = performance.now();
      const dtDrag = Math.max((now - lastDragMoveMs) / 1000, 0.008);
      const dx = e.clientX - dragInputRef.current.x;
      const dy = e.clientY - dragInputRef.current.y;
      dragInputRef.current.vx = clamp(dx / dtDrag, -1400, 1400);
      dragInputRef.current.vy = clamp(dy / dtDrag, -1400, 1400);
      dragInputRef.current.x = e.clientX;
      dragInputRef.current.y = e.clientY;
      lastDragMoveMs = now;
    };

    const endDrag = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      dragInputRef.current.active = false;
      if (!enteredDraggingRef.current) {
        dragInputRef.current.dropSeq = (dragInputRef.current.dropSeq ?? 0) + 1;
      }
      enteredDraggingRef.current = false;
      setIsDraggingState(false);
      playSonarPing();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'r' && e.key !== 'R') return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const tag = document.activeElement?.tagName.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (document.querySelector('[role="dialog"]')) return;
      dragInputRef.current.dropSeq = (dragInputRef.current.dropSeq ?? 0) + 1;
      playSonarPing();
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = reducedMotion ? 0 : Math.min(rawDt, 0.05);

      if (now - lastWallScanMs > 180) {
        cachedWalls = collectClimbWalls();
        lastWallScanMs = now;
      }

      dragInputRef.current.calmMode = calmRef.current || reducedMotion;

      if (dt > 0 || dragInputRef.current.active) {
        state = stepRobotKinematics(state, dragInputRef.current, cachedWalls, Math.max(dt, 0.016), {
          width,
          height,
        });
        if (state.mode === 'dragging') {
          enteredDraggingRef.current = true;
        }
      }

      if (state.mode !== lastReportedMode) {
        lastReportedMode = state.mode;
        setRobotModeLabel(state.mode);
      }

      // Synchronize invisible pointer drag hitbox right over the 2–3cm robot without per-frame React renders
      const hitbox = hitboxRef.current;
      if (hitbox) {
        const boxW = Math.round(ROBOT_HALF_WIDTH_PX * 3.4);
        const boxH = Math.round(state.heightPx + 16);
        const left = clamp(Math.round(state.x - boxW * 0.5), 0, Math.max(0, width - boxW));
        const top = clamp(
          Math.round(state.feetY - state.heightPx - 6),
          0,
          Math.max(0, height - boxH)
        );
        hitbox.style.width = `${boxW}px`;
        hitbox.style.height = `${boxH}px`;
        hitbox.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      }

      const t = now * 0.001;
      const isAngry = state.mode === 'angrySpin';

      drawAmbientBackdrop(
        bgCtx,
        width,
        height,
        state.x,
        clamp(state.feetY - state.heightPx * 0.5, 80, getFloorY({ width, height })),
        isAngry,
        t
      );

      fgCtx.clearRect(0, 0, width, height);
      drawSparks(fgCtx, state.sparks);
      drawArticulatedMiniHumanoid(fgCtx, state, cachedWalls, isHoveredRef.current, t);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleWallInvalidate, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('resize', handleWallInvalidate);
    motionQuery.addEventListener('change', handleMotionChange);

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleWallInvalidate);
      window.removeEventListener('resize', resize);
      window.removeEventListener('resize', handleWallInvalidate);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  const handleBotPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (document.querySelector('[role="dialog"]')) return;
    e.preventDefault();
    e.stopPropagation();

    isDraggingRef.current = true;
    enteredDraggingRef.current = false;
    dragInputRef.current.active = true;
    dragInputRef.current.x = e.clientX;
    dragInputRef.current.y = e.clientY;
    dragInputRef.current.vx = 0;
    dragInputRef.current.vy = 0;
    setIsDraggingState(true);
    playUiTick();
  };

  return (
    <>
      <canvas
        ref={bgCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
      <canvas
        ref={fgCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[35] h-full w-full"
      />
      <div className="pointer-events-none fixed inset-0 z-[36]" data-testid="mini-robot-layer">
        <button
          ref={hitboxRef}
          type="button"
          data-testid="mini-robot-hitbox"
          data-robot-mode={robotModeLabel}
          aria-label="Interactive mini humanoid robot — drag and drop me or drop with R"
          onPointerDown={handleBotPointerDown}
          onPointerEnter={() => {
            isHoveredRef.current = true;
            setIsHoveredState(true);
          }}
          onPointerLeave={() => {
            isHoveredRef.current = false;
            setIsHoveredState(false);
          }}
          onClick={(e) => {
            if (e.detail === 0) {
              dragInputRef.current.dropSeq = (dragInputRef.current.dropSeq ?? 0) + 1;
              playSonarPing();
            }
          }}
          className={`pointer-events-auto absolute top-0 left-0 bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl ${
            isDraggingState ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {(isHoveredState || isDraggingState || robotModeLabel === 'angrySpin') && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider border backdrop-blur-sm ${
                robotModeLabel === 'angrySpin'
                  ? 'bg-red-950/85 border-red-500 text-red-200'
                  : isDraggingState
                    ? 'bg-sky-950/85 border-sky-400 text-sky-200'
                    : 'bg-black/80 border-neutral-700 text-neutral-200'
              }`}
            >
              {robotModeLabel === 'angrySpin'
                ? 'ANGRY // SPINNING!'
                : isDraggingState
                  ? 'HOLDING...'
                  : 'DRAG ME'}
            </span>
          )}
        </button>
      </div>
    </>
  );
}
