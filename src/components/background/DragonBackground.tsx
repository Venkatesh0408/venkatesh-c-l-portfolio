import React, { useEffect, useRef } from 'react';
import {
  PULSE_LIFETIME_SEC,
  clamp,
  computeProjectedDragonFacets,
  createInitialDragonState,
  stepDragonKinematics,
  type DragonState,
  type DragonTarget,
} from '../../utils/dragonKinematics';

interface MistPuff {
  xFrac: number;
  yFrac: number;
  rx: number;
  ry: number;
  rot: number;
  phase: number;
  alpha: number;
}

const MIST_PUFFS: readonly MistPuff[] = [
  { xFrac: 0.14, yFrac: 0.30, rx: 0.26, ry: 0.12, rot: -0.35, phase: 0.4, alpha: 0.055 },
  { xFrac: 0.82, yFrac: 0.24, rx: 0.24, ry: 0.13, rot: 0.30, phase: 1.7, alpha: 0.060 },
  { xFrac: 0.20, yFrac: 0.72, rx: 0.34, ry: 0.11, rot: 0.12, phase: 2.9, alpha: 0.065 },
  { xFrac: 0.78, yFrac: 0.76, rx: 0.32, ry: 0.12, rot: -0.18, phase: 4.1, alpha: 0.065 },
  { xFrac: 0.50, yFrac: 0.88, rx: 0.46, ry: 0.10, rot: 0.02, phase: 0.9, alpha: 0.050 },
];

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Renders the subtle monochrome full-moon sky and dark mountain horizon ridge onto
 * an offscreen buffer whenever the viewport resizes.
 */
function createAtmosphereBackdrop(width: number, height: number): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = Math.max(1, width);
  offscreen.height = Math.max(1, height);
  const ctx = offscreen.getContext('2d');
  if (!ctx) return offscreen;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  const moonX = width * (width >= 1024 ? 0.55 : 0.54);
  const moonY = height * 0.34;
  const moonRadius = clamp(Math.min(width, height) * 0.25, 115, 250);

  const haloGrad = ctx.createRadialGradient(
    moonX + moonRadius * 0.18,
    moonY - moonRadius * 0.14,
    moonRadius * 0.45,
    moonX,
    moonY,
    moonRadius * 1.95
  );
  haloGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  haloGrad.addColorStop(0.55, 'rgba(180, 180, 190, 0.045)');
  haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonRadius * 1.95, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonRadius, 0, Math.PI * 2);
  ctx.clip();

  const moonBase = ctx.createRadialGradient(
    moonX + moonRadius * 0.48,
    moonY - moonRadius * 0.24,
    moonRadius * 0.08,
    moonX - moonRadius * 0.18,
    moonY + moonRadius * 0.12,
    moonRadius * 1.35
  );
  moonBase.addColorStop(0, 'rgba(232, 232, 236, 0.23)');
  moonBase.addColorStop(0.48, 'rgba(130, 130, 138, 0.12)');
  moonBase.addColorStop(0.85, 'rgba(34, 34, 38, 0.07)');
  moonBase.addColorStop(1, 'rgba(8, 8, 10, 0.02)');
  ctx.fillStyle = moonBase;
  ctx.fillRect(moonX - moonRadius, moonY - moonRadius, moonRadius * 2, moonRadius * 2);

  const rand = mulberry32(4208);
  for (let i = 0; i < 48; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * moonRadius * 0.88;
    const cx = moonX + Math.cos(angle) * dist;
    const cy = moonY + Math.sin(angle) * dist;
    const cr = moonRadius * (0.015 + rand() * 0.065);
    const bright = rand() > 0.42;

    ctx.fillStyle = bright
      ? `rgba(210, 210, 220, ${(0.015 + rand() * 0.045).toFixed(3)})`
      : `rgba(12, 12, 16, ${(0.05 + rand() * 0.09).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }

  const terminator = ctx.createRadialGradient(
    moonX + moonRadius * 0.56,
    moonY - moonRadius * 0.28,
    moonRadius * 0.15,
    moonX - moonRadius * 0.35,
    moonY + moonRadius * 0.32,
    moonRadius * 1.25
  );
  terminator.addColorStop(0, 'rgba(0, 0, 0, 0)');
  terminator.addColorStop(0.65, 'rgba(0, 0, 0, 0.45)');
  terminator.addColorStop(1, 'rgba(0, 0, 0, 0.88)');
  ctx.fillStyle = terminator;
  ctx.fillRect(moonX - moonRadius, moonY - moonRadius, moonRadius * 2, moonRadius * 2);
  ctx.restore();

  const ridgeBaseY = height * 0.94;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, height);
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const rx = (i / steps) * width;
    const peak =
      Math.sin(i * 0.72 + 0.3) * height * 0.025 +
      Math.cos(i * 1.55) * height * 0.016 +
      (i % 3 === 1 ? height * 0.018 : 0);
    ctx.lineTo(rx, ridgeBaseY - Math.max(0, peak));
  }
  ctx.lineTo(width, height);
  ctx.closePath();

  const ridgeGrad = ctx.createLinearGradient(0, ridgeBaseY - height * 0.06, 0, height);
  ridgeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.065)');
  ridgeGrad.addColorStop(0.28, 'rgba(22, 22, 26, 0.35)');
  ridgeGrad.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
  ctx.fillStyle = ridgeGrad;
  ctx.fill();
  ctx.restore();

  return offscreen;
}

function drawMistLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number
): void {
  for (const puff of MIST_PUFFS) {
    const xOffset = Math.sin(elapsed * 0.18 + puff.phase) * width * 0.045;
    const cx = puff.xFrac * width + xOffset;
    const cy = puff.yFrac * height + Math.cos(elapsed * 0.14 + puff.phase) * height * 0.018;
    const rx = puff.rx * width;
    const ry = puff.ry * height;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(puff.rot + Math.sin(elapsed * 0.09 + puff.phase) * 0.04);
    ctx.scale(1, ry / Math.max(1, rx));

    const grad = ctx.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
    grad.addColorStop(0, `rgba(255, 255, 255, ${puff.alpha})`);
    grad.addColorStop(0.55, `rgba(210, 210, 220, ${(puff.alpha * 0.42).toFixed(4)})`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Draws expanding monochrome lunar sonar rings triggered on canvas click / tap.
 */
function drawSonarPulses(ctx: CanvasRenderingContext2D, state: DragonState): void {
  for (const pulse of state.pulses) {
    const p = clamp(pulse.ageSec / PULSE_LIFETIME_SEC, 0, 1);
    const easeOut = 1 - (1 - p) * (1 - p);
    const fade = (1 - p) * (1 - p);

    // Primary sharp sonar wave
    const radius1 = (8 + easeOut * 145) * state.scale;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${(fade * 0.44).toFixed(3)})`;
    ctx.lineWidth = Math.max(0.6, (1.8 - p * 1.1) * state.scale);
    ctx.beginPath();
    ctx.arc(pulse.x, pulse.y, radius1, 0, Math.PI * 2);
    ctx.stroke();

    // Delayed inner harmonic ripple
    if (p > 0.14) {
      const p2 = clamp((p - 0.14) / 0.86, 0, 1);
      const ease2 = 1 - (1 - p2) * (1 - p2);
      const fade2 = (1 - p2) * (1 - p2);
      const radius2 = (4 + ease2 * 96) * state.scale;
      ctx.strokeStyle = `rgba(220, 226, 240, ${(fade2 * 0.28).toFixed(3)})`;
      ctx.lineWidth = Math.max(0.5, 1.1 * state.scale);
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/**
 * Rasterizes the Z-sorted 3D polygonal dragon mesh onto an offscreen composite buffer
 * with Blinn-Phong lunar monochrome shading and hollow recessed orbital eye cutout,
 * then composites outer moonlight bloom + crisp luminous 3D body onto the viewport.
 */
function drawSculptedDragon3D(
  ctx: CanvasRenderingContext2D,
  layerCanvas: HTMLCanvasElement,
  layerCtx: CanvasRenderingContext2D,
  dpr: number,
  width: number,
  height: number,
  state: DragonState
): void {
  const facets = computeProjectedDragonFacets(state, { width, height });

  layerCtx.save();
  layerCtx.setTransform(1, 0, 0, 1, 0, 0);
  layerCtx.clearRect(0, 0, layerCanvas.width, layerCanvas.height);
  layerCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  layerCtx.lineJoin = 'round';
  layerCtx.lineWidth = 0.72;

  const dashGlowBoost = state.highlightBoost * 0.16;

  for (const facet of facets) {
    if (facet.pts.length < 3) continue;

    layerCtx.beginPath();
    layerCtx.moveTo(facet.pts[0].x, facet.pts[0].y);
    for (let i = 1; i < facet.pts.length; i++) {
      layerCtx.lineTo(facet.pts[i].x, facet.pts[i].y);
    }
    layerCtx.closePath();

    if (facet.isRecessedEye) {
      layerCtx.globalCompositeOperation = 'destination-out';
      layerCtx.fillStyle = '#000000';
      layerCtx.fill();
      layerCtx.globalCompositeOperation = 'source-over';
      continue;
    }

    const shaded = Math.min(1, facet.shade + dashGlowBoost);
    // Cool silver-slate shaded facets rising to brilliant alabaster highlights
    const baseLuma = Math.round(115 + shaded * 140);
    const blueHint = Math.min(255, baseLuma + Math.round((1 - shaded) * 14));
    const color = `rgb(${baseLuma}, ${Math.min(255, baseLuma + 3)}, ${blueHint})`;
    layerCtx.fillStyle = color;
    layerCtx.strokeStyle = color;
    layerCtx.fill();
    layerCtx.stroke();
  }

  layerCtx.restore();

  // Pass 1: Atmospheric moonlight aura around the 3D dragon silhouette
  ctx.save();
  ctx.globalAlpha = 0.28 + state.highlightBoost * 0.14;
  ctx.shadowColor = 'rgba(255, 255, 255, 0.94)';
  ctx.shadowBlur = (18 + state.highlightBoost * 10) * state.scale;
  ctx.drawImage(layerCanvas, 0, 0, width, height);
  ctx.restore();

  // Pass 2: Seamless gleaming 3D sculpted porcelain-silver dragon
  ctx.save();
  ctx.globalAlpha = Math.min(0.96, 0.88 + state.highlightBoost * 0.08);
  ctx.drawImage(layerCanvas, 0, 0, width, height);
  ctx.restore();
}

export const DragonBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragonRef = useRef<DragonState | null>(null);
  const targetRef = useRef<DragonTarget>({ x: 0, y: 0, active: false });
  const backdropRef = useRef<HTMLCanvasElement | null>(null);
  const dragonLayerRef = useRef<HTMLCanvasElement | null>(null);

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
        targetRef.current.y = height * 0.42;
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

      drawMistLayer(ctx, width, height, elapsedSec);

      if (dragonRef.current) {
        drawSonarPulses(ctx, dragonRef.current);
        drawSculptedDragon3D(ctx, layerCanvas, layerCtx, dpr, width, height, dragonRef.current);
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

        dragonRef.current = stepDragonKinematics(
          dragonRef.current,
          targetRef.current,
          dtSec,
          elapsedSec,
          { width, height }
        );
        // Decay scroll momentum cleanly after scroll input stops
        if (targetRef.current.scrollVelocityY) {
          targetRef.current.scrollVelocityY *= Math.exp(-clamp(dtSec, 0.001, 0.05) * 6.5);
          if (Math.abs(targetRef.current.scrollVelocityY) < 8) {
            targetRef.current.scrollVelocityY = 0;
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
