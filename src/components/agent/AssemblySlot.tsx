import React, { useEffect, useRef } from 'react';
import { useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import {
  BuildSectionId,
  getSlotDrawProgress,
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
 * Stable wrapper reserving exact final DOM dimensions from frame 0 (zero CLS)
 * while drawing progressive CAD wireframes and locking UI modules per section.
 */
export const AssemblySlot: React.FC<AssemblySlotProps> = ({
  slotId,
  sectionId,
  children,
  className = '',
  label,
  fullHeight = false,
  preserveStaticPosition = false,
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
  const drawProgress = isControlled ? getSlotDrawProgress(slotId, elapsedMs, sectionPhase) : 1;

  const justSnapped = Boolean(
    sectionPhase === 'assembling' &&
      timing &&
      elapsedMs >= timing.snapAtMs &&
      elapsedMs <= timing.snapAtMs + 420
  );
  const agentTag = timing ? timing.agentId.toUpperCase() : 'AGENT';
  const isCompactControl = timing?.visualKind === 'button' || timing?.visualKind === 'pill';

  const contentStyle: React.CSSProperties | undefined = !isControlled
    ? undefined
    : stage === 'hidden'
    ? {
        opacity: 0,
        visibility: 'hidden',
        transform: 'translate3d(0, 6px, 0) scale(0.985)',
        pointerEvents: 'none',
      }
    : stage === 'wireframe'
    ? {
        opacity: 0.06,
        visibility: 'hidden',
        transform: 'translate3d(0, 3px, 0) scale(0.992)',
        pointerEvents: 'none',
      }
    : undefined;

  return (
    <div
      ref={wrapperRef}
      data-agent-slot={slotId}
      data-agent-section={resolvedSection}
      data-agent-stage={stage}
      className={`${!preserveStaticPosition && sectionPhase === 'assembling' && stage === 'wireframe' ? 'relative ' : ''}${className}`}
    >
      {/* CAD Wireframe Outline + Synchronized Progress Bar while cursor traces bounds */}
      {sectionPhase === 'assembling' && stage === 'wireframe' && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 z-20 ${
            isCompactControl ? 'rounded-xl' : 'rounded-2xl'
          } border border-dashed border-white/55 bg-white/[0.025] pointer-events-none overflow-hidden`}
        >
          {/* Synchronized top CAD laser trace tracking cursor progress 0% -> 100% */}
          <div
            className="h-[1.5px] bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)]"
            style={{ width: `${Math.round(drawProgress * 100)}%` }}
          />
          {!isCompactControl && (
            <div className="flex items-start justify-between p-1.5 sm:p-2 gap-2">
              <span className="px-1.5 py-0.5 rounded bg-black/95 border border-white/35 text-[9px] font-mono text-white/95 tracking-wider whitespace-nowrap truncate max-w-full">
                {agentTag} // WIREFRAME {label ? `· ${label}` : ''}
              </span>
              <span className="w-2 h-2 border-t-2 border-r-2 border-white/85 shrink-0" />
            </div>
          )}
        </div>
      )}

      {/* Brief Lock Flash upon pointer click snap */}
      {justSnapped && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 z-20 ${
            isCompactControl ? 'rounded-xl' : 'rounded-2xl'
          } border border-white/80 shadow-[0_0_20px_rgba(255,255,255,0.2)] pointer-events-none`}
        />
      )}

      <div
        className={`w-full min-w-0 ${fullHeight ? 'h-full flex flex-col' : ''} ${
          isControlled
            ? 'transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : ''
        }`}
        style={contentStyle}
        aria-hidden={isControlled && stage !== 'snapped' ? true : undefined}
      >
        {children}
      </div>
    </div>
  );
};
