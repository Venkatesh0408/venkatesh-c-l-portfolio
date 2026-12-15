/**
 * Lightweight zero-re-render pointer delegation driving monochrome border spotlight
 * glow and subtle 3D perspective glass tilt on `.hud-panel` and `[data-glass-card]` surfaces.
 */

export function attachGlassSpotlightEffects(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const prefersReduced =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  if (prefersReduced || coarsePointer) {
    return () => {};
  }

  let activeCard: HTMLElement | null = null;
  let rafPending = false;
  let lastClientX = 0;
  let lastClientY = 0;

  const clearCard = (el: HTMLElement | null) => {
    if (!el) return;
    el.removeAttribute('data-spot-active');
    el.style.removeProperty('--tilt-x');
    el.style.removeProperty('--tilt-y');
  };

  const applyUpdate = () => {
    rafPending = false;
    const target = document.elementFromPoint(lastClientX, lastClientY);
    const nextCard = target?.closest<HTMLElement>('.hud-panel, [data-glass-card]') ?? null;

    if (activeCard && activeCard !== nextCard) {
      clearCard(activeCard);
    }
    activeCard = nextCard;
    if (!activeCard) return;

    // Never tilt if modal dialog is obscuring card beneath cursor
    if (target?.closest('[role="dialog"]')) {
      clearCard(activeCard);
      activeCard = null;
      return;
    }

    const rect = activeCard.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const relX = lastClientX - rect.left;
    const relY = lastClientY - rect.top;
    const normX = (relX / rect.width) * 2 - 1; // -1 .. 1
    const normY = (relY / rect.height) * 2 - 1;

    // Keep subtle ±2.1deg tactile tilt + tight radial spotlight coordinates
    const maxTiltDeg = rect.height > 440 ? 1.15 : 2.1;
    const tiltY = Number((normX * maxTiltDeg).toFixed(2));
    const tiltX = Number((-normY * maxTiltDeg).toFixed(2));

    activeCard.setAttribute('data-spot-active', 'true');
    activeCard.style.setProperty('--spot-x', `${Math.round(relX)}px`);
    activeCard.style.setProperty('--spot-y', `${Math.round(relY)}px`);
    activeCard.style.setProperty('--tilt-x', `${tiltX}deg`);
    activeCard.style.setProperty('--tilt-y', `${tiltY}deg`);
  };

  const handlePointerMove = (e: PointerEvent) => {
    lastClientX = e.clientX;
    lastClientY = e.clientY;
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(applyUpdate);
    }
  };

  const handleLeave = () => {
    clearCard(activeCard);
    activeCard = null;
  };

  window.addEventListener('pointermove', handlePointerMove, { passive: true });
  document.addEventListener('mouseleave', handleLeave, { passive: true });

  return () => {
    window.removeEventListener('pointermove', handlePointerMove);
    document.removeEventListener('mouseleave', handleLeave);
    clearCard(activeCard);
  };
}
