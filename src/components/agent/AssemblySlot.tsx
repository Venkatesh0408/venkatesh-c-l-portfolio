import React from 'react';
import { useAgentBuildActions, useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import { getSlotStage, getSlotTiming } from '../../utils/agentBuildTimeline';

interface AssemblySlotProps {
  slotId: string;
  children: React.ReactNode;
  className?: string;
  label?: string;
  preserveStaticPosition?: boolean;
}

/**
 * Keeps a stable DOM tree shape across all build phases so child component state,
 * lightbox dialogs, and button focus are never reset on phase transitions.
 */
export const AssemblySlot: React.FC<AssemblySlotProps> = ({
  slotId,
  children,
  className = '',
  label,
  preserveStaticPosition = false,
}) => {
  const { phase } = useAgentBuildActions();
  const { elapsedMs } = useAgentBuildTiming();

  const isAssembling = phase === 'assembling';
  const stage = isAssembling ? getSlotStage(slotId, elapsedMs, phase) : 'snapped';
  const timing = isAssembling ? getSlotTiming(slotId) : undefined;
  const dx = timing?.entryOffset.x ?? 0;
  const dy = timing?.entryOffset.y ?? 14;
  const justSnapped = Boolean(
    isAssembling && timing && elapsedMs >= timing.snapAtMs && elapsedMs <= timing.snapAtMs + 480
  );
  const agentTag = timing ? timing.agentId.toUpperCase() : 'AGENT';

  const contentStyle: React.CSSProperties | undefined = !isAssembling
    ? undefined
    : stage === 'hidden'
    ? {
        opacity: 0,
        visibility: 'hidden',
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.96)`,
        pointerEvents: 'none',
      }
    : stage === 'wireframe'
    ? {
        opacity: 0.08,
        visibility: 'hidden',
        transform: `translate3d(${dx * 0.45}px, ${dy * 0.45}px, 0) scale(0.985)`,
        pointerEvents: 'none',
      }
    : undefined;

  return (
    <div
      data-agent-slot={slotId}
      data-agent-stage={isAssembling ? stage : 'snapped'}
      className={`${!preserveStaticPosition && isAssembling && stage === 'wireframe' ? 'relative ' : ''}${className}`}
    >
      {/* CAD Blueprint Wireframe Outline drawn first while stage === 'wireframe' */}
      {isAssembling && stage === 'wireframe' && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 rounded-2xl border border-dashed border-white/55 bg-white/[0.02] pointer-events-none flex items-start justify-between p-1.5 sm:p-2 overflow-hidden gap-2"
        >
          <span className="px-1.5 py-0.5 rounded bg-black/90 border border-white/30 text-[9px] font-mono text-white/90 tracking-wider whitespace-nowrap truncate max-w-full">
            {agentTag} // WIREFRAME {label ? `· ${label}` : ''}
          </span>
          <span className="w-2 h-2 border-t-2 border-r-2 border-white/80 shrink-0" />
        </div>
      )}

      {/* Brief Lock Glow Flash upon snapping inside wireframe */}
      {justSnapped && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-20 rounded-2xl border border-white/80 shadow-[0_0_24px_rgba(255,255,255,0.22)] pointer-events-none"
        />
      )}

      <div
        className={`w-full min-w-0 ${
          isAssembling
            ? 'transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
            : ''
        }`}
        style={contentStyle}
        aria-hidden={isAssembling && stage !== 'snapped' ? true : undefined}
      >
        {children}
      </div>
    </div>
  );
};
