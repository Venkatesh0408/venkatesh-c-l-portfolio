import React from 'react';
import { useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import { BuildSectionId, getSlotTiming } from '../../utils/agentBuildTimeline';

interface TypedTextProps {
  text: string;
  slotId: string;
  sectionId?: BuildSectionId;
  startMs?: number;
  endMs?: number;
  className?: string;
  asBlock?: boolean;
  showCaret?: boolean;
}

/**
 * Streams text character-by-character synchronized cleanly to its section build clock
 * using CSS grid stacking so exact multi-line height/width is reserved from frame 0 (zero CLS).
 */
export const TypedText: React.FC<TypedTextProps> = ({
  text,
  slotId,
  sectionId,
  startMs,
  endMs,
  className = '',
  asBlock = false,
  showCaret = true,
}) => {
  const { sections } = useAgentBuildTiming();
  const slotTiming = getSlotTiming(slotId);
  const resolvedSection: BuildSectionId = sectionId ?? slotTiming?.sectionId ?? 'hero';
  const sectionState = sections[resolvedSection];
  const sectionPhase = sectionState?.phase ?? 'completed';
  const elapsedMs = sectionState?.elapsedMs ?? 0;

  if (sectionPhase === 'idle' || sectionPhase === 'completed') {
    return <>{text}</>;
  }

  const effectiveStart =
    startMs ?? (slotTiming ? slotTiming.moveEndMs : 0);
  const effectiveEnd =
    endMs ?? (slotTiming ? slotTiming.snapAtMs : effectiveStart + 600);

  let visibleText = '';
  let isActivelyTyping = false;

  if (sectionPhase === 'assembling') {
    if (elapsedMs >= effectiveEnd) {
      visibleText = text;
    } else if (elapsedMs > effectiveStart) {
      const span = Math.max(1, effectiveEnd - effectiveStart);
      const ratio = Math.min(1, Math.max(0, (elapsedMs - effectiveStart) / span));
      const count = Math.max(1, Math.ceil(ratio * text.length));
      visibleText = text.slice(0, count);
      isActivelyTyping = count < text.length;
    }
  }

  const displayClass = asBlock ? 'grid w-full' : 'inline-grid align-baseline';

  return (
    <span className={`${displayClass} ${className}`}>
      <span className="col-start-1 row-start-1 invisible select-none pointer-events-none" aria-hidden="true">
        {text}
      </span>
      <span className="col-start-1 row-start-1" aria-hidden="true">
        {visibleText}
        {showCaret && isActivelyTyping && (
          <span className="inline-block w-[2px] h-[0.92em] bg-white ml-0.5 align-baseline animate-pulse" />
        )}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
};
