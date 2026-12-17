import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Mail, X } from 'lucide-react';
import { profileData } from '../../data/profile';
import { GithubIcon, LinkedinIcon, WhatsappIcon } from '../ui/Icons';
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
import { playSonarPing, playSuccessChime, playUiTick } from '../../utils/soundEngine';
import { selectContextualHint, type GuideGesture, type GuideHint } from '../../utils/visitorGuide';

interface HumanoidRobotStageProps {
  calmMode?: boolean;
  dropImpulseSeq?: number;
  activeSection?: string;
  onNavigate?: (sectionId: string) => void;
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
    if (sp.tone === 'cyan') {
      ctx.fillStyle = `rgba(56, 189, 248, ${(ratio * 0.85).toFixed(3)})`;
      ctx.shadowColor = 'rgba(56, 189, 248, 0.75)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * ratio, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(226, 232, 240, ${(ratio * 0.45).toFixed(3)})`;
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
    g.addColorStop(0, 'rgba(220, 32, 52, 0.16)');
    g.addColorStop(0.45, 'rgba(110, 14, 24, 0.08)');
  } else {
    const breathe = 0.13 + Math.sin(timeSec * 1.2) * 0.02;
    g.addColorStop(0, `rgba(210, 28, 52, ${breathe.toFixed(3)})`);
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
  guideGesture: GuideGesture,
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
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.shadowColor = 'rgba(56, 189, 248, 0.75)';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(wx, clamp(state.feetY - 58 * s, activeWall.top, activeWall.bottom));
      ctx.lineTo(wx, clamp(state.feetY, activeWall.top, activeWall.bottom));
      ctx.stroke();
      ctx.restore();
    }
  }

  // Soft ground shadow directly below robot when grounded or near floor
  const floorDist = isAirborne ? 16 : 0;
  if (!isClimbing) {
    ctx.save();
    ctx.fillStyle = hovered
      ? 'rgba(56, 189, 248, 0.25)'
      : isAngry
        ? 'rgba(255, 36, 56, 0.2)'
        : 'rgba(0, 0, 0, 0.5)';
    ctx.beginPath();
    ctx.ellipse(
      state.x,
      state.feetY + 2 * s,
      (hovered ? 21 : 15) * s * (1 - floorDist * 0.01),
      4.0 * s,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();
  }

  // Pose joint angles tuned for slow natural walking, calm angry spin, and expressive hand guides
  let bobY = 0;
  let lHip = 0;
  let lKnee = 0.08;
  let rHip = 0;
  let rKnee = 0.08;
  let lShoulder = 0;
  let lElbow = -0.25;
  let rShoulder = 0;
  let rElbow = -0.25;

  if (state.mode === 'walking') {
    const wc = state.walkCycle;
    bobY = Math.abs(Math.sin(wc)) * -1.6 * s;
    lHip = Math.sin(wc) * 0.34;
    lKnee = Math.max(0.05, -Math.cos(wc) * 0.38 + 0.14);
    rHip = -Math.sin(wc) * 0.34;
    rKnee = Math.max(0.05, Math.cos(wc) * 0.38 + 0.14);
    lShoulder = -Math.sin(wc) * 0.26;
    lElbow = -0.22 - Math.max(0, Math.sin(wc)) * 0.16;
    rShoulder = Math.sin(wc) * 0.26;
    rElbow = -0.22 - Math.max(0, -Math.sin(wc)) * 0.16;
  } else if (isClimbing) {
    // Athletic rock-climber pose: legs lift forward into wall edge, opposite arms reach & pull down
    const cc = state.climbCycle;
    const isGoingUp = state.climbingDir === -1;
    bobY = Math.sin(cc * 2) * 1.1 * s;
    if (isGoingUp) {
      lHip = 0.72 + Math.sin(cc) * 0.42;
      lKnee = 1.04 + Math.sin(cc) * 0.3;
      rHip = 0.72 - Math.sin(cc) * 0.42;
      rKnee = 1.04 - Math.sin(cc) * 0.3;
      lShoulder = -2.25 + Math.sin(cc) * 0.52;
      lElbow = 0.78 - Math.sin(cc) * 0.2;
      rShoulder = -2.25 - Math.sin(cc) * 0.52;
      rElbow = 0.78 + Math.sin(cc) * 0.2;
    } else {
      lHip = 0.52 + Math.sin(cc) * 0.32;
      lKnee = 0.88 - Math.sin(cc) * 0.24;
      rHip = 0.52 - Math.sin(cc) * 0.32;
      rKnee = 0.88 + Math.sin(cc) * 0.24;
      lShoulder = -1.75 - Math.sin(cc) * 0.36;
      lElbow = 0.65;
      rShoulder = -1.75 + Math.sin(cc) * 0.36;
      rElbow = 0.65;
    }
  } else if (isDragging) {
    const wc = state.walkCycle;
    lHip = Math.sin(wc) * 0.38 - 0.1;
    lKnee = 0.42 + Math.cos(wc) * 0.22;
    rHip = -Math.sin(wc) * 0.38 - 0.1;
    rKnee = 0.42 - Math.cos(wc) * 0.22;
    lShoulder = -2.0 + Math.sin(wc * 0.9) * 0.2;
    lElbow = -0.35;
    rShoulder = -1.9 - Math.sin(wc * 0.9) * 0.2;
    rElbow = -0.35;
  } else if (state.mode === 'falling' || state.mode === 'jumping') {
    lHip = -0.18;
    lKnee = 0.32;
    rHip = 0.16;
    rKnee = 0.28;
    lShoulder = state.mode === 'jumping' ? -1.45 : -1.9;
    lElbow = -0.4;
    rShoulder = state.mode === 'jumping' ? -1.35 : -1.8;
    rElbow = -0.4;
  } else if (isAngry) {
    // Calm, steady grounded stance while head rotates slowly and smoothly — zero exaggerated stomping
    bobY = 0;
    lHip = 0.06;
    lKnee = 0.12;
    rHip = -0.06;
    rKnee = 0.12;
    lShoulder = 0.18;
    lElbow = 0.85;
    rShoulder = 0.18;
    rElbow = 0.85;
  } else {
    // Calm idle gentle breath
    bobY = Math.sin(timeSec * 2.1) * 0.9 * s;
    lShoulder = -0.08 + Math.sin(timeSec * 1.8) * 0.05;
    rShoulder = 0.08 - Math.sin(timeSec * 1.8) * 0.05;
  }

  // Blend subtle guide hand gestures into front arm during friendly walking/idling
  if ((state.mode === 'walking' || state.mode === 'idle') && guideGesture !== 'none') {
    if (guideGesture === 'wave' || guideGesture === 'invite') {
      lShoulder = -1.75 + Math.sin(timeSec * 3.8) * 0.22;
      lElbow = -0.55;
    } else if (guideGesture === 'pointDown') {
      lShoulder = -0.78 + Math.sin(timeSec * 2.4) * 0.08;
      lElbow = -0.14;
    } else if (guideGesture === 'pointRight') {
      lShoulder = -1.38 + Math.sin(timeSec * 2.4) * 0.06;
      lElbow = -0.12;
    }
  }

  const squashScaleY = 1 - state.squash * 0.32;
  const squashScaleX = 1 + state.squash * 0.2;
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
  ctx.shadowBlur = isAngry ? 9 : 7;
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

  // Smooth 360° Depth Turn: Front OLED Visor vs Back Exhaust Vent Plate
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

    // Expressive LED Eyes + Smile / Angry Frown inside Visor
    ctx.shadowColor = accent;
    ctx.shadowBlur = isAngry ? 8 : 5;
    if (isAngry) {
      // Clear calm crimson angry expression: furrowed angled brows + stern frown (no harsh zig-zag)
      ctx.strokeStyle = '#ff2438';
      ctx.lineWidth = 1.8 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.2 * s, -3.1 * s);
      ctx.lineTo(-1.4 * s, -1.3 * s);
      ctx.moveTo(5.2 * s, -3.1 * s);
      ctx.lineTo(1.4 * s, -1.3 * s);
      ctx.stroke();

      ctx.fillStyle = '#ff2438';
      ctx.beginPath();
      ctx.arc(-3.2 * s, -0.7 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.arc(3.2 * s, -0.7 * s, 1.3 * s, 0, Math.PI * 2);
      ctx.fill();

      // Subtle angry frown arc
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.arc(0, 4.4 * s, 3.0 * s, 1.2 * Math.PI, 1.8 * Math.PI);
      ctx.stroke();
    } else if (isDragging) {
      // Wide startled circles while picked up
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5 * s;
      ctx.beginPath();
      ctx.arc(-3.1 * s, -0.6 * s, 2.0 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(3.4 * s, -0.6 * s, 2.0 * s, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      // Friendly Walking / Guiding Visor: warm glowing cyan eyes + cheerful friendly smile!
      if (state.blinkTimerSec < 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.4 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-4.6 * s, -1.8 * s);
        ctx.lineTo(-1.6 * s, -1.8 * s);
        ctx.moveTo(1.8 * s, -1.8 * s);
        ctx.lineTo(4.8 * s, -1.8 * s);
        ctx.stroke();
      } else if (guideGesture === 'wave' || guideGesture === 'invite') {
        // Cheerful happy ^ ^ eyes while waving / inviting
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-3.1 * s, -1.2 * s, 1.6 * s, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(3.3 * s, -1.2 * s, 1.6 * s, 1.15 * Math.PI, 1.85 * Math.PI);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#38bdf8';
        drawRoundedRectPath(ctx, -4.6 * s, -3.6 * s, 3.0 * s, 3.2 * s, 1.2 * s);
        ctx.fill();
        drawRoundedRectPath(ctx, 1.8 * s, -3.6 * s, 3.0 * s, 3.2 * s, 1.2 * s);
        ctx.fill();
      }

      // Friendly curved LED smile
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.45 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0.1 * s, 1.1 * s, 3.4 * s, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Back of slowly spinning head shows metallic cooling slots + rear LED
    ctx.fillStyle = '#334155';
    drawRoundedRectPath(ctx, -6 * s, -4 * s, 12 * s, 8 * s, 2.2 * s);
    ctx.fill();
    ctx.fillStyle = isAngry ? '#ff2438' : '#38bdf8';
    ctx.fillRect(-3.5 * s, -1 * s, 7 * s, 2.2 * s);
  }

  // Ear servo pods
  ctx.fillStyle = isAngry ? '#ff2438' : '#475569';
  drawRoundedRectPath(ctx, -domeW * 0.5 - 2 * s, -3.5 * s, 3.5 * s, 7 * s, 1.5 * s);
  ctx.fill();
  ctx.restore();

  // Gentle subtle rotation halo line during slow angry spin (no harsh stars/spikes)
  if (isAngry) {
    ctx.save();
    ctx.translate(0, headCenterY - 12 * s);
    ctx.strokeStyle = 'rgba(255, 56, 72, 0.55)';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.ellipse(0, 2 * s, 12 * s, 3.2 * s, 0, state.headSpinAngle, state.headSpinAngle + Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  // Front Leg + Boot drawn in front of torso
  const frontLeg = calcLimb(hipX + 2.5 * s, hipY, lHip, thighLen, -lKnee, shinLen);
  drawJointedLimbSegment(ctx, hipX + 2.5 * s, hipY, frontLeg.midX, frontLeg.midY, 5.6 * s, true, isAngry);
  drawJointedLimbSegment(ctx, frontLeg.midX, frontLeg.midY, frontLeg.endX, frontLeg.endY, 4.8 * s, true, isAngry);
  drawBoot(ctx, frontLeg.endX, frontLeg.endY, 1, s, true, accent, 0);

  // Front Arm + Twin-Prong Gripper Claw drawn in front of torso (reflects expressive hand movement!)
  const frontArm = calcLimb(shoulderX + 2.5 * s, shoulderY, -lShoulder, upperArmLen, -lElbow, forearmLen);
  drawJointedLimbSegment(ctx, shoulderX + 2.5 * s, shoulderY, frontArm.midX, frontArm.midY, 4.5 * s, true, isAngry);
  drawJointedLimbSegment(ctx, frontArm.midX, frontArm.midY, frontArm.endX, frontArm.endY, 3.9 * s, true, isAngry);

  // Articulated 2-prong robotic claw / expressive hand
  ctx.save();
  ctx.translate(frontArm.endX, frontArm.endY);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.7 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(3.4 * s, 2.8 * s);
  ctx.moveTo(0, 0);
  ctx.lineTo(-2.4 * s, 3.2 * s);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

export function HumanoidRobotStage({
  calmMode = false,
  dropImpulseSeq = 0,
  activeSection = 'hero',
  onNavigate,
}: HumanoidRobotStageProps) {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitboxRef = useRef<HTMLButtonElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);

  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  const [isDraggingState, setIsDraggingState] = useState(false);
  const [isHoveredState, setIsHoveredState] = useState(false);
  const [robotModeLabel, setRobotModeLabel] = useState<RobotMode>('walking');

  // Intermittent interaction-aware guide state (stays hidden cleanly unless user misses content or connects)
  const visitedSectionsRef = useRef<Set<string>>(new Set(['hero']));
  const exploredSkillsRef = useRef(false);
  const exploredProjectsRef = useRef(false);
  const interactedContactRef = useRef(false);
  const activeSectionRef = useRef(activeSection);
  activeSectionRef.current = activeSection;

  const [activeHint, setActiveHint] = useState<GuideHint | null>(null);
  const lastHintIdRef = useRef<string | null>(null);
  const lastInteractionMsRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0);

  const isDraggingRef = useRef(false);
  const enteredDraggingRef = useRef(false);
  const isHoveredRef = useRef(false);
  const tooltipHoveredRef = useRef(false);
  const guideGestureRef = useRef<GuideGesture>('none');
  const lastTooltipAnchorRef = useRef<{ x: number; y: number }>({ x: -999, y: -999 });

  const dragInputRef = useRef<RobotDragInput>({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    dropSeq: 0,
    calmMode: false,
  });

  // Track section visits & genuine feature engagement inside #skills / #projects / #contact
  useEffect(() => {
    if (!activeSection) return;
    visitedSectionsRef.current.add(activeSection);
    lastInteractionMsRef.current = performance.now();

    if (activeSection === 'contact' && !interactedContactRef.current) {
      const contactHint = selectContextualHint({
        activeSection: 'contact',
        visitedSections: visitedSectionsRef.current,
        interactedContact: false,
      });
      if (contactHint) {
        lastHintIdRef.current = contactHint.id;
        setActiveHint(contactHint);
      }
    }
  }, [activeSection]);

  useEffect(() => {
    const handleEngagement = (e: Event) => {
      lastInteractionMsRef.current = performance.now();
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (target.closest('#skills button')) exploredSkillsRef.current = true;
      if (target.closest('#projects a, #projects button')) exploredProjectsRef.current = true;
      if (target.closest('#contact form, #contact a')) interactedContactRef.current = true;
    };

    const handleScrollNote = () => {
      lastInteractionMsRef.current = performance.now();
    };

    window.addEventListener('click', handleEngagement, true);
    window.addEventListener('focusin', handleEngagement, true);
    window.addEventListener('scroll', handleScrollNote, { passive: true });
    return () => {
      window.removeEventListener('click', handleEngagement, true);
      window.removeEventListener('focusin', handleEngagement, true);
      window.removeEventListener('scroll', handleScrollNote);
    };
  }, []);

  // Intermittent randomized popup loop when visitor misses unexplored areas (auto-fades cleanly!)
  useEffect(() => {
    let showTimer = 0;
    let hideTimer = 0;

    const scheduleNextHint = (initialPass: boolean) => {
      // First organic check ~6.5–9.5s if user hasn't scrolled far; subsequent checks ~14–22s randomly
      const delayMs = initialPass
        ? 6500 + Math.random() * 3000
        : 14000 + Math.random() * 8000;

      showTimer = window.setTimeout(() => {
        const idleSinceInteraction = performance.now() - lastInteractionMsRef.current;
        if (
          !isDraggingRef.current &&
          !tooltipHoveredRef.current &&
          !document.querySelector('[role="dialog"]') &&
          idleSinceInteraction >= 2200
        ) {
          const picked = selectContextualHint({
            activeSection: activeSectionRef.current,
            visitedSections: visitedSectionsRef.current,
            exploredSkillsDetail: exploredSkillsRef.current,
            exploredProjects: exploredProjectsRef.current,
            interactedContact: interactedContactRef.current,
            lastHintId: lastHintIdRef.current,
            pickSeed: Math.floor(Math.random() * 97),
          });
          if (picked) {
            lastHintIdRef.current = picked.id;
            setActiveHint(picked);
            const stayMs = picked.showContactLinks ? 8200 : 4800;
            hideTimer = window.setTimeout(() => {
              if (!tooltipHoveredRef.current) {
                setActiveHint((curr) => (curr?.id === picked.id ? null : curr));
              }
            }, stayMs);
          }
        }
        scheduleNextHint(false);
      }, delayMs);
    };

    scheduleNextHint(true);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  // Auto-hide active hint briefly after display if it was triggered at #contact
  useEffect(() => {
    if (!activeHint || !activeHint.showContactLinks) return;
    const t = window.setTimeout(() => {
      if (!tooltipHoveredRef.current) setActiveHint(null);
    }, 8200);
    return () => window.clearTimeout(t);
  }, [activeHint]);

  useEffect(() => {
    if (dropImpulseSeq > 0) {
      dragInputRef.current.dropSeq = dropImpulseSeq;
    }
  }, [dropImpulseSeq]);

  guideGestureRef.current =
    activeHint && robotModeLabel !== 'angrySpin' && robotModeLabel !== 'dragging'
      ? activeHint.gesture
      : 'none';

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
      dragInputRef.current.vx = clamp(dx / dtDrag, -1200, 1200);
      dragInputRef.current.vy = clamp(dy / dtDrag, -1200, 1200);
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

      // Synchronize invisible pointer drag hitbox tightly over the compact mini robot
      const hitbox = hitboxRef.current;
      if (hitbox) {
        const boxW = Math.round(ROBOT_HALF_WIDTH_PX * 3.5);
        const boxH = Math.round(state.heightPx + 12);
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

      // Synchronize subtle companion prompt bubble smoothly (frozen cleanly while cursor hovers it!)
      const tip = tooltipRef.current;
      if (tip && !tooltipHoveredRef.current) {
        const tipW = tip.offsetWidth || 226;
        const tipH = tip.offsetHeight || 64;
        const wallOffset =
          state.activeWallSide === 'left'
            ? -tipW * 0.86
            : state.activeWallSide === 'right'
              ? -tipW * 0.14
              : -tipW * 0.5;
        const targetLeft = clamp(
          Math.round(state.x + wallOffset),
          12,
          Math.max(12, width - tipW - 12)
        );
        const aboveBotY = state.feetY - state.heightPx - tipH - 18;
        const targetTop =
          aboveBotY >= 74
            ? aboveBotY
            : clamp(Math.round(state.feetY - tipH * 0.5), 74, Math.max(74, height - tipH - 12));

        const prev = lastTooltipAnchorRef.current;
        if (
          prev.x < 0 ||
          Math.abs(prev.x - targetLeft) > 22 ||
          Math.abs(prev.y - targetTop) > 16
        ) {
          lastTooltipAnchorRef.current = { x: targetLeft, y: targetTop };
          tip.style.transform = `translate3d(${targetLeft}px, ${targetTop}px, 0)`;
        }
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
      drawArticulatedMiniHumanoid(
        fgCtx,
        state,
        cachedWalls,
        isHoveredRef.current,
        guideGestureRef.current,
        t
      );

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

  const showGuideBubble =
    Boolean(activeHint) &&
    !isDraggingState &&
    robotModeLabel !== 'angrySpin' &&
    robotModeLabel !== 'dragging';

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
          aria-label="Interactive mini humanoid robot — drag and drop or click to explore sections"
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
            } else if (activeHint) {
              setActiveHint(null);
            } else {
              const onDemand = selectContextualHint({
                activeSection: activeSectionRef.current,
                visitedSections: visitedSectionsRef.current,
                exploredSkillsDetail: exploredSkillsRef.current,
                exploredProjects: exploredProjectsRef.current,
                interactedContact: interactedContactRef.current,
                lastHintId: lastHintIdRef.current,
                pickSeed: Math.floor(Math.random() * 97),
              });
              if (onDemand) {
                lastHintIdRef.current = onDemand.id;
                setActiveHint(onDemand);
              }
            }
          }}
          className={`pointer-events-auto absolute top-0 left-0 bg-transparent border-0 p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-xl ${
            isDraggingState ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {(isHoveredState || isDraggingState || robotModeLabel === 'angrySpin') && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap px-1 py-0.5 rounded text-[8px] font-mono font-bold uppercase tracking-wider border backdrop-blur-sm ${
                robotModeLabel === 'angrySpin'
                  ? 'bg-red-950/85 border-red-500 text-red-200'
                  : isDraggingState
                    ? 'bg-sky-950/85 border-sky-400 text-sky-200'
                    : 'bg-black/80 border-neutral-700 text-neutral-200'
              }`}
            >
              {robotModeLabel === 'angrySpin'
                ? 'ANGRY'
                : isDraggingState
                  ? 'HOLDING'
                  : 'DRAG'}
            </span>
          )}
        </button>

        {/* Intermittent Contextual Tour Tooltip & Final Contact Connect Invitation */}
        <div
          ref={tooltipRef}
          data-testid="robot-guide-tooltip"
          onMouseEnter={() => {
            tooltipHoveredRef.current = true;
          }}
          onMouseLeave={() => {
            tooltipHoveredRef.current = false;
          }}
          className={`absolute top-0 left-0 max-w-[232px] rounded-2xl bg-neutral-950/90 backdrop-blur-md border px-2.5 py-2 shadow-[0_8px_24px_rgba(0,0,0,0.65)] font-mono transition-[transform,opacity] duration-300 ease-out ${
            activeHint?.showContactLinks ? 'border-sky-400/50' : 'border-neutral-800/90'
          } ${
            showGuideBubble
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        >
          {activeHint && (
            <>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white leading-snug">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0 shadow-[0_0_6px_#38bdf8]" />
                  <span>{activeHint.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setActiveHint(null);
                  }}
                  aria-label="Hide guide prompt"
                  className="p-0.5 text-neutral-400 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              {activeHint.showContactLinks ? (
                <div className="mt-2 pt-2 border-t border-neutral-800/80 flex flex-wrap items-center gap-1.5 text-[10px]">
                  <a
                    href={`mailto:${profileData.email}`}
                    onClick={() => {
                      interactedContactRef.current = true;
                      playSuccessChime();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white text-black font-bold hover:bg-neutral-200 transition-colors"
                    title="Send direct Email"
                  >
                    <Mail className="w-3 h-3" />
                    <span>Email</span>
                  </a>
                  <a
                    href={profileData.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      interactedContactRef.current = true;
                      playUiTick();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-200 hover:text-white hover:border-white transition-colors"
                    title="Connect on LinkedIn"
                  >
                    <LinkedinIcon className="w-3 h-3" />
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href={profileData.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      interactedContactRef.current = true;
                      playUiTick();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-200 hover:text-white hover:border-white transition-colors"
                    title="View GitHub"
                  >
                    <GithubIcon className="w-3 h-3" />
                    <span>GitHub</span>
                  </a>
                  {profileData.whatsapp && (
                    <a
                      href={profileData.whatsapp}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        interactedContactRef.current = true;
                        playUiTick();
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-700 text-neutral-200 hover:text-white hover:border-white transition-colors"
                      title="Message on WhatsApp"
                    >
                      <WhatsappIcon className="w-3 h-3" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              ) : (
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSuccessChime();
                      onNavigate?.(activeHint.targetSectionId);
                      setActiveHint(null);
                    }}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    <span>{activeHint.ctaLabel}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playUiTick();
                      setActiveHint(null);
                    }}
                    className="text-[9px] text-neutral-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
