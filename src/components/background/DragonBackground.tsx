import React, { useEffect, useRef } from 'react';
import {
  PULSE_LIFETIME_SEC,
  clamp,
  computeAuraTendrils,
  computeProjectedDragonFacets,
  createInitialDragonState,
  stepDragonKinematics,
  type AuraTendrilRibbon,
  type DragonState,
  type DragonTarget,
} from '../../utils/dragonKinematics';
import { playSonarPing } from '../../utils/soundEngine';

interface DragonBackgroundProps {
  calmMode?: boolean;
}

interface SmokeWisp {
  xFrac: number;
  yFrac: number;
  rx: number;
  ry: number;
  rot: number;
  phase: number;
  alpha: number;
  crimson?: boolean;
}

const SMOKE_WISPS: readonly SmokeWisp[] = [
  { xFrac: 0.16, yFrac: 0.28, rx: 0.28, ry: 0.13, rot: -0.35, phase: 0.4, alpha: 0.055 },
  { xFrac: 0.84, yFrac: 0.26, rx: 0.26, ry: 0.14, rot: 0.28, phase: 1.7, alpha: 0.06 },
  { xFrac: 0.22, yFrac: 0.72, rx: 0.34, ry: 0.12, rot: 0.12, phase: 2.9, alpha: 0.075, crimson: true },
  { xFrac: 0.78, yFrac: 0.75, rx: 0.34, ry: 0.13, rot: -0.18, phase: 4.1, alpha: 0.075, crimson: true },
  { xFrac: 0.50, yFrac: 0.90, rx: 0.48, ry: 0.10, rot: 0.02, phase: 0.9, alpha: 0.09, crimson: true },
];

/**
 * Obsidian pitch void with low-key smoke horizon & warm crimson floor bounce
 * matching the atmospheric chiaroscuro ground reflection of the artwork.
 */
function createAtmosphereBackdrop(width: number, height: number): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, width);
  offscreen.height = Math.max(1, height);
  const ctx = offscreen.getContext('2d');
  if (!ctx) return offscreen;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Faint crimson ambient horizon aura pool near bottom edge
  const poolGrad = ctx.createRadialGradient(
    width * 0.52,
    height * 0.98,
    width * 0.04,
    width * 0.52,
    height * 0.96,
    width * 0.56
  );
  poolGrad.addColorStop(0, 'rgba(220, 24, 42, 0.22)');
  poolGrad.addColorStop(0.45, 'rgba(130, 14, 24, 0.09)');
  poolGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = poolGrad;
  ctx.fillRect(0, height * 0.55, width, height * 0.45);

  // Subtle dark slate floor horizon sheen lines
  const floorY = height * 0.94;
  const floorLine = ctx.createLinearGradient(0, floorY, width, floorY);
  floorLine.addColorStop(0, 'rgba(0, 0, 0, 0)');
  floorLine.addColorStop(0.28, 'rgba(220, 38, 38, 0.18)');
  floorLine.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
  floorLine.addColorStop(0.72, 'rgba(220, 38, 38, 0.18)');
  floorLine.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = floorLine;
  ctx.fillRect(0, floorY, width, 1.5);

  return offscreen;
}

function drawAtmosphericSmoke(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number
): void {
  for (const puff of SMOKE_WISPS) {
    const xOffset = Math.sin(elapsed * 0.20 + puff.phase) * width * 0.045;
    const cx = puff.xFrac * width + xOffset;
    const cy = puff.yFrac * height + Math.cos(elapsed * 0.15 + puff.phase) * height * 0.018;
    const rx = puff.rx * width;
    const ry = puff.ry * height;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(puff.rot + Math.sin(elapsed * 0.09 + puff.phase) * 0.04);
    ctx.scale(1, ry / Math.max(1, rx));

    const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    if (puff.crimson) {
      grad.addColorStop(0, `rgba(210, 24, 38, ${puff.alpha})`);
      grad.addColorStop(0.55, `rgba(110, 12, 22, ${(puff.alpha * 0.48).toFixed(4)})`);
    } else {
      grad.addColorStop(0, `rgba(180, 185, 195, ${puff.alpha})`);
      grad.addColorStop(0.55, `rgba(95, 98, 108, ${(puff.alpha * 0.42).toFixed(4)})`);
    }
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws the rotating crimson sigil halo with 4 cardinal starlight flares behind
 * the dragon's upper torso/head, surging brightly during dash bursts.
 */
function drawCrimsonSigilHalo(
  ctx: CanvasRenderingContext2D,
  state: DragonState,
  elapsedSec: number
): void {
  const anchor = state.nodes[Math.min(5, state.nodes.length - 1)];
  if (!anchor) return;

  const baseR = 114 * state.scale * (1 + state.highlightBoost * 0.14);
  const rot = elapsedSec * 0.24 + state.orbitAngle * 0.15;
  const glowAlpha = 0.56 + state.highlightBoost * 0.34;

  ctx.save();
  ctx.translate(anchor.x, anchor.y);

  // Subtle crimson ambient bloom inside the ring
  const radial = ctx.createRadialGradient(0, 0, baseR * 0.15, 0, 0, baseR * 1.45);
  radial.addColorStop(0, `rgba(220, 20, 40, ${(0.12 + state.highlightBoost * 0.14).toFixed(3)})`);
  radial.addColorStop(0.7, `rgba(150, 10, 24, ${(0.07 + state.highlightBoost * 0.08).toFixed(3)})`);
  radial.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = radial;
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 1.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(rot);
  ctx.shadowColor = 'rgba(255, 30, 48, 0.92)';
  ctx.shadowBlur = 16 * state.scale;

  // Primary jagged dual celestial rings
  ctx.strokeStyle = `rgba(235, 30, 45, ${glowAlpha.toFixed(3)})`;
  ctx.lineWidth = 2.4 * state.scale;
  ctx.beginPath();
  ctx.arc(0, 0, baseR, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(255, 80, 95, ${(glowAlpha * 0.65).toFixed(3)})`;
  ctx.lineWidth = 0.95 * state.scale;
  ctx.beginPath();
  ctx.arc(0, 0, baseR * 0.91, 0.35, Math.PI * 1.75);
  ctx.stroke();

  // Four iconic cardinal crimson crosshair star flares along the ring
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2;
    const fx = Math.cos(ang) * baseR;
    const fy = Math.sin(ang) * baseR;
    const rayLen = (26 + (i % 2 === 0 ? 12 : 4)) * state.scale;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(ang);
    ctx.fillStyle = `rgba(255, 42, 58, ${Math.min(0.95, glowAlpha + 0.18).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(-rayLen, 0);
    ctx.lineTo(0, -1.8 * state.scale);
    ctx.lineTo(rayLen, 0);
    ctx.lineTo(0, 1.8 * state.scale);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -rayLen * 0.65);
    ctx.lineTo(1.6 * state.scale, 0);
    ctx.lineTo(0, rayLen * 0.65);
    ctx.lineTo(-1.6 * state.scale, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws swirling ink-black aura tendrils edged with glowing crimson embers.
 */
function drawTendrilSubset(
  ctx: CanvasRenderingContext2D,
  tendrils: AuraTendrilRibbon[],
  highlightBoost: number,
  layerAlpha: number
): void {
  for (const t of tendrils) {
    const [p0, pMid, pEnd] = t.pts;
    const [s0, sMid] = t.sidePts;

    ctx.save();
    ctx.globalAlpha = layerAlpha;

    // 1. Glowing fiery crimson aura border halo
    ctx.shadowColor = 'rgba(255, 24, 42, 0.95)';
    ctx.shadowBlur = (13 + highlightBoost * 9) * t.widthScale;
    ctx.fillStyle = '#060304';
    ctx.strokeStyle = `rgba(235, 32, 48, ${(0.76 + highlightBoost * 0.2).toFixed(3)})`;
    ctx.lineWidth = 1.6 * t.widthScale;

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.quadraticCurveTo(pMid.x, pMid.y, pEnd.x, pEnd.y);
    ctx.quadraticCurveTo(sMid.x, sMid.y, s0.x, s0.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawAuraEmbers(ctx: CanvasRenderingContext2D, state: DragonState): void {
  for (const em of state.embers) {
    const p = clamp(em.ageSec / em.lifeSec, 0, 1);
    const alpha = Math.sin(p * Math.PI) * (0.72 + state.highlightBoost * 0.25);
    if (alpha <= 0.02) continue;

    ctx.save();
    ctx.shadowColor = 'rgba(255, 28, 48, 0.95)';
    ctx.shadowBlur = 8 * state.scale;
    ctx.fillStyle = `rgba(255, 76, 86, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws expanding crimson-white lunar reticle shockwave ripples on canvas clicks.
 */
function drawSonarPulses(ctx: CanvasRenderingContext2D, state: DragonState): void {
  for (const pulse of state.pulses) {
    const p = clamp(pulse.ageSec / PULSE_LIFETIME_SEC, 0, 1);
    const easeOut = 1 - (1 - p) * (1 - p);
    const fade = (1 - p) * (1 - p);

    const radius1 = (10 + easeOut * 155) * state.scale;
    ctx.save();
    ctx.shadowColor = 'rgba(255, 30, 48, 0.9)';
    ctx.shadowBlur = 12 * state.scale;
    ctx.strokeStyle = `rgba(255, 42, 58, ${(fade * 0.62).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.8, (2.0 - p * 1.1) * state.scale);
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, radius1, 0, Math.PI * 2);
    ctx.stroke();

    if (p > 0.14) {
      const p2 = clamp((p - 0.14) / 0.86, 0, 1);
      const ease2 = 1 - (1 - p2) * (1 - p2);
      const fade2 = (1 - p2) * (1 - p2);
      const radius2 = (5 + ease2 * 102) * state.scale;
      ctx.strokeStyle = `rgba(255, 235, 238, ${(fade2 * 0.36).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.5, 1.1 * state.scale);
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Rasterizes the Z-sorted 3D feathered ivory-white wyrm with crimson rim lighting
 * and glowing ruby eyes, then composites layered crimson-black tendrils behind & over it.
 */
function drawFeatheredDragonScene(
  ctx: CanvasRenderingContext2D,
  layerCanvas: HTMLCanvasElement,
  layerCtx: CanvasRenderingContext2D,
  dpr: number,
  width: number,
  height: number,
  state: DragonState,
  elapsedSec: number
): void {
  const facets = computeProjectedDragonFacets(state, { width, height });
  const tendrils = computeAuraTendrils(state, elapsedSec);

  const bgTendrils = tendrils.filter((t) => t.avgZ <= 6 * state.scale);
  const fgTendrils = tendrils.filter((t) => t.avgZ > 6 * state.scale);

  // Back swirling cursed-aura tendrils behind wyrm
  drawTendrilSubset(ctx, bgTendrils, state.highlightBoost, 0.86);

  // Render crisp 3D faceted white feathered wyrm onto seam-free composite layer
  layerCtx.save();
  layerCtx.setTransform(1, 0, 0, 1, 0, 0);
  layerCtx.clearRect(0, 0, layerCanvas.width, layerCanvas.height);
  layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layerCtx.lineJoin = 'round';
  layerCtx.lineWidth = 0.72;

  const dashGlowBoost = state.highlightBoost * 0.14;
  const eyeOverlays: Array<{ pts: Array<{ x: number; y: number }> }> = [];

  for (const facet of facets) {
    if (facet.pts.length < 3) continue;

    if (facet.tone === 'crimsonEye') {
      eyeOverlays.push({ pts: facet.pts });
      continue;
    }

    layerCtx.beginPath();
    layerCtx.moveTo(facet.pts[0].x, facet.pts[0].y);
    for (let i = 1; i < facet.pts.length; i++) {
      layerCtx.lineTo(facet.pts[i].x, facet.pts[i].y);
    }
    layerCtx.closePath();

    if (facet.tone === 'mouthInterior') {
      layerCtx.fillStyle = '#0e0709';
      layerCtx.strokeStyle = '#180b0e';
      layerCtx.fill();
      layerCtx.stroke();
      continue;
    }

    const shaded = Math.min(1, facet.shade + dashGlowBoost);
    // Gleaming alabaster/pearl white dorsal plumes wrapping down into cool pewter folds
    const luma = Math.round(78 + shaded * 177);
    const coolR = luma;
    const coolG = Math.min(255, luma + Math.round(shaded * 2));
    const coolB = Math.min(255, luma + Math.round((1 - shaded) * 10 + 4));
    const color = `rgb(${coolR}, ${coolG}, ${coolB})`;
    layerCtx.fillStyle = color;
    layerCtx.strokeStyle = color;
    layerCtx.fill();
    layerCtx.stroke();
  }

  // Paint glowing fierce crimson eyes on top of skull cheek bevels
  for (const eye of eyeOverlays) {
    layerCtx.save();
    layerCtx.shadowColor = 'rgba(255, 24, 42, 1)';
    layerCtx.shadowBlur = 14 * state.scale;
    layerCtx.fillStyle = '#ff1e2d';
    layerCtx.beginPath();
    layerCtx.moveTo(eye.pts[0].x, eye.pts[0].y);
    for (let i = 1; i < eye.pts.length; i++) {
      layerCtx.lineTo(eye.pts[i].x, eye.pts[i].y);
    }
    layerCtx.closePath();
    layerCtx.fill();

    // Bright hot center spark inside the eye
    const cx = eye.pts.reduce((sum, p) => sum + p.x, 0) / eye.pts.length;
    const cy = eye.pts.reduce((sum, p) => sum + p.y, 0) / eye.pts.length;
    layerCtx.fillStyle = '#ff9aa2';
    layerCtx.beginPath();
    layerCtx.arc(cx, cy, Math.max(1.0, 1.5 * state.scale), 0, Math.PI * 2);
    layerCtx.fill();
    layerCtx.restore();
  }

  layerCtx.restore();

  // Outer crimson-tinged moonlight aura glow around the white feathered body
  ctx.save();
  ctx.globalAlpha = 0.28 + state.highlightBoost * 0.16;
  ctx.shadowColor = 'rgba(255, 48, 64, 0.85)';
  ctx.shadowBlur = (20 + state.highlightBoost * 10) * state.scale;
  ctx.drawImage(layerCanvas, 0, 0, width, height);
  ctx.restore();

  // Sharp volumetric alabaster wyrm composite
  ctx.save();
  ctx.globalAlpha = Math.min(0.96, 0.90 + state.highlightBoost * 0.06);
  ctx.drawImage(layerCanvas, 0, 0, width, height);
  ctx.restore();

  // Foreground weaving black-and-crimson energy tendrils curving across dark hips/coils
  drawTendrilSubset(ctx, fgTendrils, state.highlightBoost, 0.92);
}

export const DragonBackground: React.FC<DragonBackgroundProps> = ({ calmMode = false }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragonRef = useRef<DragonState | null>(null);
  const targetRef = useRef<DragonTarget>({ x: 0, y: 0, active: false });
  const backdropRef = useRef<HTMLCanvasElement | null>(null);
  const dragonLayerRef = useRef<HTMLCanvasElement | null>(null);
  const calmModeRef = useRef<boolean>(calmMode);
  calmModeRef.current = calmMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const layerCanvas = dragonLayerRef.current ?? document.createElement('canvas');
    dragonLayerRef.current = layerCanvas;
    const layerCtx = layerCanvas.getContext('2d');
    if (!layerCtx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pxW = Math.max(1, Math.floor(width * dpr));
      const pxH = Math.max(1, Math.floor(height * dpr));
      canvas.width = pxW;
      canvas.height = pxH;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      layerCanvas.width = pxW;
      layerCanvas.height = pxH;
      backdropRef.current = createAtmosphereBackdrop(width, height);

      if (!dragonRef.current) {
        dragonRef.current = createInitialDragonState({ width, height });
      }
      if (!targetRef.current.active) {
        targetRef.current.x = width * 0.65;
        targetRef.current.y = height * 0.36;
      }
    };

    syncCanvasSize();

    const drawFrame = (elapsedSec: number) => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (backdropRef.current) {
        ctx.drawImage(backdropRef.current, 0, 0, width, height);
      } else {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, width, height);
      }

      drawAtmosphericSmoke(ctx, width, height, elapsedSec);

      if (dragonRef.current) {
        drawCrimsonSigilHalo(ctx, dragonRef.current, elapsedSec);
        drawSonarPulses(ctx, dragonRef.current);
        drawFeatheredDragonScene(
          ctx,
          layerCanvas,
          layerCtx,
          dpr,
          width,
          height,
          dragonRef.current,
          elapsedSec
        );
        drawAuraEmbers(ctx, dragonRef.current);
      }

      ctx.restore();
    };

    if (prefersReducedMotion) {
      drawFrame(0);
      const onResizeReduced = () => {
        syncCanvasSize();
        dragonRef.current = createInitialDragonState({ width, height });
        drawFrame(0);
      };
      window.addEventListener('resize', onResizeReduced, { passive: true });
      return () => {
        window.removeEventListener('resize', onResizeReduced);
      };
    }

    let lastHoverCheckMs = 0;
    let pulseSeq = 0;
    let lastScrollY = window.scrollY;
    let lastScrollTime = performance.now();

    const inspectHoverCard = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (now - lastHoverCheckMs < 65) return;
      lastHoverCheckMs = now;

      const el = document.elementFromPoint(clientX, clientY);
      if (!el || el.closest('[role="dialog"]')) {
        targetRef.current.hoverBox = null;
        return;
      }

      const card = el.closest('.hud-panel, .rounded-2xl, .rounded-3xl');
      if (!card) {
        targetRef.current.hoverBox = null;
        return;
      }

      const rect = card.getBoundingClientRect();
      if (rect.width >= 200 && rect.height >= 96 && rect.width <= width * 0.85) {
        targetRef.current.hoverBox = {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
        };
      } else {
        targetRef.current.hoverBox = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      targetRef.current.active = true;
      inspectHoverCard(e.clientX, e.clientY);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('[role="dialog"]')) return;
      pulseSeq += 1;
      targetRef.current.x = e.clientX;
      targetRef.current.y = e.clientY;
      targetRef.current.active = true;
      targetRef.current.pulseOrigin = { x: e.clientX, y: e.clientY, seq: pulseSeq };
      playSonarPing();
    };

    const handleScroll = () => {
      const now = performance.now();
      const dtScroll = Math.max(0.012, (now - lastScrollTime) / 1000);
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      lastScrollTime = now;
      targetRef.current.scrollVelocityY = clamp(dy / dtScroll, -2400, 2400);
      targetRef.current.hoverBox = null;
    };

    const handleResize = () => {
      syncCanvasSize();
      targetRef.current.hoverBox = null;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    const startTime = lastTime;

    const tick = (now: number) => {
      if (!document.hidden && dragonRef.current) {
        const dtSec = (now - lastTime) / 1000;
        const elapsedSec = (now - startTime) / 1000;
        lastTime = now;

        if (!calmModeRef.current) {
          dragonRef.current = stepDragonKinematics(
            dragonRef.current,
            targetRef.current,
            dtSec,
            elapsedSec,
            { width, height }
          );
          if (targetRef.current.scrollVelocityY) {
            targetRef.current.scrollVelocityY *= Math.exp(-clamp(dtSec, 0.001, 0.05) * 6.5);
            if (Math.abs(targetRef.current.scrollVelocityY) < 8) {
              targetRef.current.scrollVelocityY = 0;
            }
          }
        }
        drawFrame(elapsedSec);
      } else {
        lastTime = now;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="dragon-background-canvas"
      className="fixed inset-0 z-[1] pointer-events-none select-none"
    />
  );
};
