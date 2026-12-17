/**
 * Dynamic portfolio tour prompts, section exploration tracker, robot hand-gesture
 * cues, and end-of-page contact guidance helpers.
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

interface SectionGuideMeta {
  sectionId: string;
  message: string;
  ctaLabel: string;
  gesture: GuideGesture;
}

export const SECTION_GUIDE_SEQUENCE: readonly SectionGuideMeta[] = [
  {
    sectionId: 'projects',
    message: 'Discover my Projects!',
    ctaLabel: 'Explore Projects',
    gesture: 'pointDown',
  },
  {
    sectionId: 'skills',
    message: "You haven't explored my Skills yet!",
    ctaLabel: 'View Skills',
    gesture: 'pointRight',
  },
  {
    sectionId: 'achievements',
    message: 'Check out my Achievements!',
    ctaLabel: 'See Achievements',
    gesture: 'pointDown',
  },
  {
    sectionId: 'experience',
    message: "There's more to explore!",
    ctaLabel: 'Automation Experience',
    gesture: 'pointDown',
  },
  {
    sectionId: 'about',
    message: 'Read my Engineering Story!',
    ctaLabel: 'About Me',
    gesture: 'wave',
  },
  {
    sectionId: 'education',
    message: 'Explore my B.E. & Diploma path!',
    ctaLabel: 'View Education',
    gesture: 'pointDown',
  },
  {
    sectionId: 'languages',
    message: 'Check languages & versatility!',
    ctaLabel: 'Languages',
    gesture: 'pointRight',
  },
  {
    sectionId: 'contact',
    message: "Interested in working together? Let's connect!",
    ctaLabel: 'Contact Me',
    gesture: 'invite',
  },
];

export function computeGuideHint(
  activeSection: string,
  visitedSections: ReadonlySet<string>,
  cycleIndex: number
): GuideHint {
  const unvisited = SECTION_GUIDE_SEQUENCE.filter(
    (item) => item.sectionId !== activeSection && !visitedSections.has(item.sectionId)
  );

  // At the end of the portfolio or once sections have been explored, display the warm contact invite
  if (activeSection === 'contact' || unvisited.length === 0) {
    return {
      id: 'guide-connect-end',
      message: "Interested in working together? Let's connect!",
      targetSectionId: 'contact',
      ctaLabel: 'Contact Channels',
      gesture: 'invite',
      showContactLinks: true,
    };
  }

  // Filter out 'contact' while earlier sections still remain so users tour everything first
  const earlierUnvisited = unvisited.filter((item) => item.sectionId !== 'contact');
  const pool = earlierUnvisited.length > 0 ? earlierUnvisited : unvisited;
  const pick = pool[Math.abs(cycleIndex) % pool.length];

  return {
    id: `guide-${pick.sectionId}`,
    message: pick.message,
    targetSectionId: pick.sectionId,
    ctaLabel: pick.ctaLabel,
    gesture: pick.gesture,
    showContactLinks: pick.sectionId === 'contact',
  };
}
