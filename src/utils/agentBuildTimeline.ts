export const TOTAL_BUILD_DURATION_MS = 10000;

export type AgentBuildPhase = 'pending' | 'idle' | 'assembling' | 'completed';

export type SlotStage = 'hidden' | 'placing' | 'snapped';

export type SlotVisualKind = 'card' | 'button' | 'pill' | 'text' | 'row' | 'frame';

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
  about: '01 // ABOUT & INTERESTS',
  education: '02 // EDUCATION',
  experience: '03 // INTERNSHIPS',
  projects: '04 // PROJECTS',
  skills: '05 // TECHNICAL SKILLS',
  achievements: '06 // ACHIEVEMENTS',
  languages: '07 // LANGUAGES',
  contact: '08 // CONTACT',
  footer: 'FOOTER & INDEX',
};

export const SECTION_DURATIONS_MS: Record<BuildSectionId, number> = {
  hero: TOTAL_BUILD_DURATION_MS,
  about: 2800,
  education: 2400,
  experience: 2400,
  projects: 3200,
  skills: 2600,
  achievements: 2800,
  languages: 2000,
  contact: 2800,
  footer: 2000,
};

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
  { id: 'agent-01', code: '01', label: 'NAV_CORE' },
  { id: 'agent-02', code: '02', label: 'HDR_CTRL' },
  { id: 'agent-03', code: '03', label: 'TYPOGRAPHY' },
  { id: 'agent-04', code: '04', label: 'CONTENT' },
  { id: 'agent-05', code: '05', label: 'ACTIONS' },
  { id: 'agent-06', code: '06', label: 'LINKS' },
  { id: 'agent-07', code: '07', label: 'HUD_CARD' },
  { id: 'agent-08', code: '08', label: 'RECORDS' },
  { id: 'agent-09', code: '09', label: 'METRICS' },
  { id: 'agent-10', code: '10', label: 'VERIFIER' },
] as const;

export const ASSEMBLY_SLOTS: readonly SlotTiming[] = [
  // ======================== HERO & NAVBAR (10,000ms) ========================
  {
    slotId: 'nav-brand',
    sectionId: 'hero',
    agentId: 'agent-01',
    visualKind: 'frame',
    startAtMs: 100,
    moveEndMs: 750,
    snapAtMs: 950,
    moveOffset: { x: -18, y: -8 },
    actionLog: 'AGENT-01 // Sliding VC monogram & engineer title into navbar',
  },
  {
    slotId: 'nav-links',
    sectionId: 'hero',
    agentId: 'agent-01',
    visualKind: 'row',
    startAtMs: 1050,
    moveEndMs: 1950,
    snapAtMs: 2400,
    moveOffset: { x: 0, y: -12 },
    actionLog: 'AGENT-01 // Placing 9-section navigation rail',
  },
  {
    slotId: 'nav-cta',
    sectionId: 'hero',
    agentId: 'agent-02',
    visualKind: 'button',
    startAtMs: 350,
    moveEndMs: 1150,
    snapAtMs: 1400,
    moveOffset: { x: 18, y: -8 },
    actionLog: 'AGENT-02 // Placing View Resume header button',
  },
  {
    slotId: 'hero-badge',
    sectionId: 'hero',
    agentId: 'agent-02',
    visualKind: 'pill',
    startAtMs: 1650,
    moveEndMs: 2150,
    snapAtMs: 3100,
    moveOffset: { x: -14, y: 10 },
    actionLog: 'AGENT-02 // Typing Internship Applicant status pill',
  },
  {
    slotId: 'hero-title',
    sectionId: 'hero',
    agentId: 'agent-03',
    visualKind: 'text',
    startAtMs: 550,
    moveEndMs: 1100,
    snapAtMs: 3250,
    moveOffset: { x: -16, y: 10 },
    actionLog: 'AGENT-03 // Typing VENKATESH C L & Robotics Engineer role',
  },
  {
    slotId: 'hero-meta',
    sectionId: 'hero',
    agentId: 'agent-03',
    visualKind: 'row',
    startAtMs: 3400,
    moveEndMs: 3900,
    snapAtMs: 5100,
    moveOffset: { x: -12, y: 10 },
    actionLog: 'AGENT-03 // Typing Bengaluru location, phone & email',
  },
  {
    slotId: 'hero-objective',
    sectionId: 'hero',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 1400,
    moveEndMs: 2250,
    snapAtMs: 6150,
    moveOffset: { x: -20, y: 14 },
    actionLog: 'AGENT-04 // Typing full Career Objective statement',
  },
  {
    slotId: 'hero-btn-projects',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    startAtMs: 4400,
    moveEndMs: 5300,
    snapAtMs: 5550,
    moveOffset: { x: -12, y: 16 },
    actionLog: 'AGENT-05 // Placing View Projects button',
  },
  {
    slotId: 'hero-btn-resume',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    startAtMs: 5750,
    moveEndMs: 6550,
    snapAtMs: 6800,
    moveOffset: { x: 0, y: 16 },
    actionLog: 'AGENT-05 // Placing View Resume button',
  },
  {
    slotId: 'hero-btn-contact',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    startAtMs: 7000,
    moveEndMs: 7800,
    snapAtMs: 8050,
    moveOffset: { x: 12, y: 16 },
    actionLog: 'AGENT-05 // Placing Contact Me button',
  },
  {
    slotId: 'hero-link-linkedin',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    startAtMs: 5200,
    moveEndMs: 6050,
    snapAtMs: 6300,
    moveOffset: { x: -12, y: 12 },
    actionLog: 'AGENT-06 // Connecting LinkedIn profile pill',
  },
  {
    slotId: 'hero-link-github',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    startAtMs: 6500,
    moveEndMs: 7300,
    snapAtMs: 7550,
    moveOffset: { x: 0, y: 12 },
    actionLog: 'AGENT-06 // Connecting GitHub repository pill',
  },
  {
    slotId: 'hero-link-demo',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    startAtMs: 7750,
    moveEndMs: 8650,
    snapAtMs: 8900,
    moveOffset: { x: 12, y: 12 },
    actionLog: 'AGENT-06 // Connecting Project Demo selector',
  },
  {
    slotId: 'hero-cred-shell',
    sectionId: 'hero',
    agentId: 'agent-07',
    visualKind: 'frame',
    startAtMs: 600,
    moveEndMs: 1650,
    snapAtMs: 1900,
    moveOffset: { x: 22, y: -10 },
    actionLog: 'AGENT-07 // Positioning Academic & Credential Profile card',
  },
  {
    slotId: 'hero-award',
    sectionId: 'hero',
    agentId: 'agent-07',
    visualKind: 'card',
    startAtMs: 2150,
    moveEndMs: 2950,
    snapAtMs: 4400,
    moveOffset: { x: 18, y: 10 },
    actionLog: 'AGENT-07 // Typing Innovex 2026 First Prize callout',
  },
  {
    slotId: 'hero-edu-be-robotics',
    sectionId: 'hero',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 2550,
    moveEndMs: 3350,
    snapAtMs: 4700,
    moveOffset: { x: 18, y: 12 },
    actionLog: 'AGENT-08 // Typing B.E. Robotics (CGPA 7.8) telemetry',
  },
  {
    slotId: 'hero-edu-diploma-eee',
    sectionId: 'hero',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 4950,
    moveEndMs: 5750,
    snapAtMs: 7250,
    moveOffset: { x: 18, y: 12 },
    actionLog: 'AGENT-08 // Typing Diploma EEE (75.40% | 8.29) record',
  },
  {
    slotId: 'hero-edu-sslc',
    sectionId: 'hero',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 3550,
    moveEndMs: 4350,
    snapAtMs: 5600,
    moveOffset: { x: 18, y: 12 },
    actionLog: 'AGENT-09 // Typing SSLC (70.8%) academic score',
  },
  {
    slotId: 'hero-cred-internships',
    sectionId: 'hero',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 5900,
    moveEndMs: 6750,
    snapAtMs: 8250,
    moveOffset: { x: 18, y: 12 },
    actionLog: 'AGENT-09 // Typing Arrow & XNG Automation internships',
  },
  {
    slotId: 'hero-hud-status',
    sectionId: 'hero',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1350,
    moveEndMs: 1850,
    snapAtMs: 2700,
    moveOffset: { x: 14, y: 0 },
    actionLog: 'AGENT-10 // Typing Credential HUD header label',
  },
  {
    slotId: 'hero-verified',
    sectionId: 'hero',
    agentId: 'agent-10',
    visualKind: 'pill',
    startAtMs: 7900,
    moveEndMs: 8550,
    snapAtMs: 9700,
    moveOffset: { x: 0, y: 12 },
    actionLog: 'AGENT-10 // Typing Verified Academic & Engineering seal',
  },

  // ======================== 01 // ABOUT (2,800ms) ========================
  {
    slotId: 'about-heading',
    sectionId: 'about',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 780,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 01 About heading',
  },
  {
    slotId: 'about-objective-card',
    sectionId: 'about',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 220,
    moveEndMs: 720,
    snapAtMs: 1850,
    moveOffset: { x: -18, y: 12 },
    actionLog: 'AGENT-04 // Typing Career Objective & engineering highlights',
  },
  {
    slotId: 'about-interests-shell',
    sectionId: 'about',
    agentId: 'agent-06',
    visualKind: 'frame',
    startAtMs: 500,
    moveEndMs: 1050,
    snapAtMs: 1250,
    moveOffset: { x: 0, y: 14 },
    actionLog: 'AGENT-06 // Placing 8 Areas of Interest panel',
  },
  {
    slotId: 'about-interest-0',
    sectionId: 'about',
    agentId: 'agent-07',
    visualKind: 'pill',
    startAtMs: 1100,
    moveEndMs: 1550,
    snapAtMs: 1750,
    moveOffset: { x: -10, y: 10 },
    actionLog: 'AGENT-07 // Moving & typing Robotics discipline',
  },
  {
    slotId: 'about-interest-1',
    sectionId: 'about',
    agentId: 'agent-08',
    visualKind: 'pill',
    startAtMs: 1160,
    moveEndMs: 1620,
    snapAtMs: 1820,
    moveOffset: { x: -10, y: 10 },
    actionLog: 'AGENT-08 // Moving & typing Embedded Systems',
  },
  {
    slotId: 'about-interest-2',
    sectionId: 'about',
    agentId: 'agent-09',
    visualKind: 'pill',
    startAtMs: 1220,
    moveEndMs: 1680,
    snapAtMs: 1880,
    moveOffset: { x: 10, y: 10 },
    actionLog: 'AGENT-09 // Moving & typing Industrial Automation',
  },
  {
    slotId: 'about-interest-3',
    sectionId: 'about',
    agentId: 'agent-10',
    visualKind: 'pill',
    startAtMs: 1280,
    moveEndMs: 1740,
    snapAtMs: 1940,
    moveOffset: { x: 10, y: 10 },
    actionLog: 'AGENT-10 // Moving & typing Electrical Automation',
  },
  {
    slotId: 'about-interest-4',
    sectionId: 'about',
    agentId: 'agent-07',
    visualKind: 'pill',
    startAtMs: 1840,
    moveEndMs: 2240,
    snapAtMs: 2440,
    moveOffset: { x: -10, y: 10 },
    actionLog: 'AGENT-07 // Placing Electronics Engineering',
  },
  {
    slotId: 'about-interest-5',
    sectionId: 'about',
    agentId: 'agent-08',
    visualKind: 'pill',
    startAtMs: 1900,
    moveEndMs: 2300,
    snapAtMs: 2500,
    moveOffset: { x: -10, y: 10 },
    actionLog: 'AGENT-08 // Placing Additive Manufacturing',
  },
  {
    slotId: 'about-interest-6',
    sectionId: 'about',
    agentId: 'agent-09',
    visualKind: 'pill',
    startAtMs: 1960,
    moveEndMs: 2360,
    snapAtMs: 2560,
    moveOffset: { x: 10, y: 10 },
    actionLog: 'AGENT-09 // Placing Aerospace Engineering',
  },
  {
    slotId: 'about-interest-7',
    sectionId: 'about',
    agentId: 'agent-10',
    visualKind: 'pill',
    startAtMs: 2020,
    moveEndMs: 2460,
    snapAtMs: 2680,
    moveOffset: { x: 10, y: 10 },
    actionLog: 'AGENT-10 // Placing Machine Vision discipline',
  },

  // ======================== 02 // EDUCATION (2,400ms) ========================
  {
    slotId: 'edu-heading',
    sectionId: 'education',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 740,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 02 Education heading',
  },
  {
    slotId: 'edu-be-robotics',
    sectionId: 'education',
    agentId: 'agent-07',
    visualKind: 'row',
    startAtMs: 340,
    moveEndMs: 820,
    snapAtMs: 1320,
    moveOffset: { x: -18, y: 10 },
    actionLog: 'AGENT-07 // Moving & typing B.E. Robotics record',
  },
  {
    slotId: 'edu-diploma-eee',
    sectionId: 'education',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 800,
    moveEndMs: 1280,
    snapAtMs: 1780,
    moveOffset: { x: -18, y: 10 },
    actionLog: 'AGENT-08 // Moving & typing Diploma EEE record',
  },
  {
    slotId: 'edu-sslc',
    sectionId: 'education',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 1280,
    moveEndMs: 1760,
    snapAtMs: 2260,
    moveOffset: { x: -18, y: 10 },
    actionLog: 'AGENT-09 // Moving & typing SSLC qualification row',
  },

  // ======================== 03 // EXPERIENCE (2,400ms) ========================
  {
    slotId: 'exp-heading',
    sectionId: 'experience',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 740,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 03 Internship Experience heading',
  },
  {
    slotId: 'exp-arrow-automation',
    sectionId: 'experience',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 360,
    moveEndMs: 920,
    snapAtMs: 1620,
    moveOffset: { x: -20, y: 14 },
    actionLog: 'AGENT-04 // Placing Arrow Automation card & typing points',
  },
  {
    slotId: 'exp-xng-automation',
    sectionId: 'experience',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 780,
    moveEndMs: 1360,
    snapAtMs: 2220,
    moveOffset: { x: 20, y: 14 },
    actionLog: 'AGENT-05 // Placing XNG Automation card & typing points',
  },

  // ======================== 04 // PROJECTS (3,200ms) ========================
  {
    slotId: 'proj-heading',
    sectionId: 'projects',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 740,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 04 Projects heading',
  },
  {
    slotId: 'proj-tabs',
    sectionId: 'projects',
    agentId: 'agent-02',
    visualKind: 'pill',
    startAtMs: 260,
    moveEndMs: 760,
    snapAtMs: 920,
    moveOffset: { x: 16, y: 8 },
    actionLog: 'AGENT-02 // Positioning track filter selector',
  },
  {
    slotId: 'proj-submersible-micro-robot',
    sectionId: 'projects',
    agentId: 'agent-03',
    visualKind: 'card',
    startAtMs: 480,
    moveEndMs: 1020,
    snapAtMs: 1580,
    moveOffset: { x: -18, y: 14 },
    actionLog: 'AGENT-03 // Moving & typing Submersible Micro Robot flagship',
  },
  {
    slotId: 'proj-automated-fish-boat',
    sectionId: 'projects',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 980,
    moveEndMs: 1520,
    snapAtMs: 2080,
    moveOffset: { x: -18, y: 14 },
    actionLog: 'AGENT-04 // Moving & typing Automated Fish-Catching Boat',
  },
  {
    slotId: 'proj-plc-object-segregation',
    sectionId: 'projects',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 1480,
    moveEndMs: 2020,
    snapAtMs: 2560,
    moveOffset: { x: -18, y: 14 },
    actionLog: 'AGENT-05 // Moving & typing PLC Object Segregation prototype',
  },
  {
    slotId: 'proj-ai-health-assistant',
    sectionId: 'projects',
    agentId: 'agent-06',
    visualKind: 'card',
    startAtMs: 1980,
    moveEndMs: 2520,
    snapAtMs: 3060,
    moveOffset: { x: -18, y: 14 },
    actionLog: 'AGENT-06 // Moving & typing AI Health Assistant project',
  },

  // ======================== 05 // SKILLS (2,600ms) ========================
  {
    slotId: 'skills-heading',
    sectionId: 'skills',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 740,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 05 Technical Skills heading',
  },
  {
    slotId: 'skills-cat-0',
    sectionId: 'skills',
    agentId: 'agent-03',
    visualKind: 'card',
    startAtMs: 340,
    moveEndMs: 820,
    snapAtMs: 1220,
    moveOffset: { x: -16, y: 12 },
    actionLog: 'AGENT-03 // Moving & typing Embedded & Electronics card',
  },
  {
    slotId: 'skills-cat-1',
    sectionId: 'skills',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 680,
    moveEndMs: 1180,
    snapAtMs: 1580,
    moveOffset: { x: 16, y: 12 },
    actionLog: 'AGENT-04 // Moving & typing Industrial Automation card',
  },
  {
    slotId: 'skills-cat-2',
    sectionId: 'skills',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 1120,
    moveEndMs: 1620,
    snapAtMs: 2020,
    moveOffset: { x: -16, y: 12 },
    actionLog: 'AGENT-05 // Moving & typing Design & Fabrication card',
  },
  {
    slotId: 'skills-cat-3',
    sectionId: 'skills',
    agentId: 'agent-06',
    visualKind: 'card',
    startAtMs: 1520,
    moveEndMs: 2040,
    snapAtMs: 2460,
    moveOffset: { x: 16, y: 12 },
    actionLog: 'AGENT-06 // Moving & typing Project Tools & Platforms card',
  },

  // ======================== 06 // ACHIEVEMENTS (2,800ms) ========================
  {
    slotId: 'ach-heading',
    sectionId: 'achievements',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 740,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 06 Achievements heading',
  },
  {
    slotId: 'ach-awards-shell',
    sectionId: 'achievements',
    agentId: 'agent-07',
    visualKind: 'frame',
    startAtMs: 260,
    moveEndMs: 760,
    snapAtMs: 920,
    moveOffset: { x: -18, y: 12 },
    actionLog: 'AGENT-07 // Placing Awards & Recognitions card',
  },
  {
    slotId: 'ach-workshops-shell',
    sectionId: 'achievements',
    agentId: 'agent-06',
    visualKind: 'frame',
    startAtMs: 380,
    moveEndMs: 880,
    snapAtMs: 1040,
    moveOffset: { x: 18, y: 12 },
    actionLog: 'AGENT-06 // Placing Workshops & Activities card',
  },
  {
    slotId: 'ach-award-innovesta',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 720,
    moveEndMs: 1120,
    snapAtMs: 1280,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-08 // Moving INNOVESTA 2K26 certificate record',
  },
  {
    slotId: 'ach-award-innovex',
    sectionId: 'achievements',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 920,
    moveEndMs: 1320,
    snapAtMs: 1480,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-09 // Moving Innovex 2026 First Prize record',
  },
  {
    slotId: 'ach-award-silent-stream',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 1320,
    moveEndMs: 1720,
    snapAtMs: 1880,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-08 // Moving Silent Stream SCR film award',
  },
  {
    slotId: 'ach-award-sports',
    sectionId: 'achievements',
    agentId: 'agent-09',
    visualKind: 'row',
    startAtMs: 1540,
    moveEndMs: 1940,
    snapAtMs: 2100,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-09 // Moving Tug of War & Chess trophies',
  },
  {
    slotId: 'ach-award-agentic-ai',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    startAtMs: 1920,
    moveEndMs: 2340,
    snapAtMs: 2520,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-08 // Moving Agentic AI Hackathon certificate',
  },
  {
    slotId: 'ach-workshop-pneumatics',
    sectionId: 'achievements',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1020,
    moveEndMs: 1440,
    snapAtMs: 1600,
    moveOffset: { x: 12, y: 8 },
    actionLog: 'AGENT-10 // Moving Pneumatics 5-day workshop',
  },
  {
    slotId: 'ach-workshop-smart-india-hackathon',
    sectionId: 'achievements',
    agentId: 'agent-05',
    visualKind: 'row',
    startAtMs: 1460,
    moveEndMs: 1900,
    snapAtMs: 2060,
    moveOffset: { x: 12, y: 8 },
    actionLog: 'AGENT-05 // Moving Smart India Hackathon activity',
  },
  {
    slotId: 'ach-workshop-msme',
    sectionId: 'achievements',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1820,
    moveEndMs: 2420,
    snapAtMs: 2660,
    moveOffset: { x: 12, y: 8 },
    actionLog: 'AGENT-10 // Moving MSME Hackathon activity',
  },

  // ======================== 07 // LANGUAGES (2,000ms) ========================
  {
    slotId: 'lang-heading',
    sectionId: 'languages',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 700,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 07 Languages heading',
  },
  {
    slotId: 'lang-shell',
    sectionId: 'languages',
    agentId: 'agent-02',
    visualKind: 'frame',
    startAtMs: 260,
    moveEndMs: 740,
    snapAtMs: 900,
    moveOffset: { x: 0, y: 12 },
    actionLog: 'AGENT-02 // Placing Language Proficiencies panel',
  },
  {
    slotId: 'lang-card-0',
    sectionId: 'languages',
    agentId: 'agent-03',
    visualKind: 'card',
    startAtMs: 720,
    moveEndMs: 1160,
    snapAtMs: 1420,
    moveOffset: { x: -14, y: 10 },
    actionLog: 'AGENT-03 // Moving & typing Kannada card',
  },
  {
    slotId: 'lang-card-1',
    sectionId: 'languages',
    agentId: 'agent-04',
    visualKind: 'card',
    startAtMs: 980,
    moveEndMs: 1420,
    snapAtMs: 1680,
    moveOffset: { x: 0, y: 10 },
    actionLog: 'AGENT-04 // Moving & typing Hindi card',
  },
  {
    slotId: 'lang-card-2',
    sectionId: 'languages',
    agentId: 'agent-05',
    visualKind: 'card',
    startAtMs: 1240,
    moveEndMs: 1680,
    snapAtMs: 1900,
    moveOffset: { x: 14, y: 10 },
    actionLog: 'AGENT-05 // Moving & typing English card',
  },

  // ======================== 08 // CONTACT (2,800ms) ========================
  {
    slotId: 'contact-heading',
    sectionId: 'contact',
    agentId: 'agent-01',
    visualKind: 'text',
    startAtMs: 40,
    moveEndMs: 320,
    snapAtMs: 740,
    moveOffset: { x: -16, y: 8 },
    actionLog: 'AGENT-01 // Typing Section 08 Contact heading',
  },
  {
    slotId: 'contact-channels-shell',
    sectionId: 'contact',
    agentId: 'agent-02',
    visualKind: 'frame',
    startAtMs: 260,
    moveEndMs: 780,
    snapAtMs: 940,
    moveOffset: { x: -18, y: 12 },
    actionLog: 'AGENT-02 // Placing Direct Contact Channels panel',
  },
  {
    slotId: 'contact-email',
    sectionId: 'contact',
    agentId: 'agent-03',
    visualKind: 'row',
    startAtMs: 640,
    moveEndMs: 1060,
    snapAtMs: 1260,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-03 // Moving & typing Email channel',
  },
  {
    slotId: 'contact-whatsapp',
    sectionId: 'contact',
    agentId: 'agent-04',
    visualKind: 'row',
    startAtMs: 900,
    moveEndMs: 1320,
    snapAtMs: 1520,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-04 // Moving & typing WhatsApp channel',
  },
  {
    slotId: 'contact-phone',
    sectionId: 'contact',
    agentId: 'agent-05',
    visualKind: 'row',
    startAtMs: 1180,
    moveEndMs: 1600,
    snapAtMs: 1800,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-05 // Moving & typing Phone channel',
  },
  {
    slotId: 'contact-location',
    sectionId: 'contact',
    agentId: 'agent-06',
    visualKind: 'row',
    startAtMs: 1460,
    moveEndMs: 1860,
    snapAtMs: 2060,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-06 // Moving & typing Location row',
  },
  {
    slotId: 'contact-links',
    sectionId: 'contact',
    agentId: 'agent-07',
    visualKind: 'row',
    startAtMs: 1720,
    moveEndMs: 2140,
    snapAtMs: 2320,
    moveOffset: { x: -12, y: 8 },
    actionLog: 'AGENT-07 // Placing LinkedIn, GitHub & Demo pills',
  },
  {
    slotId: 'contact-form-card',
    sectionId: 'contact',
    agentId: 'agent-08',
    visualKind: 'card',
    startAtMs: 1060,
    moveEndMs: 1640,
    snapAtMs: 2620,
    moveOffset: { x: 20, y: 14 },
    actionLog: 'AGENT-08 // Moving & typing interactive Message composer',
  },

  // ======================== FOOTER (2,000ms) ========================
  {
    slotId: 'footer-identity',
    sectionId: 'footer',
    agentId: 'agent-01',
    visualKind: 'card',
    startAtMs: 60,
    moveEndMs: 560,
    snapAtMs: 1180,
    moveOffset: { x: -16, y: 10 },
    actionLog: 'AGENT-01 // Typing Footer bio & Verified seal',
  },
  {
    slotId: 'footer-index',
    sectionId: 'footer',
    agentId: 'agent-02',
    visualKind: 'row',
    startAtMs: 380,
    moveEndMs: 920,
    snapAtMs: 1220,
    moveOffset: { x: 0, y: 12 },
    actionLog: 'AGENT-02 // Placing Portfolio Index links',
  },
  {
    slotId: 'footer-uplink',
    sectionId: 'footer',
    agentId: 'agent-03',
    visualKind: 'row',
    startAtMs: 720,
    moveEndMs: 1280,
    snapAtMs: 1580,
    moveOffset: { x: 16, y: 12 },
    actionLog: 'AGENT-03 // Moving Direct Uplink channels & social links',
  },
  {
    slotId: 'footer-bottom',
    sectionId: 'footer',
    agentId: 'agent-10',
    visualKind: 'row',
    startAtMs: 1220,
    moveEndMs: 1660,
    snapAtMs: 1880,
    moveOffset: { x: 0, y: 10 },
    actionLog: 'AGENT-10 // Typing Footer attribution & Back-to-top bar',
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

/** Returns eased [0, 1] physical placement movement progress for a slot. */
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
  return easeInOutCubic((elapsedMs - slot.startAtMs) / span);
}

export function getSlotTiming(slotId: string): SlotTiming | undefined {
  return SLOT_BY_ID.get(slotId);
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

function computeGripAnchor(
  slot: SlotTiming,
  rect: ElementRect,
  vw: number,
  vh: number
): { x: number; y: number } {
  const minTop = slot.slotId.startsWith('nav-') ? 4 : 68;
  const visLeft = Math.max(6, Math.min(rect.left, vw - 20));
  const visRight = Math.max(visLeft + 16, Math.min(rect.left + rect.width, vw - 10));
  const visTop = Math.max(minTop, Math.min(rect.top, vh - 20));
  const visBot = Math.max(visTop + 14, Math.min(rect.top + rect.height, vh - 12));
  const visWidth = visRight - visLeft;
  const visHeight = visBot - visTop;

  if (slot.visualKind === 'button' || slot.visualKind === 'pill') {
    return {
      x: visLeft + visWidth * 0.5,
      y: visTop + visHeight * 0.5,
    };
  }

  if (slot.visualKind === 'text') {
    return {
      x: visLeft + Math.min(visWidth * 0.62, 240),
      y: visTop + Math.min(visHeight * 0.45, 22),
    };
  }

  // 'row' | 'card' | 'frame': top header grip corner of the actual component being placed
  return {
    x: visLeft + Math.min(28, visWidth * 0.25),
    y: visTop + Math.min(18, visHeight * 0.28),
  };
}

/**
 * Computes realistic drag-to-place & typing focus coordinates for an active agent cursor.
 * While an element slides into position [startAtMs .. moveEndMs], the pointer needle stays
 * pixel-locked on the element's exact grip point, then rests while typing completes.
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

  const visibleSteps = ASSEMBLY_SLOTS.filter(
    (s) => s.sectionId === sectionId && s.agentId === agentId
  )
    .sort((a, b) => a.startAtMs - b.startAtMs)
    .map((slot) => {
      const rect = rects.get(slot.slotId);
      if (!isRectVisibleInViewport(rect, vw, vh, slot.slotId)) {
        return null;
      }
      const gripPt = computeGripAnchor(slot, rect, vw, vh);
      const originPt = {
        x: gripPt.x + slot.moveOffset.x,
        y: gripPt.y + slot.moveOffset.y,
      };
      return { slot, originPt, gripPt };
    })
    .filter(
      (
        item
      ): item is {
        slot: SlotTiming;
        originPt: { x: number; y: number };
        gripPt: { x: number; y: number };
      } => item !== null
    );

  if (visibleSteps.length === 0) {
    return { x: 0, y: 0, opacity: 0, isClicking: false };
  }

  const first = visibleSteps[0];
  const last = visibleSteps[visibleSteps.length - 1];
  const appearAt = Math.max(0, first.slot.startAtMs - 120);
  const fadeOutStart = Math.min(durationMs, last.slot.snapAtMs + 180);
  const disappearAt = Math.min(durationMs, last.slot.snapAtMs + 380);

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

  // Piece-wise timeline keeping cursor glued to component's offset during physical drag [startAtMs -> moveEndMs]
  const waypoints: Array<{ t: number; x: number; y: number }> = [
    { t: appearAt, x: first.originPt.x, y: first.originPt.y },
  ];

  visibleSteps.forEach((step, idx) => {
    waypoints.push({ t: step.slot.startAtMs, x: step.originPt.x, y: step.originPt.y });
    waypoints.push({ t: step.slot.moveEndMs, x: step.gripPt.x, y: step.gripPt.y });

    // Subtle right-hand reading/typing glide while TypedText finishes streaming
    const endTypePt =
      step.slot.visualKind === 'text' && step.slot.snapAtMs > step.slot.moveEndMs + 250
        ? {
            x: Math.min(vw - 24, step.gripPt.x + 64),
            y: step.gripPt.y + 4,
          }
        : step.gripPt;

    waypoints.push({ t: step.slot.snapAtMs, x: endTypePt.x, y: endTypePt.y });

    if (idx === visibleSteps.length - 1) {
      waypoints.push({ t: disappearAt, x: endTypePt.x, y: endTypePt.y });
    }
  });

  let segStart = waypoints[0];
  let segEnd = waypoints[waypoints.length - 1];
  for (let i = 0; i < waypoints.length - 1; i++) {
    if (tMs >= waypoints[i].t && tMs <= waypoints[i + 1].t) {
      segStart = waypoints[i];
      segEnd = waypoints[i + 1];
      break;
    }
  }
  if (tMs >= segEnd.t) {
    segStart = segEnd;
  }

  const span = Math.max(1, segEnd.t - segStart.t);
  const progress = easeInOutCubic((tMs - segStart.t) / span);

  // Subtle click beat when placing or locking an element
  const isClicking = visibleSteps.some(
    (s) =>
      (tMs >= s.slot.moveEndMs - 40 && tMs <= s.slot.moveEndMs + 160) ||
      (tMs >= s.slot.snapAtMs - 40 && tMs <= s.slot.snapAtMs + 160)
  );

  const rawX = segStart.x + (segEnd.x - segStart.x) * progress;
  const rawY = segStart.y + (segEnd.y - segStart.y) * progress;

  return {
    x: Math.min(Math.max(4, rawX), Math.max(10, vw - 10)),
    y: Math.min(Math.max(4, rawY), Math.max(12, vh - 12)),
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
