import { useEffect, useRef } from 'react';
import {
  clamp,
  computeAuraTendrils,
  createInitialDragonState,
  DRAGON_SEGMENT_COUNT,
  getSpineHalfWidth,
  PULSE_LIFETIME_SEC,
  stepDragonKinematics,
  type AuraTendrilRibbon,
  type BreathParticle,
  type DragonState,
  type DragonTarget,
  type Vec2,
} from '../../utils/dragonKinematics';
import { playSonarPing } from '../../utils/soundEngine';

interface DragonBackgroundProps {
  calmMode?: boolean;
  breathBurstSeq?: number;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

interface ProjectedNode {
  x: number;
  y: number;
  z: number;
  angle: number;
  halfW: number;
  u: number;
  nx: number;
  ny: number;
  tx: number;
  ty: number;
}

function createInitialEmbers(width: number, height: number): EmberSpark[] {
  const count = width < 768 ? 22 : 42;
  const sparks: EmberSpark[] = [];
  for (let i = 0; i < count; i += 1) {
    sparks.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 14,
      vy: -12 - Math.random() * 26,
      size: 0.9 + Math.random() * 2.1,
      alpha: 0.25 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return sparks;
}

function drawSmoothPolyline(ctx: CanvasRenderingContext2D, pts: Vec2[]): void {
  if (pts.length === 0) return;
  if (pts.length === 1) {
    ctx.moveTo(pts[0].x, pts[0].y);
    return;
  }
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const mx = (pts[i].x + pts[i + 1].x) * 0.5;
    const my = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
}

function drawCrimsonAtmosphere(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cx: number,
  cy: number,
  chargeLevel: number,
  breathIntensity: number,
  t: number
): void {
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, width, height);

  // Deep crimson halo pool centered dynamically behind dragon's upper torso
  const baseRadius = Math.max(width, height) * (0.48 + chargeLevel * 0.08 + breathIntensity * 0.06);
  const bgGlow = ctx.createRadialGradient(cx, cy, baseRadius * 0.05, cx, cy, baseRadius);
  const peakAlpha = 0.28 + chargeLevel * 0.14 + breathIntensity * 0.12 + Math.sin(t * 1.4) * 0.03;
  bgGlow.addColorStop(0, `rgba(220, 22, 42, ${peakAlpha.toFixed(3)})`);
  bgGlow.addColorStop(0.35, `rgba(128, 12, 26, ${(peakAlpha * 0.62).toFixed(3)})`);
  bgGlow.addColorStop(0.72, 'rgba(38, 6, 14, 0.18)');
  bgGlow.addColorStop(1, 'rgba(5, 5, 7, 0)');
  ctx.fillStyle = bgGlow;
  ctx.fillRect(0, 0, width, height);

  // Ground horizon scarlet under-wash (matches crimson reflective floor mist)
  const floorGrad = ctx.createLinearGradient(0, height * 0.68, 0, height);
  floorGrad.addColorStop(0, 'rgba(12, 5, 8, 0)');
  floorGrad.addColorStop(0.65, `rgba(148, 12, 28, ${(0.18 + chargeLevel * 0.09).toFixed(3)})`);
  floorGrad.addColorStop(1, `rgba(218, 22, 40, ${(0.28 + chargeLevel * 0.12).toFixed(3)})`);
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, height * 0.68, width, height * 0.32);

  // Subtle smoky ink vignette clouds around edges
  const driftX = Math.sin(t * 0.31) * width * 0.04;
  const smokeGrad = ctx.createRadialGradient(
    width * 0.2 + driftX,
    height * 0.25,
    10,
    width * 0.2 + driftX,
    height * 0.25,
    width * 0.45
  );
  smokeGrad.addColorStop(0, 'rgba(18, 18, 24, 0.42)');
  smokeGrad.addColorStop(1, 'rgba(5, 5, 7, 0)');
  ctx.fillStyle = smokeGrad;
  ctx.fillRect(0, 0, width, height);
}

function drawCrimsonSigilHalo(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  scale: number,
  t: number,
  chargeLevel: number,
  pulseProgress: number | null
): void {
  const sigilRadius = clamp(128 * scale * (1 + chargeLevel * 0.08), 86, 195);
  const pulseBoost = pulseProgress !== null ? Math.sin(pulseProgress * Math.PI) * 0.35 : 0;
  const intensity = clamp(0.68 + chargeLevel * 0.32 + pulseBoost, 0.4, 1.15);

  ctx.save();
  ctx.translate(hx, hy);

  // Soft outer red eclipse glow
  const haloGlow = ctx.createRadialGradient(0, 0, sigilRadius * 0.55, 0, 0, sigilRadius * 1.48);
  haloGlow.addColorStop(0, `rgba(255, 24, 46, ${(0.14 * intensity).toFixed(3)})`);
  haloGlow.addColorStop(0.55, `rgba(215, 16, 36, ${(0.24 * intensity).toFixed(3)})`);
  haloGlow.addColorStop(0.85, `rgba(90, 8, 18, ${(0.1 * intensity).toFixed(3)})`);
  haloGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = haloGlow;
  ctx.beginPath();
  ctx.arc(0, 0, sigilRadius * 1.48, 0, Math.PI * 2);
  ctx.fill();

  // Fractured celestial rune arcs (multiple segmented radii with weathering jitter)
  const slowRot = t * 0.08;
  const arcSegments = [
    { start: -0.35, end: 1.05, r: 1.0, lw: 3.1, alpha: 0.9 },
    { start: 1.24, end: 2.65, r: 0.99, lw: 2.5, alpha: 0.78 },
    { start: 2.86, end: 4.18, r: 1.01, lw: 3.3, alpha: 0.88 },
    { start: 4.42, end: 5.75, r: 0.985, lw: 2.2, alpha: 0.72 },
    // Inner broken ritual ring
    { start: 0.15, end: 1.45, r: 0.88, lw: 1.4, alpha: 0.55 },
    { start: 1.9, end: 3.25, r: 0.885, lw: 1.6, alpha: 0.6 },
    { start: 3.65, end: 5.45, r: 0.875, lw: 1.3, alpha: 0.48 },
  ];

  ctx.save();
  ctx.rotate(slowRot);
  for (let i = 0; i < arcSegments.length; i += 1) {
    const seg = arcSegments[i];
    const r = sigilRadius * seg.r;
    ctx.strokeStyle = `rgba(255, 34, 52, ${clamp(seg.alpha * intensity, 0, 1).toFixed(3)})`;
    ctx.lineWidth = seg.lw * (1 + chargeLevel * 0.25);
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255, 22, 42, 0.85)';
    ctx.shadowBlur = 12 + chargeLevel * 10;

    ctx.beginPath();
    ctx.arc(0, 0, r, seg.start, seg.end);
    ctx.stroke();

    // Jagged plasma crackle sub-arc hugging main arc
    ctx.lineWidth = 1.05;
    ctx.strokeStyle = `rgba(255, 190, 198, ${(0.48 * intensity).toFixed(3)})`;
    ctx.beginPath();
    const steps = 8;
    for (let s = 0; s <= steps; s += 1) {
      const a = seg.start + ((seg.end - seg.start) * s) / steps;
      const jitter = Math.sin(t * 3.1 + i * 2.3 + s * 4.7) * (2.6 + chargeLevel * 2.2);
      const px = Math.cos(a) * (r + jitter);
      const py = Math.sin(a) * (r + jitter);
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // Subtle celestial compass tick notches around ring perimeter
  ctx.shadowBlur = 6;
  ctx.strokeStyle = `rgba(255, 58, 72, ${(0.52 * intensity).toFixed(3)})`;
  ctx.lineWidth = 1.25;
  for (let k = 0; k < 24; k += 1) {
    if (k % 6 === 0 || k % 5 === 2) continue;
    const ang = (k / 24) * Math.PI * 2;
    const rIn = sigilRadius * (k % 2 === 0 ? 0.91 : 0.94);
    const rOut = sigilRadius * (k % 3 === 0 ? 1.06 : 1.02);
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
    ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
    ctx.stroke();
  }
  ctx.restore();

  // Four-point radiant scarlet lens-flare needle needles (fixed cardinal axes + gentle shimmer)
  const flareArms = [
    { angle: 0, len: sigilRadius * (1.28 + chargeLevel * 0.2), thick: 2.8 },
    { angle: Math.PI, len: sigilRadius * (1.24 + chargeLevel * 0.2), thick: 2.6 },
    { angle: -Math.PI * 0.5, len: sigilRadius * (1.42 + chargeLevel * 0.25), thick: 3.1 },
    { angle: Math.PI * 0.5, len: sigilRadius * (1.16 + chargeLevel * 0.18), thick: 2.4 },
  ];

  ctx.shadowColor = 'rgba(255, 24, 44, 0.95)';
  ctx.shadowBlur = 14 + chargeLevel * 12;
  for (const arm of flareArms) {
    const startDist = sigilRadius * 0.62;
    const cos = Math.cos(arm.angle);
    const sin = Math.sin(arm.angle);
    const px = -sin;
    const py = cos;

    // Cross flare perpendicular bloom at ring intersections
    const ix = cos * sigilRadius;
    const iy = sin * sigilRadius;
    const starGlow = ctx.createRadialGradient(ix, iy, 0, ix, iy, 28 + chargeLevel * 16);
    starGlow.addColorStop(0, `rgba(255, 225, 230, ${(0.88 * intensity).toFixed(3)})`);
    starGlow.addColorStop(0.28, `rgba(255, 32, 52, ${(0.68 * intensity).toFixed(3)})`);
    starGlow.addColorStop(1, 'rgba(255, 16, 32, 0)');
    ctx.fillStyle = starGlow;
    ctx.beginPath();
    ctx.arc(ix, iy, 28 + chargeLevel * 16, 0, Math.PI * 2);
    ctx.fill();

    // Needle diamond spike crossing the sigil circumference
    ctx.fillStyle = `rgba(255, 42, 60, ${clamp(0.86 * intensity, 0, 1).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(cos * (startDist * 0.8), sin * (startDist * 0.8));
    ctx.lineTo(ix + px * arm.thick * 2.2, iy + py * arm.thick * 2.2);
    ctx.lineTo(cos * arm.len, sin * arm.len);
    ctx.lineTo(ix - px * arm.thick * 2.2, iy - py * arm.thick * 2.2);
    ctx.closePath();
    ctx.fill();

    // Inner porcelain hot needle
    ctx.fillStyle = `rgba(255, 228, 232, ${(0.72 * intensity).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(cos * (sigilRadius * 0.84), sin * (sigilRadius * 0.84));
    ctx.lineTo(ix + px * arm.thick * 0.7, iy + py * arm.thick * 0.7);
    ctx.lineTo(cos * (sigilRadius * 1.18), sin * (sigilRadius * 1.18));
    ctx.lineTo(ix - px * arm.thick * 0.7, iy - py * arm.thick * 0.7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawTendrilSubset(
  ctx: CanvasRenderingContext2D,
  tendrils: AuraTendrilRibbon[],
  predicate: (avgZ: number) => boolean,
  chargeLevel: number,
  t: number
): void {
  for (let i = 0; i < tendrils.length; i += 1) {
    const td = tendrils[i];
    if (!predicate(td.avgZ) || td.pts.length < 3 || td.sidePts.length < 3) continue;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 0) Wide backlit crimson mist behind tendril so pitch-black smoky ink contrasts dramatically
    ctx.beginPath();
    drawSmoothPolyline(ctx, td.pts);
    ctx.strokeStyle = `rgba(198, 16, 36, ${(0.24 + chargeLevel * 0.16).toFixed(3)})`;
    ctx.lineWidth = (18 + td.widthScale * 16) * (1 + chargeLevel * 0.2);
    ctx.shadowColor = 'rgba(255, 22, 42, 0.85)';
    ctx.shadowBlur = 18 + chargeLevel * 12;
    ctx.stroke();

    // 1) Fiery scarlet outer aura bloom hugging ink whip
    const crimsonAlpha = clamp(0.76 + chargeLevel * 0.24 + td.widthScale * 0.12, 0.45, 0.98);
    ctx.shadowBlur = 12 + chargeLevel * 10;

    ctx.beginPath();
    drawSmoothPolyline(ctx, td.pts);
    ctx.strokeStyle = `rgba(255, 24, 46, ${(crimsonAlpha * 0.78).toFixed(3)})`;
    ctx.lineWidth = (6.5 + td.widthScale * 7.5) * (1 + chargeLevel * 0.18);
    ctx.stroke();

    // 2) Pitch-black smoky flame whip silhouette bounded by pts & sidePts
    ctx.shadowBlur = 4;
    ctx.shadowColor = 'rgba(255, 28, 48, 0.75)';
    ctx.beginPath();
    ctx.moveTo(td.pts[0].x, td.pts[0].y);
    for (let k = 1; k < td.pts.length; k += 1) {
      const ctrl = td.ctrl[Math.min(k - 1, td.ctrl.length - 1)];
      if (ctrl) {
        ctx.quadraticCurveTo(ctrl.x, ctrl.y, td.pts[k].x, td.pts[k].y);
      } else {
        ctx.lineTo(td.pts[k].x, td.pts[k].y);
      }
    }
    for (let k = td.sidePts.length - 1; k >= 0; k -= 1) {
      ctx.lineTo(td.sidePts[k].x, td.sidePts[k].y);
    }
    ctx.closePath();

    const p0 = td.pts[0];
    const pEnd = td.pts[td.pts.length - 1];
    const inkGrad = ctx.createLinearGradient(p0.x, p0.y, pEnd.x, pEnd.y);
    inkGrad.addColorStop(0, 'rgba(6, 6, 10, 0.95)');
    inkGrad.addColorStop(0.65, 'rgba(14, 6, 10, 0.88)');
    inkGrad.addColorStop(1, 'rgba(185, 16, 36, 0.45)');
    ctx.fillStyle = inkGrad;
    ctx.fill();

    // Razor crimson rim edge along leading side of the ink ribbon
    ctx.strokeStyle = `rgba(255, 42, 60, ${clamp(0.78 + chargeLevel * 0.2, 0, 1).toFixed(3)})`;
    ctx.lineWidth = 1.6 + td.widthScale * 1.1;
    ctx.stroke();

    // 3) Lightning-hot inner crimson vein core fading toward tail tip
    ctx.shadowBlur = 8 + Math.sin(t * 6 + i) * 3;
    ctx.beginPath();
    drawSmoothPolyline(ctx, td.pts);
    ctx.strokeStyle = `rgba(255, 148, 160, ${(0.42 + chargeLevel * 0.28).toFixed(3)})`;
    ctx.lineWidth = 0.85 + td.widthScale * 0.7;
    ctx.stroke();

    // 4) Jagged forked sub-spur if present
    if (td.forkCtrl && td.forkTip && td.pts.length > 2) {
      const midIdx = Math.floor(td.pts.length * 0.48);
      const anchor = td.pts[midIdx];
      const backAnchor = td.sidePts[Math.min(midIdx, td.sidePts.length - 1)];

      ctx.shadowColor = 'rgba(255, 24, 46, 0.95)';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.quadraticCurveTo(td.forkCtrl.x, td.forkCtrl.y, td.forkTip.x, td.forkTip.y);
      ctx.quadraticCurveTo(
        (td.forkCtrl.x + backAnchor.x) * 0.5,
        (td.forkCtrl.y + backAnchor.y) * 0.5,
        backAnchor.x,
        backAnchor.y
      );
      ctx.closePath();
      ctx.fillStyle = 'rgba(8, 6, 10, 0.92)';
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 46, 64, ${(0.85 + chargeLevel * 0.15).toFixed(3)})`;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }

    ctx.restore();
  }
}

function drawSicklePlume(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  dirX: number,
  dirY: number,
  normX: number,
  normY: number,
  length: number,
  width: number,
  variant: 'back-dark' | 'mid-silver' | 'front-white',
  crimsonKissAlpha: number
): void {
  const tipX = bx + dirX * length + normX * (length * 0.16);
  const tipY = by + dirY * length + normY * (length * 0.16);
  const ctrl1X = bx + dirX * (length * 0.48) + normX * width;
  const ctrl1Y = by + dirY * (length * 0.48) + normY * width;
  const ctrl2X = bx + dirX * (length * 0.54) - normX * (width * 0.58);
  const ctrl2Y = by + dirY * (length * 0.54) - normY * (width * 0.58);

  const grad = ctx.createLinearGradient(bx, by, tipX, tipY);
  if (variant === 'back-dark') {
    grad.addColorStop(0, '#363a47');
    grad.addColorStop(0.55, '#687185');
    grad.addColorStop(1, '#bfc6d6');
  } else if (variant === 'mid-silver') {
    grad.addColorStop(0, '#a3abbd');
    grad.addColorStop(0.5, '#dde2ee');
    grad.addColorStop(1, '#ffffff');
  } else {
    grad.addColorStop(0, '#d5dae8');
    grad.addColorStop(0.45, '#f6f7fb');
    grad.addColorStop(1, '#ffffff');
  }

  ctx.beginPath();
  ctx.moveTo(bx + normX * (width * 0.32), by + normY * (width * 0.32));
  ctx.quadraticCurveTo(ctrl1X, ctrl1Y, tipX, tipY);
  ctx.quadraticCurveTo(ctrl2X, ctrl2Y, bx - normX * (width * 0.28), by - normY * (width * 0.28));
  ctx.closePath();

  ctx.fillStyle = grad;
  ctx.fill();

  // Soft shadow rib line down the plume center for layered feather realism
  ctx.strokeStyle =
    variant === 'back-dark'
      ? 'rgba(20, 22, 30, 0.45)'
      : variant === 'mid-silver'
        ? 'rgba(72, 78, 96, 0.35)'
        : 'rgba(130, 140, 165, 0.32)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.quadraticCurveTo(
    bx + dirX * (length * 0.48) + normX * (width * 0.14),
    by + dirY * (length * 0.48) + normY * (width * 0.14),
    tipX,
    tipY
  );
  ctx.stroke();

  // Crimson rim light bounce along lower outer blade edge
  if (crimsonKissAlpha > 0.05) {
    ctx.strokeStyle = `rgba(255, 58, 76, ${clamp(crimsonKissAlpha, 0, 0.55).toFixed(3)})`;
    ctx.lineWidth = variant === 'front-white' ? 0.95 : 1.15;
    ctx.beginPath();
    ctx.moveTo(bx - normX * (width * 0.26), by - normY * (width * 0.26));
    ctx.quadraticCurveTo(ctrl2X, ctrl2Y, tipX, tipY);
    ctx.stroke();
  }
}

function drawPainterlySpineBody(
  ctx: CanvasRenderingContext2D,
  nodes: ProjectedNode[],
  scale: number,
  chargeLevel: number,
  t: number
): void {
  if (nodes.length < 4) return;

  const total = nodes.length;
  const kiss = 0.24 + chargeLevel * 0.24;

  // PASS 1: Back-layer swept dark slate feather plumes (sleek 24-deg backward flow, no comb sticking)
  for (let i = 2; i < total - 2; i += 2) {
    const n = nodes[i];
    const sweepBackX = -n.tx;
    const sweepBackY = -n.ty;
    const envScale = n.u < 0.38 ? 1.32 : n.u < 0.74 ? 1.08 : 0.8;
    const featherLen = (24 + n.halfW * 1.85) * envScale;
    const featherWidth = clamp(n.halfW * 0.54, 3.0, 10.5);
    const flutter = Math.sin(t * 4.2 - i * 0.55) * 0.05;

    for (const side of [-1, 1] as const) {
      const dirX = sweepBackX * 0.91 + n.nx * side * (0.4 + flutter * side);
      const dirY = sweepBackY * 0.91 + n.ny * side * (0.4 + flutter * side);
      const len = Math.hypot(dirX, dirY) || 1;
      drawSicklePlume(
        ctx,
        n.x + n.nx * side * (n.halfW * 0.7),
        n.y + n.ny * side * (n.halfW * 0.7),
        dirX / len,
        dirY / len,
        -dirY / len,
        dirX / len,
        featherLen * (side === 1 ? 1.08 : 0.96),
        featherWidth,
        'back-dark',
        kiss * 0.95
      );
    }
  }

  // PASS 2: Smooth volumetric Bezier serpent body with perpendicular cylinder + crimson bounce shading
  const leftChain: Vec2[] = [];
  const rightChain: Vec2[] = [];
  for (let i = 0; i < total; i += 1) {
    const n = nodes[i];
    leftChain.push({ x: n.x + n.nx * n.halfW, y: n.y + n.ny * n.halfW });
    rightChain.push({ x: n.x - n.nx * n.halfW, y: n.y - n.ny * n.halfW });
  }

  // Continuous closed spline fill (base dark charcoal contour halo for crisp contrast)
  ctx.save();
  ctx.shadowColor = `rgba(255, 28, 48, ${(0.22 + chargeLevel * 0.2).toFixed(3)})`;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  drawSmoothPolyline(ctx, leftChain);
  for (let i = rightChain.length - 1; i >= 0; i -= 1) {
    const pt = rightChain[i];
    if (i < rightChain.length - 1 && i > 0) {
      const prev = rightChain[i - 1];
      ctx.quadraticCurveTo(pt.x, pt.y, (pt.x + prev.x) * 0.5, (pt.y + prev.y) * 0.5);
    } else {
      ctx.lineTo(pt.x, pt.y);
    }
  }
  ctx.closePath();
  ctx.fillStyle = '#313542';
  ctx.fill();
  ctx.restore();

  // Segment-by-segment smooth overlapping capsule slabs with cross-section cylindrical gradients
  // Drawn back-to-front or smoothly sequential along spine with zero visible seams
  for (let i = total - 2; i >= 0; i -= 1) {
    const a = nodes[i];
    const b = nodes[i + 1];
    const mx = (a.x + b.x) * 0.5;
    const my = (a.y + b.y) * 0.5;
    const spanW = Math.max(a.halfW, b.halfW);

    const cylGrad = ctx.createLinearGradient(
      mx + a.nx * spanW,
      my + a.ny * spanW,
      mx - a.nx * spanW,
      my - a.ny * spanW
    );
    // Volumetric pearl-white dorsal ridge -> blue-silver core -> crimson-kissed deep flank
    cylGrad.addColorStop(0, '#6a4652');
    cylGrad.addColorStop(0.18, '#a6aebf');
    cylGrad.addColorStop(0.42, '#f4f6fb');
    cylGrad.addColorStop(0.56, '#ffffff');
    cylGrad.addColorStop(0.78, '#c5ccdc');
    cylGrad.addColorStop(1, '#3c404e');

    ctx.beginPath();
    ctx.moveTo(a.x + a.nx * a.halfW, a.y + a.ny * a.halfW);
    ctx.lineTo(b.x + b.nx * b.halfW, b.y + b.ny * b.halfW);
    ctx.lineTo(b.x - b.nx * b.halfW, b.y - b.ny * b.halfW);
    ctx.lineTo(a.x - a.nx * a.halfW, a.y - a.ny * a.halfW);
    ctx.closePath();
    ctx.fillStyle = cylGrad;
    ctx.fill();

    // Overlapping curved belly/dorsal scale chevron rib every 2nd segment for silky subtlety
    if (i < total - 3 && i % 2 === 0) {
      ctx.strokeStyle = 'rgba(48, 52, 68, 0.24)';
      ctx.lineWidth = Math.max(0.75, spanW * 0.065);
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * (a.halfW * 0.84), a.y + a.ny * (a.halfW * 0.84));
      ctx.quadraticCurveTo(
        b.x + b.tx * (spanW * 0.38),
        b.y + b.ty * (spanW * 0.38),
        a.x - a.nx * (a.halfW * 0.84),
        a.y - a.ny * (a.halfW * 0.84)
      );
      ctx.stroke();
    }
  }

  // Luminous alabaster dorsal light ridge ribbon floating down the spine center
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < total - 2; i += 1) {
    const n = nodes[i];
    const ox = n.x + n.nx * (n.halfW * 0.08);
    const oy = n.y + n.ny * (n.halfW * 0.08);
    if (i === 0) ctx.moveTo(ox, oy);
    else {
      const prev = nodes[i - 1];
      ctx.quadraticCurveTo(
        prev.x + prev.nx * (prev.halfW * 0.08),
        prev.y + prev.ny * (prev.halfW * 0.08),
        (prev.x + ox) * 0.5,
        (prev.y + oy) * 0.5
      );
    }
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.lineWidth = Math.max(2.2, 5.2 * scale);
  ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.restore();

  // PASS 3: Foreground swept silver & blazing porcelain-white sickle wing/mane feathers
  for (let i = 2; i < total - 2; i += 1) {
    const n = nodes[i];
    // Cluster dense dramatic shoulder wings around upper torso (nodes 3..13) and lower coil (16..26)
    const isShoulderPlume = i >= 3 && i <= 13;
    const isMidCoilPlume = i >= 16 && i <= 26 && i % 2 === 0;
    const isTailPlume = i >= total - 7;
    if (!isShoulderPlume && !isMidCoilPlume && !isTailPlume && i % 3 !== 0) continue;

    const sweepBackX = -n.tx;
    const sweepBackY = -n.ty;
    const shimmer = Math.sin(t * 4.8 - i * 0.42) * 0.06;

    const lengthMult = isShoulderPlume ? 2.65 : isTailPlume ? 2.1 : 1.95;
    const lenPx = clamp((14 + n.halfW * lengthMult) * scale, 18, 72 * scale);
    const wPx = clamp(n.halfW * (isShoulderPlume ? 0.52 : 0.42), 2.5, 10.5);

    const dirX1 = sweepBackX * 0.88 + n.nx * (0.46 + shimmer);
    const dirY1 = sweepBackY * 0.88 + n.ny * (0.46 + shimmer);
    const mag1 = Math.hypot(dirX1, dirY1) || 1;
    drawSicklePlume(
      ctx,
      n.x + n.nx * (n.halfW * 0.56),
      n.y + n.ny * (n.halfW * 0.56),
      dirX1 / mag1,
      dirY1 / mag1,
      -dirY1 / mag1,
      dirX1 / mag1,
      lenPx,
      wPx,
      isShoulderPlume || i % 2 === 0 ? 'front-white' : 'mid-silver',
      kiss * 0.65
    );

    if (isShoulderPlume || isTailPlume || i % 2 === 1) {
      const dirX2 = sweepBackX * 0.9 - n.nx * (0.42 - shimmer);
      const dirY2 = sweepBackY * 0.9 - n.ny * (0.42 - shimmer);
      const mag2 = Math.hypot(dirX2, dirY2) || 1;
      drawSicklePlume(
        ctx,
        n.x - n.nx * (n.halfW * 0.54),
        n.y - n.ny * (n.halfW * 0.54),
        dirX2 / mag2,
        dirY2 / mag2,
        -dirY2 / mag2,
        dirX2 / mag2,
        lenPx * 0.9,
        wPx * 0.88,
        isTailPlume ? 'front-white' : 'mid-silver',
        kiss * 0.9
      );
    }
  }

  // Sweeping feathered tail fan tip
  const tail = nodes[total - 1];
  const tailLen = clamp(44 * scale, 24, 68);
  for (const offset of [-0.32, 0, 0.32]) {
    const dirX = -tail.tx * Math.cos(offset) - tail.ty * Math.sin(offset);
    const dirY = -tail.tx * Math.sin(offset) + -tail.ty * Math.cos(offset);
    const mag = Math.hypot(dirX, dirY) || 1;
    drawSicklePlume(
      ctx,
      tail.x,
      tail.y,
      dirX / mag,
      dirY / mag,
      -dirY / mag,
      dirX / mag,
      tailLen * (offset === 0 ? 1.18 : 0.88),
      clamp(4.8 * scale, 2.5, 7),
      offset === 0 ? 'front-white' : 'mid-silver',
      kiss
    );
  }
}

function drawPainterlyDragonHead(
  ctx: CanvasRenderingContext2D,
  head: ProjectedNode,
  scale: number,
  jawOpen: number,
  chargeLevel: number,
  wavePhase: number,
  eyeTrail: Vec2[]
): Vec2 {
  const s = clamp(1.16 * scale, 0.78, 1.55);

  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(head.angle);

  // Flip vertically if facing leftward so antlers/upper snout always stay upright!
  const facingLeft = Math.cos(head.angle) < 0;
  if (facingLeft) {
    ctx.scale(1, -1);
  }

  // 1) Long Swept-Back Forked Ivory Antlers & Crown Spikes
  const antlerGrad = ctx.createLinearGradient(-44 * s, -34 * s, 4 * s, -4 * s);
  antlerGrad.addColorStop(0, '#ffffff');
  antlerGrad.addColorStop(0.55, '#dfe5f2');
  antlerGrad.addColorStop(1, '#7c859a');

  // Primary sweeping upper antler
  ctx.fillStyle = antlerGrad;
  ctx.strokeStyle = 'rgba(255, 62, 78, 0.4)';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -9 * s);
  ctx.quadraticCurveTo(-24 * s, -22 * s, -54 * s, -32 * s);
  ctx.quadraticCurveTo(-30 * s, -15 * s, -13 * s, -4 * s);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lower forked antler branch + temporal horn spur
  ctx.beginPath();
  ctx.moveTo(-10 * s, -7 * s);
  ctx.quadraticCurveTo(-30 * s, -13 * s, -46 * s, -16 * s);
  ctx.quadraticCurveTo(-28 * s, -7 * s, -15 * s, -1 * s);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-8 * s, -1 * s);
  ctx.quadraticCurveTo(-26 * s, -3 * s, -40 * s, 2 * s);
  ctx.quadraticCurveTo(-24 * s, 4 * s, -14 * s, 5 * s);
  ctx.closePath();
  ctx.fill();

  // Cheek feather mane tufts framing jaw hinge
  const cheekTufts = [
    { len: 30 * s, w: 7 * s, dx: -0.92, dy: 0.36 },
    { len: 25 * s, w: 6 * s, dx: -0.84, dy: 0.56 },
    { len: 22 * s, w: 5.5 * s, dx: -0.96, dy: 0.14 },
  ];
  for (let c = 0; c < cheekTufts.length; c += 1) {
    const tuft = cheekTufts[c];
    const m = Math.hypot(tuft.dx, tuft.dy) || 1;
    drawSicklePlume(
      ctx,
      -9 * s,
      (3 + c * 2) * s,
      tuft.dx / m,
      tuft.dy / m,
      -(tuft.dy / m),
      tuft.dx / m,
      tuft.len,
      tuft.w,
      c === 0 ? 'front-white' : 'mid-silver',
      0.32 + chargeLevel * 0.3
    );
  }

  // 2) Molten Crimson Throat Ember Core inside roaring open mouth
  const openRad = 0.2 + jawOpen * 0.52;
  const mouthRadius = (16 + jawOpen * 12 + chargeLevel * 8) * s;
  const mouthGlow = ctx.createRadialGradient(8 * s, 4 * s, 1 * s, 8 * s, 4 * s, mouthRadius);
  mouthGlow.addColorStop(0, `rgba(255, 224, 228, ${(0.58 + chargeLevel * 0.42).toFixed(3)})`);
  mouthGlow.addColorStop(0.28, `rgba(255, 28, 48, ${(0.72 + chargeLevel * 0.28).toFixed(3)})`);
  mouthGlow.addColorStop(1, 'rgba(255, 16, 32, 0)');
  ctx.fillStyle = mouthGlow;
  ctx.beginPath();
  ctx.arc(10 * s, 4 * s, mouthRadius, 0, Math.PI * 2);
  ctx.fill();

  // 3) Articulated Hinged Lower Jaw + Curved Fangs
  ctx.save();
  ctx.translate(-3 * s, 5 * s);
  ctx.rotate(openRad);

  // Lower ivory fangs
  ctx.fillStyle = '#ffffff';
  for (const fx of [12, 18, 24]) {
    ctx.beginPath();
    ctx.moveTo(fx * s, -1.5 * s);
    ctx.lineTo((fx + 2.2) * s, -6.2 * s);
    ctx.lineTo((fx + 4) * s, -1.5 * s);
    ctx.closePath();
    ctx.fill();
  }

  const lowerJawGrad = ctx.createLinearGradient(0, -2 * s, 28 * s, 7 * s);
  lowerJawGrad.addColorStop(0, '#8d96ab');
  lowerJawGrad.addColorStop(0.55, '#eef1f8');
  lowerJawGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = lowerJawGrad;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -1.5 * s);
  ctx.lineTo(29 * s, -2 * s);
  ctx.quadraticCurveTo(25 * s, 5.5 * s, 10 * s, 6.2 * s);
  ctx.lineTo(-4 * s, 5.5 * s);
  ctx.closePath();
  ctx.fill();

  // Chin barb plumes
  drawSicklePlume(
    ctx,
    4 * s,
    4 * s,
    -0.86,
    0.5,
    -0.5,
    -0.86,
    18 * s,
    4.5 * s,
    'front-white',
    0.35 + chargeLevel * 0.35
  );
  ctx.restore();

  // 4) Armored Upper Skull, Nasal Horn & Upper Fangs
  ctx.fillStyle = '#ffffff';
  for (const ufx of [10, 17, 25]) {
    const fLen = ufx === 25 ? 7.2 : 5.4;
    ctx.beginPath();
    ctx.moveTo(ufx * s, 2 * s);
    ctx.lineTo((ufx + 1.8) * s, (2 + fLen) * s);
    ctx.lineTo((ufx + 3.8) * s, 1.5 * s);
    ctx.closePath();
    ctx.fill();
  }

  const skullGrad = ctx.createLinearGradient(-12 * s, -14 * s, 32 * s, 4 * s);
  skullGrad.addColorStop(0, '#c6cdde');
  skullGrad.addColorStop(0.4, '#f8f9fc');
  skullGrad.addColorStop(0.85, '#ffffff');
  skullGrad.addColorStop(1, '#dce2f0');
  ctx.fillStyle = skullGrad;

  ctx.beginPath();
  ctx.moveTo(-14 * s, -5 * s);
  ctx.quadraticCurveTo(-2 * s, -15 * s, 12 * s, -10.5 * s);
  ctx.lineTo(24 * s, -6.5 * s);
  // Upward-hooked predatory nasal snout horn
  ctx.quadraticCurveTo(31 * s, -10.5 * s, 34 * s, -13 * s);
  ctx.quadraticCurveTo(32 * s, -4 * s, 31 * s, 1.8 * s);
  ctx.lineTo(14 * s, 3.2 * s);
  ctx.quadraticCurveTo(2 * s, 5.2 * s, -14 * s, 4.5 * s);
  ctx.closePath();
  ctx.fill();

  // Crisp brow armor ridge line separating eye socket in shadow
  ctx.strokeStyle = 'rgba(58, 64, 82, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2 * s, -8.5 * s);
  ctx.quadraticCurveTo(10 * s, -7.2 * s, 16 * s, -3.5 * s);
  ctx.stroke();

  // 5) Flowing Rippling Twin Whisker Barbels
  const w1 = Math.sin(wavePhase * 1.45) * 8 * s;
  const w2 = Math.cos(wavePhase * 1.2) * 10 * s;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.75 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(27 * s, -3 * s);
  ctx.bezierCurveTo(39 * s, (-14 + w1 * 0.4) * s, 18 * s, (-24 + w1) * s, -8 * s, (-21 + w2 * 0.5) * s);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 118, 132, ${(0.55 + chargeLevel * 0.35).toFixed(3)})`;
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(25 * s, -1 * s);
  ctx.bezierCurveTo(42 * s, (7 + w2 * 0.35) * s, 26 * s, (21 + w2) * s, -2 * s, (20 + w1 * 0.6) * s);
  ctx.stroke();

  // 6) Blazing Ruby Dragon Eye
  const localEyeX = 8.5 * s;
  const localEyeY = -3.8 * s;

  ctx.save();
  ctx.shadowColor = 'rgba(255, 16, 36, 1)';
  ctx.shadowBlur = 16 + chargeLevel * 12;

  const eyeHalo = ctx.createRadialGradient(localEyeX, localEyeY, 0, localEyeX, localEyeY, (11 + chargeLevel * 5) * s);
  eyeHalo.addColorStop(0, 'rgba(255, 240, 244, 0.95)');
  eyeHalo.addColorStop(0.28, 'rgba(255, 24, 42, 0.92)');
  eyeHalo.addColorStop(1, 'rgba(255, 14, 30, 0)');
  ctx.fillStyle = eyeHalo;
  ctx.beginPath();
  ctx.arc(localEyeX, localEyeY, (11 + chargeLevel * 5) * s, 0, Math.PI * 2);
  ctx.fill();

  // Slanted fiery eye slit
  ctx.fillStyle = '#ff1c2e';
  ctx.beginPath();
  ctx.ellipse(localEyeX, localEyeY, 4.4 * s, 2.1 * s, -0.26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff5f7';
  ctx.beginPath();
  ctx.ellipse(localEyeX + 0.5 * s, localEyeY, 1.8 * s, 0.95 * s, -0.26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Compute world coordinate of eye for the trailing ribbon
  const eyeWorldYLocal = facingLeft ? -localEyeY : localEyeY;
  const cosA = Math.cos(head.angle);
  const sinA = Math.sin(head.angle);
  const eyeWorld: Vec2 = {
    x: head.x + localEyeX * cosA - eyeWorldYLocal * sinA,
    y: head.y + localEyeX * sinA + eyeWorldYLocal * cosA,
  };

  ctx.restore();

  // 7) Translucent Scarlet Eye-Glint Ribbon Trail (world space)
  if (eyeTrail.length >= 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < eyeTrail.length - 1; i += 1) {
      const a = eyeTrail[i];
      const b = eyeTrail[i + 1];
      const ratio = 1 - i / eyeTrail.length;
      ctx.strokeStyle = `rgba(255, 32, 52, ${(ratio * (0.48 + chargeLevel * 0.32)).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, ratio * 3.8 * s);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  return eyeWorld;
}

function drawBreathStream(ctx: CanvasRenderingContext2D, particles: BreathParticle[]): void {
  if (particles.length === 0) return;

  ctx.save();
  for (let i = 0; i < particles.length; i += 1) {
    const p = particles[i];
    const lifeRatio = clamp(1 - p.ageSec / Math.max(p.lifeSec, 0.01), 0, 1);
    const radius = p.size * (0.95 + (1 - lifeRatio) * 1.55);
    const velAngle = Math.atan2(p.vy, p.vx);

    // Outer smoky crimson vortex plume
    ctx.globalCompositeOperation = 'source-over';
    const smokeGrad = ctx.createRadialGradient(p.x, p.y, radius * 0.1, p.x, p.y, radius * 1.7);
    smokeGrad.addColorStop(0, `rgba(255, 32, 52, ${(lifeRatio * 0.65).toFixed(3)})`);
    smokeGrad.addColorStop(0.55, `rgba(120, 12, 24, ${(lifeRatio * 0.48).toFixed(3)})`);
    smokeGrad.addColorStop(1, 'rgba(12, 5, 8, 0)');
    ctx.fillStyle = smokeGrad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Elongated aerodynamic plasma flame jet aligned with flight vector
    ctx.globalCompositeOperation = 'lighter';
    const coreAlpha = clamp(lifeRatio * (0.72 + p.heat * 0.28), 0, 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(velAngle);
    ctx.scale(2.3, 0.85);
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    coreGrad.addColorStop(0, `rgba(255, 232, 236, ${(coreAlpha * 0.9).toFixed(3)})`);
    coreGrad.addColorStop(0.35, `rgba(255, 36, 56, ${(coreAlpha * 0.88).toFixed(3)})`);
    coreGrad.addColorStop(1, 'rgba(255, 14, 30, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSonarPulses(ctx: CanvasRenderingContext2D, pulses: DragonState['pulses']): void {
  if (pulses.length === 0) return;

  for (let i = 0; i < pulses.length; i += 1) {
    const pulse = pulses[i];
    const progress = clamp(pulse.ageSec / PULSE_LIFETIME_SEC, 0, 1);
    if (progress >= 1) continue;

    const radius = 14 + progress * 170;
    const alpha = (1 - progress) * 0.65 * pulse.strength;

    ctx.save();
    ctx.strokeStyle = `rgba(255, 42, 62, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, (1 - progress) * 3.0);
    ctx.shadowColor = 'rgba(255, 24, 44, 0.9)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (progress < 0.72) {
      const innerAlpha = (0.72 - progress) * 0.5 * pulse.strength;
      ctx.strokeStyle = `rgba(255, 214, 222, ${innerAlpha.toFixed(3)})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius * 0.62, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function buildProjectedNodes(state: DragonState): ProjectedNode[] {
  const scale = state.scale;
  const focalLen = 920;
  const projected: ProjectedNode[] = [];
  const total = state.nodes.length;

  for (let i = 0; i < total; i += 1) {
    const pt = state.nodes[i];
    const z = state.nodes3D[i]?.z ?? 0;
    const u = i / Math.max(DRAGON_SEGMENT_COUNT - 1, 1);
    const persp = focalLen / (focalLen + z * 0.72);
    const halfW = getSpineHalfWidth(u, scale * persp);

    const prev = state.nodes[Math.max(0, i - 1)];
    const next = state.nodes[Math.min(total - 1, i + 1)];
    const dx = i === 0 ? Math.cos(state.headRenderAngle) : prev.x - next.x;
    const dy = i === 0 ? Math.sin(state.headRenderAngle) : prev.y - next.y;
    const mag = Math.hypot(dx, dy) || 1;
    const tx = dx / mag;
    const ty = dy / mag;
    const angle = i === 0 ? state.headRenderAngle : Math.atan2(ty, tx);

    projected.push({
      x: pt.x,
      y: pt.y,
      z,
      angle,
      halfW,
      u,
      nx: -ty,
      ny: tx,
      tx,
      ty,
    });
  }

  return projected;
}

export function DragonBackground({ calmMode = false, breathBurstSeq = 0 }: DragonBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  const targetRef = useRef<DragonTarget>({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.52 : 640,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.42 : 400,
    active: false,
    hoverBox: null,
    scrollVelocityY: 0,
    pulseOrigin: null,
    charging: false,
    breathBurstSeq: 0,
  });

  useEffect(() => {
    if (breathBurstSeq > 0) {
      targetRef.current.breathBurstSeq = breathBurstSeq;
    }
  }, [breathBurstSeq]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    let state = createInitialDragonState({ width, height });
    let embers = createInitialEmbers(width, height);
    const uiEyeTrail: Vec2[] = [];
    let localPulseSeq = 0;
    let localBreathSeq = breathBurstSeq;
    let holdStartMs = 0;
    let lastScrollY = window.scrollY;
    let lastTime = performance.now();
    let rafId = 0;
    let hoveredElement: Element | null = null;

    const handlePointerMove = (e: PointerEvent) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      targetRef.current.active = true;

      const card = e.target instanceof Element ? e.target.closest('[data-glass-card], .hud-panel') : null;
      if (card) {
        hoveredElement = card;
        const rect = card.getBoundingClientRect();
        targetRef.current.hoverBox = {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
        };
      } else {
        hoveredElement = null;
        targetRef.current.hoverBox = null;
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('[role="dialog"]')) return;
      localPulseSeq += 1;
      holdStartMs = performance.now();
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      targetRef.current.active = true;
      targetRef.current.charging = true;
      targetRef.current.pulseOrigin = { x: e.clientX, y: e.clientY, seq: localPulseSeq };
      playSonarPing();
    };

    const handlePointerRelease = () => {
      if (targetRef.current.charging && holdStartMs > 0) {
        const heldMs = performance.now() - holdStartMs;
        // Release after holding >= 240ms fires a charged Crimson Dragon Breath stream
        if (heldMs >= 240) {
          localBreathSeq += 1;
          targetRef.current.breathBurstSeq = localBreathSeq;
        }
      }
      holdStartMs = 0;
      targetRef.current.charging = false;
    };

    const handleDblClick = (e: MouseEvent) => {
      if (
        e.target instanceof Element &&
        e.target.closest('[role="dialog"], button, a, input, textarea, select')
      ) {
        return;
      }
      localBreathSeq += 1;
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      targetRef.current.active = true;
      targetRef.current.breathBurstSeq = localBreathSeq;
      playSonarPing();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'b' && e.key !== 'B') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;
      if (document.querySelector('[role="dialog"]')) return;
      localBreathSeq += 1;
      targetRef.current.breathBurstSeq = localBreathSeq;
      playSonarPing();
    };

    const handleScroll = () => {
      const nextY = window.scrollY;
      targetRef.current.scrollVelocityY = clamp((nextY - lastScrollY) * 18, -900, 900);
      lastScrollY = nextY;

      if (hoveredElement) {
        const rect = hoveredElement.getBoundingClientRect();
        targetRef.current.hoverBox = {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
        };
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };

    const handleResize = () => {
      resize();
      embers = createInitialEmbers(width, height);
    };

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = reducedMotion ? 0 : Math.min(rawDt, 0.05);
      const t = now * 0.001;
      const scale = clamp(Math.min(width, height) / 920, 0.62, 1.24);

      if (calmRef.current || reducedMotion) {
        const pulseSlow = calmRef.current ? 0.35 : 0;
        const slowDt = dt * pulseSlow;
        if (slowDt > 0) {
          state = stepDragonKinematics(state, targetRef.current, slowDt, t, { width, height });
        }
      } else {
        state = stepDragonKinematics(state, targetRef.current, dt, t, { width, height });
      }

      // Decay scroll velocity smoothly
      targetRef.current.scrollVelocityY = (targetRef.current.scrollVelocityY ?? 0) * 0.85;

      const headNode = state.nodes[0];
      const haloAnchor = state.nodes[Math.min(4, state.nodes.length - 1)] ?? headNode;
      const breathIntensity = clamp(state.breathStreamSec / 1.1, 0, 1);

      drawCrimsonAtmosphere(
        ctx,
        width,
        height,
        haloAnchor.x,
        haloAnchor.y - 12 * scale,
        state.chargeLevel,
        breathIntensity,
        t
      );

      // Drifting crimson ash embers + live aura embers emitted by dragon movement
      for (let i = 0; i < embers.length; i += 1) {
        const e = embers[i];
        if (!reducedMotion) {
          e.x += (e.vx + Math.sin(t * 1.4 + e.phase) * 9) * (calmRef.current ? dt * 0.3 : dt);
          e.y += (e.vy - state.chargeLevel * 18) * (calmRef.current ? dt * 0.3 : dt);
          if (e.y < -16) {
            e.y = height + 16;
            e.x = Math.random() * width;
          }
          if (e.x < -16) e.x = width + 16;
          if (e.x > width + 16) e.x = -16;
        }
        const emberAlpha = e.alpha * (0.55 + Math.sin(t * 2.8 + e.phase) * 0.35 + state.chargeLevel * 0.25);
        ctx.fillStyle = `rgba(255, 58, 72, ${clamp(emberAlpha, 0.08, 0.92).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < state.embers.length; i += 1) {
        const ae = state.embers[i];
        const ratio = clamp(1 - ae.ageSec / Math.max(ae.lifeSec, 0.01), 0, 1);
        if (ratio <= 0) continue;
        ctx.fillStyle = `rgba(255, 42, 60, ${(ratio * 0.85).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(ae.x, ae.y, ae.size * (0.6 + ratio * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      const latestPulse = state.pulses[state.pulses.length - 1];
      const pulseProgress = latestPulse
        ? clamp(latestPulse.ageSec / PULSE_LIFETIME_SEC, 0, 1)
        : null;

      // Celestial crimson halo & starlight flares anchored behind upper coil/skull
      drawCrimsonSigilHalo(
        ctx,
        haloAnchor.x,
        haloAnchor.y - 18 * scale,
        scale,
        t,
        state.chargeLevel,
        pulseProgress
      );

      // Compute 3D depth-aware forked flame tendrils
      const tendrils = computeAuraTendrils(state, t);

      // Layer 1: Background tendrils (avgZ > -10)
      drawTendrilSubset(ctx, tendrils, (z) => z > -10, state.chargeLevel, t);

      // Layer 2: Painterly sculpted feathered white wyrm + skull + eye light ribbon
      const projectedNodes = buildProjectedNodes(state);
      drawPainterlySpineBody(ctx, projectedNodes, scale, state.chargeLevel, t);

      if (projectedNodes.length > 0) {
        const activeTrail = uiEyeTrail.length >= 2 ? uiEyeTrail : state.eyeTrail;
        const eyeWorld = drawPainterlyDragonHead(
          ctx,
          projectedNodes[0],
          scale,
          state.jawOpen,
          state.chargeLevel,
          state.wavePhase,
          activeTrail
        );
        if (!reducedMotion && !calmRef.current) {
          const prev = uiEyeTrail[0];
          if (!prev || Math.hypot(prev.x - eyeWorld.x, prev.y - eyeWorld.y) > 2.0) {
            uiEyeTrail.unshift(eyeWorld);
            if (uiEyeTrail.length > 10) uiEyeTrail.pop();
          }
        }
      }

      // Layer 3: Foreground intertwined dark-crimson tendrils (avgZ <= -10)
      drawTendrilSubset(ctx, tendrils, (z) => z <= -10, state.chargeLevel, t);

      // Layer 4: Crimson Dragon Breath particle stream & click sonar wave
      drawBreathStream(ctx, state.breathParticles);
      drawSonarPulses(ctx, state.pulses);

      rafId = window.requestAnimationFrame(renderFrame);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointerup', handlePointerRelease);
    window.addEventListener('pointercancel', handlePointerRelease);
    window.addEventListener('blur', handlePointerRelease);
    window.addEventListener('dblclick', handleDblClick);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    motionQuery.addEventListener('change', handleMotionChange);

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerRelease);
      window.removeEventListener('pointercancel', handlePointerRelease);
      window.removeEventListener('blur', handlePointerRelease);
      window.removeEventListener('dblclick', handleDblClick);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      motionQuery.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
