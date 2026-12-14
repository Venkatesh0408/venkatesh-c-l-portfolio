import React from 'react';
import { useAgentBuildTiming } from '../../contexts/AgentBuildContext';
import {
  BuildSectionId,
  easeOutCubic,
  getRealisticTypeCount,
  getSlotTiming,
} from '../../utils/agentBuildTimeline';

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
 * Streams text with weighted word/punctuation bursts synchronized to the section clock
 * using CSS grid stacking so exact final footprint is reserved (zero CLS).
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

  const effectiveStart = startMs ?? (slotTiming ? slotTiming.moveEndMs : 0);
  const effectiveEnd = endMs ?? (slotTiming ? slotTiming.snapAtMs : effectiveStart + 550);

  let visibleText = '';
  let isActivelyTyping = false;

  if (sectionPhase === 'assembling') {
    const count = getRealisticTypeCount(text, elapsedMs, effectiveStart, effectiveEnd);
    visibleText = text.slice(0, count);
    isActivelyTyping = elapsedMs > effectiveStart && count < text.length;
  }

  const displayClass = asBlock ? 'grid w-full' : 'inline-grid align-baseline';

  return (
    <span className={`${displayClass} ${className}`}>
      <span
        className="col-start-1 row-start-1 invisible select-none pointer-events-none"
        aria-hidden="true"
      >
        {text}
      </span>
      <span className="col-start-1 row-start-1" aria-hidden="true">
        {visibleText}
        {showCaret && isActivelyTyping && (
          <span className="inline-block w-[1.5px] h-[0.95em] bg-white ml-[1px] align-baseline animate-pulse" />
        )}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
};

interface RevealAfterProps {
  slotId: string;
  sectionId?: BuildSectionId;
  startMs: number;
  endMs: number;
  children: React.ReactNode;
  className?: string;
}

/**
 * Softly reveals secondary metadata / action pills sequentially AFTER the primary
 * title or typed content begins, preventing static labels appearing ahead of typing.
 */
export const RevealAfter: React.FC<RevealAfterProps> = ({
  slotId,
  sectionId,
  startMs,
  endMs,
  children,
  className = '',
}) => {
  const { sections } = useAgentBuildTiming();
  const slotTiming = getSlotTiming(slotId);
  const resolvedSection: BuildSectionId = sectionId ?? slotTiming?.sectionId ?? 'hero';
  const sectionState = sections[resolvedSection];
  const sectionPhase = sectionState?.phase ?? 'completed';
  const elapsedMs = sectionState?.elapsedMs ?? 0;

  if (sectionPhase === 'idle' || sectionPhase === 'completed') {
    return <span className={className}>{children}</span>;
  }

  if (sectionPhase === 'pending' || elapsedMs <= startMs) {
    return (
      <span className={className} style={{ opacity: 0, pointerEvents: 'none' }}>
        {children}
      </span>
    );
  }

  const raw = Math.min(1, (elapsedMs - startMs) / Math.max(1, endMs - startMs));
  const opacity = easeOutCubic(raw);

  return (
    <span
      className={`transition-opacity duration-100 ${className}`}
      style={{
        opacity: Number(opacity.toFixed(3)),
        pointerEvents: raw >= 0.85 ? 'auto' : 'none',
      }}
    >
      {children}
    </span>
  );
};
