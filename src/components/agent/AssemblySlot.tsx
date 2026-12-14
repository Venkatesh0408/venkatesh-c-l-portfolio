import React, { useEffect, useRef } from 'react';
import { useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import {
  BuildSectionId,
  getSlotMoveProgress,
  getSlotStage,
  getSlotTiming,
} from '../../utils/agentBuildTimeline';

interface AssemblySlotProps {
  slotId: string;
  sectionId?: BuildSectionId;
  children: React.ReactNode;
  className?: string;
  label?: string;
  fullHeight?: boolean;
  preserveStaticPosition?: boolean;
}

/**
 * Pure black-canvas container that moves real UI elements along organic ease-out paths
 * locked to their active cursor pointer, including left-to-right sweep reveal for navbar rails
 * and subtle tactile press feedback when placing interactive buttons/pills.
 */
export const AssemblySlot: React.FC<AssemblySlotProps> = ({
  slotId,
  sectionId,
  children,
  className = '',
  fullHeight = false,
}) => {
  const { sections, registerSlotElement } = useAgentBuildTiming();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    registerSlotElement(slotId, wrapperRef.current);
    return () => registerSlotElement(slotId, null);
  }, [slotId, registerSlotElement]);

  const timing = getSlotTiming(slotId);
  const resolvedSection: BuildSectionId = sectionId ?? timing?.sectionId ?? 'hero';
  const sectionState = sections[resolvedSection];
  const sectionPhase = sectionState?.phase ?? 'completed';
  const elapsedMs = sectionState?.elapsedMs ?? 0;

  const isControlled = sectionPhase !== 'completed' && sectionPhase !== 'idle';
  const stage = isControlled ? getSlotStage(slotId, elapsedMs, sectionPhase) : 'snapped';
  const moveProgress = isControlled ? getSlotMoveProgress(slotId, elapsedMs, sectionPhase) : 1;

  const isSweep = timing?.visualKind === 'sweep';
  const isButtonOrPill =
    timing?.visualKind === 'button' || timing?.visualKind === 'pill';

  const isTactilePress = Boolean(
    isControlled &&
      isButtonOrPill &&
      timing &&
      elapsedMs >= timing.moveEndMs - 25 &&
      elapsedMs <= timing.moveEndMs + 115
  );

  const ox = timing?.moveOffset.x ?? 0;
  const oy = timing?.moveOffset.y ?? 16;
  const currentDx = isSweep ? 0 : ox * (1 - moveProgress);
  const currentDy = isSweep ? 0 : oy * (1 - moveProgress);
  const baseScale = isSweep ? 1 : 0.965 + 0.035 * moveProgress;
  const currentScale = isTactilePress ? 0.97 : baseScale;
  const revealOpacity = isSweep ? 1 : Math.min(1, Math.pow(moveProgress, 0.72) * 1.18);

  const sweepClipRight = isSweep ? Math.max(0, 100 - Math.round(moveProgress * 100)) : 0;

  const contentStyle: React.CSSProperties | undefined = !isControlled
    ? undefined
    : stage === 'hidden'
    ? {
        opacity: 0,
        visibility: 'hidden',
        transform: isSweep
          ? undefined
          : `translate3d(${ox}px, ${oy}px, 0) scale(0.965)`,
        clipPath: isSweep ? 'inset(0 100% 0 0)' : undefined,
        pointerEvents: 'none',
      }
    : stage === 'placing'
    ? {
        opacity: Number(revealOpacity.toFixed(3)),
        transform: `translate3d(${currentDx.toFixed(1)}px, ${currentDy.toFixed(1)}px, 0) scale(${currentScale.toFixed(4)})`,
        clipPath: isSweep && sweepClipRight > 0 ? `inset(0 ${sweepClipRight}% 0 0)` : undefined,
        pointerEvents: moveProgress >= 0.95 ? 'auto' : 'none',
      }
    : undefined;

  return (
    <div
      ref={wrapperRef}
      data-agent-slot={slotId}
      data-agent-section={resolvedSection}
      data-agent-stage={stage}
      className={className}
    >
      <div
        className={`w-full min-w-0 ${fullHeight ? 'h-full flex flex-col' : ''} ${
          isControlled
            ? 'transition-[opacity,transform] duration-75 ease-out will-change-[opacity,transform]'
            : ''
        }`}
        style={contentStyle}
        aria-hidden={stage === 'hidden' ? true : undefined}
      >
        {children}
      </div>
    </div>
  );
};
