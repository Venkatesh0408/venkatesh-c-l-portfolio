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
 * Pure black-canvas container with ZERO wireframe/loading placeholder boxes:
 * reserves exact final layout dimensions (zero CLS) while sliding the real UI
 * component smoothly into place locked pixel-for-pixel to its active cursor agent.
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

  const ox = timing?.moveOffset.x ?? 0;
  const oy = timing?.moveOffset.y ?? 12;
  const currentDx = ox * (1 - moveProgress);
  const currentDy = oy * (1 - moveProgress);
  const currentScale = 0.97 + 0.03 * moveProgress;
  const revealOpacity = Math.min(1, moveProgress * 1.4);

  const contentStyle: React.CSSProperties | undefined = !isControlled
    ? undefined
    : stage === 'hidden'
    ? {
        opacity: 0,
        visibility: 'hidden',
        transform: `translate3d(${ox}px, ${oy}px, 0) scale(0.97)`,
        pointerEvents: 'none',
      }
    : stage === 'placing'
    ? {
        opacity: Number(revealOpacity.toFixed(3)),
        transform: `translate3d(${currentDx.toFixed(1)}px, ${currentDy.toFixed(1)}px, 0) scale(${currentScale.toFixed(4)})`,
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
            ? 'transition-[opacity,transform] duration-100 ease-linear will-change-[opacity,transform]'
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
