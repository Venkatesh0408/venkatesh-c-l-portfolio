/**
 * Interaction-aware portfolio tour prompts. Picks contextual hints dynamically based
 * on sections/features the visitor hasn't explored yet, surfacing intermittently
 * instead of remaining pinned continuously.
 */

export type GuideGesture = 'none' | 'wave' | 'pointDown' | 'pointRight' | 'invite';

export interface GuideHint {
  id: string;
  message: string;
  targetSectionId: string;
  ctaLabel: string;
  gesture: GuideGesture;
  showContactLinks: boolean;
}

export interface VisitorInteractionSnapshot {
  activeSection: string;
  visitedSections: ReadonlySet<string>;
  exploredSkillsDetail?: boolean;
  exploredProjects?: boolean;
  interactedContact?: boolean;
  lastHintId?: string | null;
  pickSeed?: number;
}

interface SectionGuideMeta {
  sectionId: string;
  id: string;
  message: string;
  ctaLabel: string;
  gesture: GuideGesture;
}

export const SECTION_GUIDE_SEQUENCE: readonly SectionGuideMeta[] = [
  {
    sectionId: 'projects',
    id: 'guide-projects',
    message: 'Discover my Projects!',
    ctaLabel: 'Explore Projects',
    gesture: 'pointDown',
  },
  {
    sectionId: 'skills',
    id: 'guide-skills',
    message: "You haven't explored my Skills yet!",
    ctaLabel: 'View Skills',
    gesture: 'pointRight',
  },
  {
    sectionId: 'skills',
    id: 'guide-plc',
    message: 'See my PLC Hardware & Ladder Logic work!',
    ctaLabel: 'PLC & Automation',
    gesture: 'pointRight',
  },
  {
    sectionId: 'achievements',
    id: 'guide-achievements',
    message: 'Check out my Achievements!',
    ctaLabel: 'See Achievements',
    gesture: 'pointDown',
  },
  {
    sectionId: 'experience',
    id: 'guide-experience',
    message: "There's more to explore!",
    ctaLabel: 'Industrial Internships',
    gesture: 'pointDown',
  },
  {
    sectionId: 'about',
    id: 'guide-about',
    message: 'Read my Engineering Story!',
    ctaLabel: 'About Me',
    gesture: 'wave',
  },
  {
    sectionId: 'education',
    id: 'guide-education',
    message: 'Explore my B.E. & Diploma path!',
    ctaLabel: 'View Education',
    gesture: 'pointDown',
  },
  {
    sectionId: 'languages',
    id: 'guide-languages',
    message: 'Check languages & versatility!',
    ctaLabel: 'Languages',
    gesture: 'pointRight',
  },
  {
    sectionId: 'contact',
    id: 'guide-contact',
    message: "Interested in working together? Let's connect!",
    ctaLabel: 'Contact Channels',
    gesture: 'invite',
  },
];

export function selectContextualHint(snapshot: VisitorInteractionSnapshot): GuideHint | null {
  const {
    activeSection,
    visitedSections,
    exploredSkillsDetail = false,
    exploredProjects = false,
    interactedContact = false,
    lastHintId = null,
    pickSeed = 0,
  } = snapshot;

  // At #contact or once visitor explored key sections, offer a warm connect prompt cleanly
  if (activeSection === 'contact') {
    if (interactedContact) return null;
    return {
      id: 'guide-connect-end',
      message: "Interested in working together? Let's connect!",
      targetSectionId: 'contact',
      ctaLabel: 'Contact Channels',
      gesture: 'invite',
      showContactLinks: true,
    };
  }

  // Gather highlights corresponding to genuinely missed sections / interactions
  const missed: SectionGuideMeta[] = [];

  for (let i = 0; i < SECTION_GUIDE_SEQUENCE.length; i += 1) {
    const item = SECTION_GUIDE_SEQUENCE[i];
    if (item.sectionId === activeSection) continue;
    if (item.sectionId === 'contact') continue;

    if (item.id === 'guide-skills' || item.id === 'guide-plc') {
      if (!visitedSections.has('skills') || !exploredSkillsDetail) {
        missed.push(item);
      }
      continue;
    }

    if (item.id === 'guide-projects') {
      if (!visitedSections.has('projects') || !exploredProjects) {
        missed.push(item);
      }
      continue;
    }

    if (!visitedSections.has(item.sectionId)) {
      missed.push(item);
    }
  }

  // If visitor explored everything above contact and hasn't contacted yet, invite connect
  if (missed.length === 0) {
    if (!visitedSections.has('contact') || !interactedContact) {
      return {
        id: 'guide-connect-end',
        message: "Interested in working together? Let's connect!",
        targetSectionId: 'contact',
        ctaLabel: 'Contact Me',
        gesture: 'invite',
        showContactLinks: true,
      };
    }
    return null;
  }

  const nonRepeating = missed.filter((item) => item.id !== lastHintId);
  const pool = nonRepeating.length > 0 ? nonRepeating : missed;
  const pick = pool[Math.abs(Math.floor(pickSeed)) % pool.length];

  return {
    id: pick.id,
    message: pick.message,
    targetSectionId: pick.sectionId,
    ctaLabel: pick.ctaLabel,
    gesture: pick.gesture,
    showContactLinks: false,
  };
}
