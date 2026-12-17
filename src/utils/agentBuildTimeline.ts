export const TOTAL_BUILD_DURATION_MS = 10000;

export type AgentBuildPhase = 'pending' | 'idle' | 'assembling' | 'completed';

export type SlotStage = 'hidden' | 'placing' | 'snapped';

export type SlotVisualKind = 'card' | 'button' | 'pill' | 'text' | 'row' | 'frame' | 'sweep';

export type BuildSectionId =
  | 'hero'
  | 'about'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'achievements'
  | 'languages'
  | 'contact'
  | 'footer';

export const SECTION_BUILD_ORDER: readonly BuildSectionId[] = [
  'hero',
  'about',
  'education',
  'experience',
  'projects',
  'skills',
  'achievements',
  'languages',
  'contact',
  'footer',
] as const;

export const SECTION_LABELS: Record<BuildSectionId, string> = {
  hero: 'NAVBAR & HERO',
  about: '01 // ABOUT',
  education: '02 // EDUCATION',
  experience: '03 // INTERNSHIPS',
  projects: '04 // PROJECTS',
  skills: '05 // SKILLS',
  achievements: '06 // ACHIEVEMENTS',
  languages: '07 // LANGUAGES',
  contact: '08 // CONTACT',
  footer: 'FOOTER',
};

export const SECTION_DURATIONS_MS: Record<BuildSectionId, number> = {
  hero: TOTAL_BUILD_DURATION_MS,
  about: 2600,
  education: 2200,
  experience: 2300,
  projects: 3000,
  skills: 2400,
  achievements: 2600,
  languages: 1900,
  contact: 2600,
  footer: 1900,
};

/**
 * Unifies real-time agent glide & typing speed across the initial Hero view
 * and all subsequent scrolled sections so no section feels rushed or frantic.
 */
export const SECTION_PLAYBACK_RATES: Record<BuildSectionId, number> = {
  hero: 0.62,
  about: 0.34,
  education: 0.34,
  experience: 0.34,
  projects: 0.34,
  skills: 0.34,
  achievements: 0.34,
  languages: 0.34,
  contact: 0.34,
  footer: 0.34,
};

export function getSectionPlaybackRate(sectionId: BuildSectionId | null | undefined): number {
  if (!sectionId) return 0.62;
  return SECTION_PLAYBACK_RATES[sectionId] ?? 0.34;
}

export interface AgentCursorDef {
  id: string;
  code: string;
  label: string;
}

export interface SlotTiming {
  slotId: string;
  sectionId: BuildSectionId;
  agentId: string;
  visualKind: SlotVisualKind;
  startAtMs: number;
  moveEndMs: number;
  snapAtMs: number;
  moveOffset: { x: number; y: number };
  actionLog: string;
}

export interface ElementRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CursorPose {
  x: number;
  y: number;
  opacity: number;
  isClicking: boolean;
}

export const AGENT_CURSORS: readonly AgentCursorDef[] = [
  { id: 'agent-01', code: '01', label: 'Nav' },
  { id: 'agent-02', code: '02', label: 'Header' },
  { id: 'agent-03', code: '03', label: 'Identity' },
  { id: 'agent-04', code: '04', label: 'Bio' },
  { id: 'agent-05', code: '05', label: 'Actions' },
  { id: 'agent-06', code: '06', label: 'Links' },
  { id: 'agent-07', code: '07', label: 'Awards' },
  { id: 'agent-08', code: '08', label: 'Records' },
  { id: 'agent-09', code: '09', label: 'Metrics' },
  { id: 'agent-10', code: '10', label: 'Verify' },
] as const;

export const ASSEMBLY_SLOTS: readonly SlotTiming[] = [
  // ======================== HERO & NAVBAR (10,000ms, 4 Staggered Waves) ========================
  // Wave 1 (0.1s – 2.5s): Navbar frame + horizontal nav sweep + Resume CTA + Right HUD container
  {
    slotId: 'nav-brand',
    sectionId: 'hero',
    agentId: 'agent-01',
    visualKind: 'frame',
    startAtMs: 80,
    moveEndMs: 680,
    snapAtMs: 820,
    moveOffset: { x: -56, y: -18 },
    actionLog: 'Agent 01 placing brand identity in header',
  },
  {
    slotId: 'nav-links',
    sectionId: 'hero',
    agentId: 'agent-01',
    visualKind: 'sweep',
    startAtMs: 920,
    moveEndMs: 2250,
    snapAtMs: 2350,
    moveOffset: { x: -16, y: 0 },
    actionLog: 'Agent 01 sweeping section navigation rail',
  },
  {
    slotId: 'nav-cta',
    sectionId: 'hero',
    agentId: 'agent-02',
    visualKind: 'button',
    startAtMs: 280,
    moveEndMs: 920,
    snapAtMs: 1120,
    moveOffset: { x: 48, y: -18 },
    actionLog: 'Agent 02 aligning View Resume header CTA',
  },
  {
    slotId: 'hero-badge',
    sectionId: 'hero',
    agentId: 'agent-02',
    visualKind: 'pill',
    startAtMs: 1380,
    moveEndMs: 1920,
    snapAtMs: 2850,
    moveOffset: { x: -48, y: 24 },
    actionLog: 'Agent 02 drafting applicant role pill',
  },
  {
    slotId: 'hero-cred-shell',
    sectionId: 'hero',
    agentId: 'agent-07',
    visualKind: 'frame',
    startAtMs: 360,
    moveEndMs: 1180,
    snapAtMs: 1380,
    moveOffset: { x: 72, y: -24 },
    actionLog: 'Agent 07 positioning Credential HUD frame',
  },
  {
    slotId: 'hero-hud-status',
    sectionId: 'hero',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1080,
    moveEndMs: 1520,
    snapAtMs: 2250,
    moveOffset: { x: 42, y: -12 },
    actionLog: 'Agent 10 verifying HUD status header',
  },

  // Wave 2 (1.1s – 6.2s): Hero Identity Typography -> Contact Meta -> Career Objective
  {
    slotId: 'hero-title',
    sectionId: 'hero',
    agentId: 'agent-03',
    visualKind: 'text',
    startAtMs: 1100,
    moveEndMs: 1580,
    snapAtMs: 3350,
    moveOffset: { x: -58, y: 20 },
    actionLog: 'Agent 03 typing VENKATESH C L & Robotics title',
  },
  {
    slotId: 'hero-meta',
    sectionId: 'hero',
    agentId: 'agent-03',
    visualKind: 'row',
    startAtMs: 3600,
    moveEndMs: 4100,
    snapAtMs: 5300,
    moveOffset: { x: -44, y: 22 },
    actionLog: 'Agent 03 typing Bengaluru location, phone & email',
  },
  {
    slotId: 'hero-objective',
    sectionId: 'hero',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 2200,
    moveEndMs: 2900,
    snapAtMs: 6350,
    moveOffset: { x: -64, y: 28 },
    actionLog: 'Agent 04 writing Career Objective statement',
  },

  // Wave 3 (2.4s – 8.4s): Right HUD Academic Rows Staggered Cleanly Top-to-Bottom
  {
    slotId: 'hero-award',
    sectionId: 'hero',
    agentId: 'agent-07',
    visualKind: 'card',
    startAtMs: 2350,
    moveEndMs: 3000,
    snapAtMs: 4250,
    moveOffset: { x: 56, y: 20 },
    actionLog: 'Agent 07 pinning Innovex 2026 First Prize',
  },
  {
    slotId: 'hero-edu-be-robotics',
    sectionId: 'hero',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 3450,
    moveEndMs: 4100,
    snapAtMs: 5250,
    moveOffset: { x: 60, y: 22 },
    actionLog: 'Agent 08 typing B.E. Robotics & 7.8 CGPA',
  },
  {
    slotId: 'hero-edu-diploma-eee',
    sectionId: 'hero',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 5500,
    moveEndMs: 6150,
    snapAtMs: 7350,
    moveOffset: { x: 60, y: 22 },
    actionLog: 'Agent 08 typing Diploma EEE & 8.29 CGPA',
  },
  {
    slotId: 'hero-edu-sslc',
    sectionId: 'hero',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 4550,
    moveEndMs: 5200,
    snapAtMs: 6250,
    moveOffset: { x: 60, y: 22 },
    actionLog: 'Agent 09 typing SSLC 70.8% score record',
  },
  {
    slotId: 'hero-cred-internships',
    sectionId: 'hero',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 6500,
    moveEndMs: 7150,
    snapAtMs: 8350,
    moveOffset: { x: 60, y: 22 },
    actionLog: 'Agent 09 linking Arrow & XNG Automation internships',
  },

  // Wave 4 (5.7s – 9.7s): Primary CTAs -> Social Uplinks -> Verified Seal
  {
    slotId: 'hero-btn-projects',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    startAtMs: 5750,
    moveEndMs: 6400,
    snapAtMs: 6550,
    moveOffset: { x: -32, y: 36 },
    actionLog: 'Agent 05 placing View Projects action button',
  },
  {
    slotId: 'hero-btn-resume',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    startAtMs: 6750,
    moveEndMs: 7400,
    snapAtMs: 7550,
    moveOffset: { x: 0, y: 36 },
    actionLog: 'Agent 05 placing View Resume action button',
  },
  {
    slotId: 'hero-btn-contact',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    startAtMs: 7750,
    moveEndMs: 8400,
    snapAtMs: 8550,
    moveOffset: { x: 32, y: 36 },
    actionLog: 'Agent 05 placing Contact Me action button',
  },
  {
    slotId: 'hero-link-linkedin',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    startAtMs: 6350,
    moveEndMs: 7000,
    snapAtMs: 7150,
    moveOffset: { x: -24, y: 28 },
    actionLog: 'Agent 06 connecting LinkedIn profile pill',
  },
  {
    slotId: 'hero-link-github',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    startAtMs: 7350,
    moveEndMs: 7950,
    snapAtMs: 8100,
    moveOffset: { x: 0, y: 28 },
    actionLog: 'Agent 06 connecting GitHub repository pill',
  },
  {
    slotId: 'hero-link-demo',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    startAtMs: 8300,
    moveEndMs: 8950,
    snapAtMs: 9100,
    moveOffset: { x: 24, y: 28 },
    actionLog: 'Agent 06 connecting Live Project Demo menu',
  },
  {
    slotId: 'hero-verified',
    sectionId: 'hero',
    agentId: 'agent-10',
    visualKind: 'pill',
    startAtMs: 8100,
    moveEndMs: 8700,
    snapAtMs: 9700,
    moveOffset: { x: 40, y: 24 },
    actionLog: 'Agent 10 verifying academic & engineering profile',
  },

  // ======================== 01 // ABOUT (2,600ms) ========================
  {
    slotId: 'about-heading',
    sectionId: 'about',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 360,
    snapAtMs: 820,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 01 About title',
  },
  {
    slotId: 'about-objective-card',
    sectionId: 'about',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 240,
    moveEndMs: 740,
    snapAtMs: 1850,
    moveOffset: { x: -58, y: 24 },
    actionLog: 'Agent 04 typing full Career Objective statement',
  },
  {
    slotId: 'about-interests-shell',
    sectionId: 'about',
    agentId: 'agent-06',
    visualKind: 'frame',
    startAtMs: 520,
    moveEndMs: 1020,
    snapAtMs: 1180,
    moveOffset: { x: 0, y: 36 },
    actionLog: 'Agent 06 placing Areas of Interest container',
  },
  {
    slotId: 'about-interest-0',
    sectionId: 'about',
    agentId: 'agent-07',
    visualKind: 'pill',
    startAtMs: 1080,
    moveEndMs: 1480,
    snapAtMs: 1680,
    moveOffset: { x: -28, y: 24 },
    actionLog: 'Agent 07 placing Robotics discipline',
  },
  {
    slotId: 'about-interest-1',
    sectionId: 'about',
    agentId: 'agent-08',
    visualKind: 'pill',
    startAtMs: 1140,
    moveEndMs: 1540,
    snapAtMs: 1740,
    moveOffset: { x: -24, y: 24 },
    actionLog: 'Agent 08 placing Embedded Systems',
  },
  {
    slotId: 'about-interest-2',
    sectionId: 'about',
    agentId: 'agent-09',
    visualKind: 'pill',
    startAtMs: 1200,
    moveEndMs: 1600,
    snapAtMs: 1800,
    moveOffset: { x: 24, y: 24 },
    actionLog: 'Agent 09 placing Industrial Automation',
  },
  {
    slotId: 'about-interest-3',
    sectionId: 'about',
    agentId: 'agent-10',
    visualKind: 'pill',
    startAtMs: 1260,
    moveEndMs: 1660,
    snapAtMs: 1860,
    moveOffset: { x: 28, y: 24 },
    actionLog: 'Agent 10 placing Electrical Automation',
  },
  {
    slotId: 'about-interest-4',
    sectionId: 'about',
    agentId: 'agent-07',
    visualKind: 'pill',
    startAtMs: 1740,
    moveEndMs: 2120,
    snapAtMs: 2300,
    moveOffset: { x: -28, y: 24 },
    actionLog: 'Agent 07 placing Electronics Engineering',
  },
  {
    slotId: 'about-interest-5',
    sectionId: 'about',
    agentId: 'agent-08',
    visualKind: 'pill',
    startAtMs: 1800,
    moveEndMs: 2180,
    snapAtMs: 2360,
    moveOffset: { x: -24, y: 24 },
    actionLog: 'Agent 08 placing Additive Manufacturing',
  },
  {
    slotId: 'about-interest-6',
    sectionId: 'about',
    agentId: 'agent-09',
    visualKind: 'pill',
    startAtMs: 1860,
    moveEndMs: 2240,
    snapAtMs: 2420,
    moveOffset: { x: 24, y: 24 },
    actionLog: 'Agent 09 placing Aerospace Engineering',
  },
  {
    slotId: 'about-interest-7',
    sectionId: 'about',
    agentId: 'agent-10',
    visualKind: 'pill',
    startAtMs: 1920,
    moveEndMs: 2320,
    snapAtMs: 2500,
    moveOffset: { x: 28, y: 24 },
    actionLog: 'Agent 10 placing Machine Vision',
  },

  // ======================== 02 // EDUCATION (2,200ms) ========================
  {
    slotId: 'edu-heading',
    sectionId: 'education',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 360,
    snapAtMs: 740,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 02 Education heading',
  },
  {
    slotId: 'edu-be-robotics',
    sectionId: 'education',
    agentId: 'agent-07',
    visualKind: 'row',
    startAtMs: 320,
    moveEndMs: 780,
    snapAtMs: 1220,
    moveOffset: { x: -52, y: 20 },
    actionLog: 'Agent 07 typing B.E. Robotics & Automation record',
  },
  {
    slotId: 'edu-diploma-eee',
    sectionId: 'education',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 740,
    moveEndMs: 1200,
    snapAtMs: 1640,
    moveOffset: { x: -52, y: 20 },
    actionLog: 'Agent 08 typing Diploma EEE record',
  },
  {
    slotId: 'edu-sslc',
    sectionId: 'education',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 1180,
    moveEndMs: 1640,
    snapAtMs: 2080,
    moveOffset: { x: -52, y: 20 },
    actionLog: 'Agent 09 typing SSLC academic score',
  },

  // ======================== 03 // EXPERIENCE (2,300ms) ========================
  {
    slotId: 'exp-heading',
    sectionId: 'experience',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 360,
    snapAtMs: 740,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 03 Internship Experience heading',
  },
  {
    slotId: 'exp-arrow-automation',
    sectionId: 'experience',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 340,
    moveEndMs: 880,
    snapAtMs: 1580,
    moveOffset: { x: -58, y: 28 },
    actionLog: 'Agent 04 typing Arrow Automation internship',
  },
  {
    slotId: 'exp-xng-automation',
    sectionId: 'experience',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 760,
    moveEndMs: 1320,
    snapAtMs: 2140,
    moveOffset: { x: 58, y: 28 },
    actionLog: 'Agent 05 typing XNG Automation internship',
  },

  // ======================== 04 // PROJECTS (3,000ms) ========================
  {
    slotId: 'proj-heading',
    sectionId: 'projects',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 340,
    snapAtMs: 700,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 04 Projects heading',
  },
  {
    slotId: 'proj-tabs',
    sectionId: 'projects',
    agentId: 'agent-02',
    visualKind: 'pill',
    startAtMs: 240,
    moveEndMs: 720,
    snapAtMs: 880,
    moveOffset: { x: 46, y: 18 },
    actionLog: 'Agent 02 placing project track filter bar',
  },
  {
    slotId: 'proj-submersible-micro-robot',
    sectionId: 'projects',
    agentId: 'agent-03',
    visualKind: 'card',
    startAtMs: 460,
    moveEndMs: 980,
    snapAtMs: 1500,
    moveOffset: { x: -56, y: 28 },
    actionLog: 'Agent 03 typing Submersible Micro Robot flagship',
  },
  {
    slotId: 'proj-automated-fish-boat',
    sectionId: 'projects',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 940,
    moveEndMs: 1460,
    snapAtMs: 1980,
    moveOffset: { x: -56, y: 28 },
    actionLog: 'Agent 04 typing Automated Fish-Catching Boat',
  },
  {
    slotId: 'proj-plc-object-segregation',
    sectionId: 'projects',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 1420,
    moveEndMs: 1940,
    snapAtMs: 2440,
    moveOffset: { x: -56, y: 28 },
    actionLog: 'Agent 05 typing PLC Object Segregation prototype',
  },
  {
    slotId: 'proj-ai-health-assistant',
    sectionId: 'projects',
    agentId: 'agent-06',
    visualKind: 'card',
    startAtMs: 1900,
    moveEndMs: 2420,
    snapAtMs: 2880,
    moveOffset: { x: -56, y: 28 },
    actionLog: 'Agent 06 typing AI Health Assistant project',
  },

  // ======================== 05 // SKILLS (2,400ms) ========================
  {
    slotId: 'skills-heading',
    sectionId: 'skills',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 340,
    snapAtMs: 700,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 05 Technical Skills heading',
  },
  {
    slotId: 'skills-cat-0',
    sectionId: 'skills',
    agentId: 'agent-03',
    visualKind: 'card',
    startAtMs: 320,
    moveEndMs: 780,
    snapAtMs: 1140,
    moveOffset: { x: -52, y: 24 },
    actionLog: 'Agent 03 typing Embedded & Electronics card',
  },
  {
    slotId: 'skills-cat-1',
    sectionId: 'skills',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 640,
    moveEndMs: 1100,
    snapAtMs: 1460,
    moveOffset: { x: 52, y: 24 },
    actionLog: 'Agent 04 typing Industrial Automation card',
  },
  {
    slotId: 'skills-cat-2',
    sectionId: 'skills',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 1020,
    moveEndMs: 1480,
    snapAtMs: 1860,
    moveOffset: { x: -52, y: 24 },
    actionLog: 'Agent 05 typing Design & Fabrication card',
  },
  {
    slotId: 'skills-cat-3',
    sectionId: 'skills',
    agentId: 'agent-06',
    visualKind: 'card',
    startAtMs: 1400,
    moveEndMs: 1880,
    snapAtMs: 2280,
    moveOffset: { x: 52, y: 24 },
    actionLog: 'Agent 06 typing Project Tools & Platforms card',
  },

  // ======================== 06 // ACHIEVEMENTS (2,600ms) ========================
  {
    slotId: 'ach-heading',
    sectionId: 'achievements',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 340,
    snapAtMs: 700,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 06 Achievements heading',
  },
  {
    slotId: 'ach-awards-shell',
    sectionId: 'achievements',
    agentId: 'agent-07',
    visualKind: 'frame',
    startAtMs: 260,
    moveEndMs: 740,
    snapAtMs: 880,
    moveOffset: { x: -54, y: 24 },
    actionLog: 'Agent 07 placing Awards & Recognitions panel',
  },
  {
    slotId: 'ach-workshops-shell',
    sectionId: 'achievements',
    agentId: 'agent-06',
    visualKind: 'frame',
    startAtMs: 360,
    moveEndMs: 840,
    snapAtMs: 980,
    moveOffset: { x: 54, y: 24 },
    actionLog: 'Agent 06 placing Workshops & Activities panel',
  },
  {
    slotId: 'ach-award-innovesta',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 680,
    moveEndMs: 1060,
    snapAtMs: 1220,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 08 typing INNOVESTA 2K26 certificate',
  },
  {
    slotId: 'ach-award-innovex',
    sectionId: 'achievements',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 860,
    moveEndMs: 1240,
    snapAtMs: 1400,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 09 typing Innovex 2026 First Prize',
  },
  {
    slotId: 'ach-award-silent-stream',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 1260,
    moveEndMs: 1640,
    snapAtMs: 1800,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 08 typing Silent Stream SCR award',
  },
  {
    slotId: 'ach-award-sports',
    sectionId: 'achievements',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 1460,
    moveEndMs: 1840,
    snapAtMs: 2000,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 09 typing Tug of War & Chess trophies',
  },
  {
    slotId: 'ach-award-agentic-ai',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 1840,
    moveEndMs: 2220,
    snapAtMs: 2400,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 08 typing Agentic AI Hackathon certificate',
  },
  {
    slotId: 'ach-workshop-pneumatics',
    sectionId: 'achievements',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 960,
    moveEndMs: 1360,
    snapAtMs: 1520,
    moveOffset: { x: 36, y: 18 },
    actionLog: 'Agent 10 typing Pneumatics 5-day workshop',
  },
  {
    slotId: 'ach-workshop-smart-india-hackathon',
    sectionId: 'achievements',
    agentId: 'agent-05',
    visualKind: 'row',
    startAtMs: 1360,
    moveEndMs: 1780,
    snapAtMs: 1940,
    moveOffset: { x: 36, y: 18 },
    actionLog: 'Agent 05 typing Smart India Hackathon',
  },
  {
    slotId: 'ach-workshop-msme',
    sectionId: 'achievements',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1740,
    moveEndMs: 2260,
    snapAtMs: 2480,
    moveOffset: { x: 36, y: 18 },
    actionLog: 'Agent 10 typing MSME Hackathon activity',
  },

  // ======================== 07 // LANGUAGES (1,900ms) ========================
  {
    slotId: 'lang-heading',
    sectionId: 'languages',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 680,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 07 Languages heading',
  },
  {
    slotId: 'lang-shell',
    sectionId: 'languages',
    agentId: 'agent-02',
    visualKind: 'frame',
    startAtMs: 240,
    moveEndMs: 680,
    snapAtMs: 820,
    moveOffset: { x: 0, y: 32 },
    actionLog: 'Agent 02 placing Language Proficiencies card',
  },
  {
    slotId: 'lang-card-0',
    sectionId: 'languages',
    agentId: 'agent-03',
    visualKind: 'card',
    startAtMs: 660,
    moveEndMs: 1080,
    snapAtMs: 1320,
    moveOffset: { x: -42, y: 24 },
    actionLog: 'Agent 03 typing Kannada proficiency',
  },
  {
    slotId: 'lang-card-1',
    sectionId: 'languages',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 920,
    moveEndMs: 1340,
    snapAtMs: 1580,
    moveOffset: { x: 0, y: 28 },
    actionLog: 'Agent 04 typing Hindi proficiency',
  },
  {
    slotId: 'lang-card-2',
    sectionId: 'languages',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 1180,
    moveEndMs: 1580,
    snapAtMs: 1800,
    moveOffset: { x: 42, y: 24 },
    actionLog: 'Agent 05 typing English proficiency',
  },

  // ======================== 08 // CONTACT (2,600ms) ========================
  {
    slotId: 'contact-heading',
    sectionId: 'contact',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 340,
    snapAtMs: 700,
    moveOffset: { x: -48, y: 18 },
    actionLog: 'Agent 01 typing Section 08 Contact heading',
  },
  {
    slotId: 'contact-channels-shell',
    sectionId: 'contact',
    agentId: 'agent-02',
    visualKind: 'frame',
    startAtMs: 240,
    moveEndMs: 720,
    snapAtMs: 880,
    moveOffset: { x: -54, y: 24 },
    actionLog: 'Agent 02 placing Direct Contact Channels frame',
  },
  {
    slotId: 'contact-email',
    sectionId: 'contact',
    agentId: 'agent-03',
    visualKind: 'row',
    startAtMs: 600,
    moveEndMs: 1000,
    snapAtMs: 1200,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 03 typing direct email address',
  },
  {
    slotId: 'contact-whatsapp',
    sectionId: 'contact',
    agentId: 'agent-04',
    visualKind: 'row',
    startAtMs: 860,
    moveEndMs: 1260,
    snapAtMs: 1460,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 04 typing WhatsApp direct link',
  },
  {
    slotId: 'contact-phone',
    sectionId: 'contact',
    agentId: 'agent-05',
    visualKind: 'row',
    startAtMs: 1120,
    moveEndMs: 1520,
    snapAtMs: 1720,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 05 typing phone uplink',
  },
  {
    slotId: 'contact-location',
    sectionId: 'contact',
    agentId: 'agent-06',
    visualKind: 'row',
    startAtMs: 1380,
    moveEndMs: 1760,
    snapAtMs: 1960,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 06 setting Bengaluru location',
  },
  {
    slotId: 'contact-links',
    sectionId: 'contact',
    agentId: 'agent-07',
    visualKind: 'row',
    startAtMs: 1620,
    moveEndMs: 2040,
    snapAtMs: 2220,
    moveOffset: { x: -36, y: 18 },
    actionLog: 'Agent 07 connecting LinkedIn, GitHub & Demo pills',
  },
  {
    slotId: 'contact-form-card',
    sectionId: 'contact',
    agentId: 'agent-08',
    visualKind: 'card',
    startAtMs: 980,
    moveEndMs: 1560,
    snapAtMs: 2440,
    moveOffset: { x: 58, y: 28 },
    actionLog: 'Agent 08 placing interactive Email & WhatsApp composer',
  },

  // ======================== FOOTER (1,900ms) ========================
  {
    slotId: 'footer-identity',
    sectionId: 'footer',
    agentId: 'agent-01',
    visualKind: 'card',
    startAtMs: 60,
    moveEndMs: 520,
    snapAtMs: 1120,
    moveOffset: { x: -48, y: 22 },
    actionLog: 'Agent 01 typing Footer summary',
  },
  {
    slotId: 'footer-index',
    sectionId: 'footer',
    agentId: 'agent-02',
    visualKind: 'row',
    startAtMs: 360,
    moveEndMs: 880,
    snapAtMs: 1180,
    moveOffset: { x: 0, y: 28 },
    actionLog: 'Agent 02 placing Portfolio Index links',
  },
  {
    slotId: 'footer-uplink',
    sectionId: 'footer',
    agentId: 'agent-03',
    visualKind: 'row',
    startAtMs: 680,
    moveEndMs: 1220,
    snapAtMs: 1520,
    moveOffset: { x: 48, y: 24 },
    actionLog: 'Agent 03 placing Direct Uplink channels',
  },
  {
    slotId: 'footer-bottom',
    sectionId: 'footer',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1160,
    moveEndMs: 1580,
    snapAtMs: 1800,
    moveOffset: { x: 0, y: 22 },
    actionLog: 'Agent 10 locking footer bar',
  },
];

const SLOT_BY_ID = new Map<string, SlotTiming>(ASSEMBLY_SLOTS.map((s) => [s.slotId, s]));

/** Returns all slot definitions associated with a specific portfolio section. */
export function getSlotsForSection(sectionId: BuildSectionId): readonly SlotTiming[] {
  return ASSEMBLY_SLOTS.filter((slot) => slot.sectionId === sectionId);
}

/** Returns current visual stage for a target UI slot inside its section timeline. */
export function getSlotStage(slotId: string, elapsedMs: number, phase: AgentBuildPhase): SlotStage {
  if (phase === 'idle' || phase === 'completed') {
    return 'snapped';
  }
  if (phase === 'pending') {
    return 'hidden';
  }
  const slot = SLOT_BY_ID.get(slotId);
  if (!slot) {
    return elapsedMs >= TOTAL_BUILD_DURATION_MS * 0.7 ? 'snapped' : 'placing';
  }
  if (elapsedMs >= slot.snapAtMs) return 'snapped';
  if (elapsedMs >= slot.startAtMs) return 'placing';
  return 'hidden';
}

/** Returns eased [0, 1] physical placement movement progress (easeOutCubic). */
export function getSlotMoveProgress(
  slotId: string,
  elapsedMs: number,
  phase: AgentBuildPhase
): number {
  if (phase === 'idle' || phase === 'completed') return 1;
  if (phase === 'pending') return 0;
  const slot = SLOT_BY_ID.get(slotId);
  if (!slot) return 1;
  if (elapsedMs <= slot.startAtMs) return 0;
  if (elapsedMs >= slot.moveEndMs) return 1;
  const span = Math.max(1, slot.moveEndMs - slot.startAtMs);
  return easeOutCubic((elapsedMs - slot.startAtMs) / span);
}

/**
 * Computes weighted human-like character count for realistic typing rhythm:
 * faster burst on continuous letters, brief natural beats on spaces & punctuation.
 */
export function getRealisticTypeCount(
  text: string,
  elapsedMs: number,
  startMs: number,
  endMs: number
): number {
  if (!text || elapsedMs <= startMs) return 0;
  if (elapsedMs >= endMs) return text.length;

  const span = Math.max(1, endMs - startMs);
  const initialFocusDelay = Math.min(45, span * 0.05);
  if (elapsedMs <= startMs + initialFocusDelay) return 0;

  const effectiveProgress = Math.min(
    1,
    (elapsedMs - (startMs + initialFocusDelay)) / Math.max(1, span - initialFocusDelay)
  );

  const weights = new Array<number>(text.length);
  let totalWeight = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    let w = 1;
    if (ch === ' ') {
      w = 1.35;
    } else if ('.,;:!?-–—/|•'.includes(ch)) {
      w = 2.25;
    }
    totalWeight += w;
    weights[i] = totalWeight;
  }

  const targetWeight = effectiveProgress * totalWeight;
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if (weights[i] <= targetWeight) {
      count = i + 1;
    } else {
      break;
    }
  }
  return Math.max(1, count);
}

export function getSlotTiming(slotId: string): SlotTiming | undefined {
  return SLOT_BY_ID.get(slotId);
}

/** Smooth deceleration ease-out cubic clamped to [0, 1] for physical object settle. */
export function easeOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - x, 3);
}

/** Deterministic ease-in-out cubic interpolation clamped to [0, 1]. */
export function easeInOutCubic(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function isRectVisibleInViewport(
  rect: ElementRect | undefined,
  vw: number,
  vh: number,
  slotId: string
): rect is ElementRect {
  if (!rect || rect.width <= 0 || rect.height <= 0) return false;
  if (rect.left + rect.width <= 4 || rect.left >= vw - 4) return false;
  const minVisibleBottom = slotId.startsWith('nav-') ? 2 : 16;
  return rect.top + rect.height > minVisibleBottom && rect.top < vh - 8;
}

function getVisibleRectSlice(slotId: string, rect: ElementRect, vw: number, vh: number) {
  const minTop = slotId.startsWith('nav-') ? 4 : 68;
  const visLeft = Math.max(6, Math.min(rect.left, vw - 20));
  const visRight = Math.max(visLeft + 16, Math.min(rect.left + rect.width, vw - 10));
  const visTop = Math.max(minTop, Math.min(rect.top, vh - 20));
  const visBot = Math.max(visTop + 14, Math.min(rect.top + rect.height, vh - 12));
  return {
    visLeft,
    visRight,
    visTop,
    visBot,
    visWidth: visRight - visLeft,
    visHeight: visBot - visTop,
  };
}

function computeGripAnchor(
  slot: SlotTiming,
  rect: ElementRect,
  vw: number,
  vh: number
): { startPt: { x: number; y: number }; endPt: { x: number; y: number } } {
  const { visLeft, visRight, visTop, visWidth, visHeight } = getVisibleRectSlice(
    slot.slotId,
    rect,
    vw,
    vh
  );

  if (slot.visualKind === 'sweep') {
    const cy = visTop + visHeight * 0.5;
    return {
      startPt: { x: visLeft + Math.min(18, visWidth * 0.1), y: cy },
      endPt: { x: visRight - Math.min(18, visWidth * 0.1), y: cy },
    };
  }

  if (slot.visualKind === 'button' || slot.visualKind === 'pill') {
    const pt = { x: visLeft + visWidth * 0.5, y: visTop + visHeight * 0.5 };
    return { startPt: pt, endPt: pt };
  }

  if (slot.visualKind === 'text') {
    const baseY = visTop + Math.min(visHeight * 0.45, 22);
    return {
      startPt: { x: visLeft + Math.min(28, visWidth * 0.12), y: baseY },
      endPt: { x: visLeft + Math.min(visWidth * 0.65, 280), y: baseY + 6 },
    };
  }

  // Long typing card vs standard row: follow reading/typing area naturally instead of freezing
  const basePt = {
    x: visLeft + Math.min(34, visWidth * 0.2),
    y: visTop + Math.min(20, visHeight * 0.25),
  };
  const hasLongTyping = slot.snapAtMs - slot.moveEndMs > 700;
  return {
    startPt: basePt,
    endPt: hasLongTyping
      ? {
          x: visLeft + Math.min(visWidth * 0.68, 320),
          y: visTop + Math.min(visHeight - 20, 88),
        }
      : {
          x: visLeft + Math.min(visWidth * 0.55, 210),
          y: basePt.y + 4,
        },
  };
}

function sampleBezierPoint(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  t: number,
  arcDir: number
): { x: number; y: number } {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) {
    return { x: p0.x + dx * t, y: p0.y + dy * t };
  }
  const arcMag = Math.min(32, dist * 0.18) * arcDir;
  const nx = -dy / dist;
  const ny = dx / dist;
  const cx = (p0.x + p1.x) * 0.5 + nx * arcMag;
  const cy = (p0.y + p1.y) * 0.5 + ny * arcMag;
  const inv = 1 - t;
  return {
    x: inv * inv * p0.x + 2 * inv * t * cx + t * t * p1.x,
    y: inv * inv * p0.y + 2 * inv * t * cy + t * t * p1.y,
  };
}

interface SegmentSpec {
  t0: number;
  t1: number;
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  curved: boolean;
  arcDir: number;
  easing: 'out' | 'inOut' | 'linear';
}

/**
 * Computes organic curved wrist-arc motion & pixel-locked component drag
 * for each of the 10 collaborator cursors within a portfolio section.
 */
export function computeCursorPose(
  agentId: string,
  rects: ReadonlyMap<string, ElementRect>,
  elapsedMs: number,
  viewport: { width: number; height: number },
  sectionId: BuildSectionId = 'hero'
): CursorPose {
  const durationMs = SECTION_DURATIONS_MS[sectionId] ?? TOTAL_BUILD_DURATION_MS;
  const tMs = Math.min(Math.max(0, elapsedMs), durationMs);
  const { width: vw, height: vh } = viewport;
  const agentNum = parseInt(agentId.replace('agent-', ''), 10) || 1;
  const baseArcDir = agentNum % 2 === 0 ? 1 : -1;

  const visibleSteps = ASSEMBLY_SLOTS.filter(
    (s) => s.sectionId === sectionId && s.agentId === agentId
  )
    .sort((a, b) => a.startAtMs - b.startAtMs)
    .map((slot) => {
      const rect = rects.get(slot.slotId);
      if (!isRectVisibleInViewport(rect, vw, vh, slot.slotId)) {
        return null;
      }
      const { startPt, endPt } = computeGripAnchor(slot, rect, vw, vh);
      const originPt =
        slot.visualKind === 'sweep'
          ? startPt
          : {
              x: startPt.x + slot.moveOffset.x,
              y: startPt.y + slot.moveOffset.y,
            };
      return { slot, originPt, startPt, endPt };
    })
    .filter(
      (
        item
      ): item is {
        slot: SlotTiming;
        originPt: { x: number; y: number };
        startPt: { x: number; y: number };
        endPt: { x: number; y: number };
      } => item !== null
    );

  if (visibleSteps.length === 0) {
    return { x: 0, y: 0, opacity: 0, isClicking: false };
  }

  const first = visibleSteps[0];
  const last = visibleSteps[visibleSteps.length - 1];
  const appearAt = Math.max(0, first.slot.startAtMs - 220);
  const fadeOutStart = Math.min(durationMs, last.slot.snapAtMs + 140);
  const disappearAt = Math.min(durationMs, last.slot.snapAtMs + 360);

  if (tMs < appearAt || tMs >= disappearAt) {
    return {
      x: Math.min(Math.max(4, first.originPt.x), Math.max(8, vw - 8)),
      y: Math.min(Math.max(4, first.originPt.y), Math.max(12, vh - 10)),
      opacity: 0,
      isClicking: false,
    };
  }

  let opacity = 1;
  if (tMs < first.slot.startAtMs) {
    const entrySpan = Math.max(1, first.slot.startAtMs - appearAt);
    opacity = Math.min(1, Math.max(0, (tMs - appearAt) / entrySpan));
  } else if (tMs > fadeOutStart) {
    const exitSpan = Math.max(1, disappearAt - fadeOutStart);
    opacity = Math.max(0, Math.min(1, 1 - (tMs - fadeOutStart) / exitSpan));
  }

  // Construct exact piecewise curved & locked carry segments
  const approachStart = {
    x: first.originPt.x + (first.slot.moveOffset.x >= 0 ? 44 : -44),
    y: Math.max(10, first.originPt.y - 36),
  };

  const segments: SegmentSpec[] = [
    {
      t0: appearAt,
      t1: first.slot.startAtMs,
      p0: approachStart,
      p1: first.originPt,
      curved: true,
      arcDir: baseArcDir,
      easing: 'out',
    },
  ];

  visibleSteps.forEach((step, idx) => {
    // 1. Drag / sweep element into place (locked tightly to element's easeOutCubic transform)
    segments.push({
      t0: step.slot.startAtMs,
      t1: step.slot.moveEndMs,
      p0: step.originPt,
      p1: step.slot.visualKind === 'sweep' ? step.endPt : step.startPt,
      curved: false,
      arcDir: baseArcDir,
      easing: step.slot.visualKind === 'sweep' ? 'inOut' : 'out',
    });

    // 2. Active post-placement focus / typing glide or tactile button hold
    const holdEnd = step.slot.snapAtMs;
    if (holdEnd > step.slot.moveEndMs) {
      segments.push({
        t0: step.slot.moveEndMs,
        t1: holdEnd,
        p0: step.slot.visualKind === 'sweep' ? step.endPt : step.startPt,
        p1: step.endPt,
        curved: false,
        arcDir: baseArcDir,
        easing: 'linear',
      });
    }

    // 3. Organic wrist arc transition to next item or gentle exit glide
    if (idx < visibleSteps.length - 1) {
      const nextStep = visibleSteps[idx + 1];
      if (nextStep.slot.startAtMs > holdEnd) {
        segments.push({
          t0: holdEnd,
          t1: nextStep.slot.startAtMs,
          p0: step.endPt,
          p1: nextStep.originPt,
          curved: true,
          arcDir: (idx + agentNum) % 2 === 0 ? 1 : -1,
          easing: 'inOut',
        });
      }
    } else if (disappearAt > holdEnd) {
      segments.push({
        t0: holdEnd,
        t1: disappearAt,
        p0: step.endPt,
        p1: {
          x: step.endPt.x + 18,
          y: step.endPt.y + 12,
        },
        curved: false,
        arcDir: baseArcDir,
        easing: 'out',
      });
    }
  });

  let activeSeg = segments[segments.length - 1];
  for (const seg of segments) {
    if (tMs >= seg.t0 && tMs <= seg.t1) {
      activeSeg = seg;
      break;
    }
  }

  const span = Math.max(1, activeSeg.t1 - activeSeg.t0);
  const rawT = Math.min(1, Math.max(0, (tMs - activeSeg.t0) / span));
  const easedT =
    activeSeg.easing === 'out'
      ? easeOutCubic(rawT)
      : activeSeg.easing === 'inOut'
      ? easeInOutCubic(rawT)
      : rawT;

  const pt = activeSeg.curved
    ? sampleBezierPoint(activeSeg.p0, activeSeg.p1, easedT, activeSeg.arcDir)
    : {
        x: activeSeg.p0.x + (activeSeg.p1.x - activeSeg.p0.x) * easedT,
        y: activeSeg.p0.y + (activeSeg.p1.y - activeSeg.p0.y) * easedT,
      };

  const isClicking = visibleSteps.some((s) => {
    const isInteractiveTarget =
      s.slot.visualKind === 'button' || s.slot.visualKind === 'pill';
    if (isInteractiveTarget) {
      return tMs >= s.slot.moveEndMs - 25 && tMs <= s.slot.snapAtMs + 60;
    }
    return tMs >= s.slot.snapAtMs - 30 && tMs <= s.slot.snapAtMs + 130;
  });

  return {
    x: Math.min(Math.max(4, pt.x), Math.max(10, vw - 10)),
    y: Math.min(Math.max(4, pt.y), Math.max(12, vh - 12)),
    opacity,
    isClicking,
  };
}

/** Returns active agent logs for the active section at elapsedMs. */
export function getActiveTickerLogs(
  elapsedMs: number,
  maxItems = 4,
  sectionId: BuildSectionId = 'hero'
): SlotTiming[] {
  return ASSEMBLY_SLOTS.filter(
    (slot) => slot.sectionId === sectionId && elapsedMs >= slot.startAtMs
  )
    .sort((a, b) => b.startAtMs - a.startAtMs)
    .slice(0, maxItems);
}

/** Determines the initial auto-start assembly state on page load or browser refresh. */
export function getInitialBuildState(prefersReducedMotion?: boolean): {
  phase: AgentBuildPhase;
  elapsedMs: number;
  reducedMotionApplied: boolean;
} {
  const reduced =
    prefersReducedMotion ??
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  if (reduced) {
    return {
      phase: 'completed',
      elapsedMs: TOTAL_BUILD_DURATION_MS,
      reducedMotionApplied: true,
    };
  }

  return {
    phase: 'assembling',
    elapsedMs: 0,
    reducedMotionApplied: false,
  };
}
