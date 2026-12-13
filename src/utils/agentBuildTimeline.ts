export const TOTAL_BUILD_DURATION_MS = 10000;

export type AgentBuildPhase = 'pending' | 'idle' | 'assembling' | 'completed';

export type SlotStage = 'hidden' | 'wireframe' | 'snapped';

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
  about: 2400,
  education: 2100,
  experience: 2000,
  projects: 2800,
  skills: 2300,
  achievements: 2600,
  languages: 1900,
  contact: 2600,
  footer: 1800,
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
  wireframeAtMs: number;
  snapAtMs: number;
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
  { id: 'agent-03', code: '03', label: 'IDENTITY' },
  { id: 'agent-04', code: '04', label: 'SPEC_UI' },
  { id: 'agent-05', code: '05', label: 'ACTIONS' },
  { id: 'agent-06', code: '06', label: 'LINKS' },
  { id: 'agent-07', code: '07', label: 'HUD_SYS' },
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
    wireframeAtMs: 120,
    snapAtMs: 950,
    actionLog: 'AGENT-01 // Mounting VC monogram & Robotics header mark',
  },
  {
    slotId: 'nav-links',
    sectionId: 'hero',
    agentId: 'agent-01',
    visualKind: 'row',
    wireframeAtMs: 1200,
    snapAtMs: 2650,
    actionLog: 'AGENT-01 // Aligning 9-section top navigation rail',
  },
  {
    slotId: 'nav-cta',
    sectionId: 'hero',
    agentId: 'agent-02',
    visualKind: 'button',
    wireframeAtMs: 420,
    snapAtMs: 1550,
    actionLog: 'AGENT-02 // Locking View Resume header CTA',
  },
  {
    slotId: 'hero-badge',
    sectionId: 'hero',
    agentId: 'agent-02',
    visualKind: 'pill',
    wireframeAtMs: 1850,
    snapAtMs: 3000,
    actionLog: 'AGENT-02 // Calibrating Internship Applicant status pill',
  },
  {
    slotId: 'hero-title',
    sectionId: 'hero',
    agentId: 'agent-03',
    visualKind: 'text',
    wireframeAtMs: 700,
    snapAtMs: 2100,
    actionLog: 'AGENT-03 // Streaming VENKATESH C L hero typography',
  },
  {
    slotId: 'hero-meta',
    sectionId: 'hero',
    agentId: 'agent-03',
    visualKind: 'row',
    wireframeAtMs: 2400,
    snapAtMs: 4050,
    actionLog: 'AGENT-03 // Binding phone, email & copy controls',
  },
  {
    slotId: 'hero-objective',
    sectionId: 'hero',
    agentId: 'agent-04',
    visualKind: 'card',
    wireframeAtMs: 1350,
    snapAtMs: 3800,
    actionLog: 'AGENT-04 // Drawing Career Objective specification box',
  },
  {
    slotId: 'hero-btn-projects',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    wireframeAtMs: 3900,
    snapAtMs: 5150,
    actionLog: 'AGENT-05 // Positioning View Projects CTA button',
  },
  {
    slotId: 'hero-btn-resume',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    wireframeAtMs: 5350,
    snapAtMs: 6550,
    actionLog: 'AGENT-05 // Positioning View Resume CTA button',
  },
  {
    slotId: 'hero-btn-contact',
    sectionId: 'hero',
    agentId: 'agent-05',
    visualKind: 'button',
    wireframeAtMs: 6750,
    snapAtMs: 7900,
    actionLog: 'AGENT-05 // Positioning Contact Me CTA button',
  },
  {
    slotId: 'hero-link-linkedin',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    wireframeAtMs: 4500,
    snapAtMs: 5850,
    actionLog: 'AGENT-06 // Binding LinkedIn profile link',
  },
  {
    slotId: 'hero-link-github',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    wireframeAtMs: 6050,
    snapAtMs: 7350,
    actionLog: 'AGENT-06 // Binding GitHub repository link',
  },
  {
    slotId: 'hero-link-demo',
    sectionId: 'hero',
    agentId: 'agent-06',
    visualKind: 'pill',
    wireframeAtMs: 7550,
    snapAtMs: 8850,
    actionLog: 'AGENT-06 // Calibrating Flagship Live Demo menu',
  },
  {
    slotId: 'hero-cred-shell',
    sectionId: 'hero',
    agentId: 'agent-07',
    visualKind: 'frame',
    wireframeAtMs: 600,
    snapAtMs: 2250,
    actionLog: 'AGENT-07 // Framing Academic & Credential HUD container',
  },
  {
    slotId: 'hero-award',
    sectionId: 'hero',
    agentId: 'agent-07',
    visualKind: 'card',
    wireframeAtMs: 2550,
    snapAtMs: 4650,
    actionLog: 'AGENT-07 // Pinning Innovex 2026 First Prize callout',
  },
  {
    slotId: 'hero-edu-be-robotics',
    sectionId: 'hero',
    agentId: 'agent-08',
    visualKind: 'row',
    wireframeAtMs: 2350,
    snapAtMs: 4900,
    actionLog: 'AGENT-08 // Placing B.E. Robotics (CGPA 7.8) telemetry row',
  },
  {
    slotId: 'hero-edu-diploma-eee',
    sectionId: 'hero',
    agentId: 'agent-08',
    visualKind: 'row',
    wireframeAtMs: 5150,
    snapAtMs: 7550,
    actionLog: 'AGENT-08 // Placing Diploma EEE (75.40% | 8.29) row',
  },
  {
    slotId: 'hero-edu-sslc',
    sectionId: 'hero',
    agentId: 'agent-09',
    visualKind: 'row',
    wireframeAtMs: 3100,
    snapAtMs: 5750,
    actionLog: 'AGENT-09 // Placing SSLC (70.8%) academic row',
  },
  {
    slotId: 'hero-cred-internships',
    sectionId: 'hero',
    agentId: 'agent-09',
    visualKind: 'row',
    wireframeAtMs: 6000,
    snapAtMs: 8350,
    actionLog: 'AGENT-09 // Linking Arrow & XNG Automation internships',
  },
  {
    slotId: 'hero-hud-status',
    sectionId: 'hero',
    agentId: 'agent-10',
    visualKind: 'row',
    wireframeAtMs: 900,
    snapAtMs: 2600,
    actionLog: 'AGENT-10 // Verifying HUD live status header',
  },
  {
    slotId: 'hero-verified',
    sectionId: 'hero',
    agentId: 'agent-10',
    visualKind: 'pill',
    wireframeAtMs: 7700,
    snapAtMs: 9650,
    actionLog: 'AGENT-10 // Sealing Verified Academic & Engineering Profile',
  },

  // ======================== 01 // ABOUT (2,400ms) ========================
  {
    slotId: 'about-heading',
    sectionId: 'about',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 480,
    actionLog: 'AGENT-01 // Mounting Section 01 About header',
  },
  {
    slotId: 'about-objective-card',
    sectionId: 'about',
    agentId: 'agent-04',
    visualKind: 'card',
    wireframeAtMs: 220,
    snapAtMs: 980,
    actionLog: 'AGENT-04 // Locking Career Objective & highlights panel',
  },
  {
    slotId: 'about-interests-shell',
    sectionId: 'about',
    agentId: 'agent-06',
    visualKind: 'frame',
    wireframeAtMs: 480,
    snapAtMs: 1120,
    actionLog: 'AGENT-06 // Framing 8 Areas of Interest grid',
  },
  {
    slotId: 'about-interest-0',
    sectionId: 'about',
    agentId: 'agent-07',
    visualKind: 'pill',
    wireframeAtMs: 1020,
    snapAtMs: 1520,
    actionLog: 'AGENT-07 // Placing discipline chip 01',
  },
  {
    slotId: 'about-interest-1',
    sectionId: 'about',
    agentId: 'agent-08',
    visualKind: 'pill',
    wireframeAtMs: 1080,
    snapAtMs: 1580,
    actionLog: 'AGENT-08 // Placing discipline chip 02',
  },
  {
    slotId: 'about-interest-2',
    sectionId: 'about',
    agentId: 'agent-09',
    visualKind: 'pill',
    wireframeAtMs: 1140,
    snapAtMs: 1640,
    actionLog: 'AGENT-09 // Placing discipline chip 03',
  },
  {
    slotId: 'about-interest-3',
    sectionId: 'about',
    agentId: 'agent-10',
    visualKind: 'pill',
    wireframeAtMs: 1200,
    snapAtMs: 1700,
    actionLog: 'AGENT-10 // Placing discipline chip 04',
  },
  {
    slotId: 'about-interest-4',
    sectionId: 'about',
    agentId: 'agent-07',
    visualKind: 'pill',
    wireframeAtMs: 1640,
    snapAtMs: 2080,
    actionLog: 'AGENT-07 // Placing discipline chip 05',
  },
  {
    slotId: 'about-interest-5',
    sectionId: 'about',
    agentId: 'agent-08',
    visualKind: 'pill',
    wireframeAtMs: 1700,
    snapAtMs: 2140,
    actionLog: 'AGENT-08 // Placing discipline chip 06',
  },
  {
    slotId: 'about-interest-6',
    sectionId: 'about',
    agentId: 'agent-09',
    visualKind: 'pill',
    wireframeAtMs: 1760,
    snapAtMs: 2200,
    actionLog: 'AGENT-09 // Placing discipline chip 07',
  },
  {
    slotId: 'about-interest-7',
    sectionId: 'about',
    agentId: 'agent-10',
    visualKind: 'pill',
    wireframeAtMs: 1820,
    snapAtMs: 2280,
    actionLog: 'AGENT-10 // Sealing discipline chip 08',
  },

  // ======================== 02 // EDUCATION (2,100ms) ========================
  {
    slotId: 'edu-heading',
    sectionId: 'education',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 480,
    actionLog: 'AGENT-01 // Mounting Section 02 Education header',
  },
  {
    slotId: 'edu-be-robotics',
    sectionId: 'education',
    agentId: 'agent-07',
    visualKind: 'row',
    wireframeAtMs: 320,
    snapAtMs: 980,
    actionLog: 'AGENT-07 // Locking B.E. Robotics & Automation row',
  },
  {
    slotId: 'edu-diploma-eee',
    sectionId: 'education',
    agentId: 'agent-08',
    visualKind: 'row',
    wireframeAtMs: 760,
    snapAtMs: 1460,
    actionLog: 'AGENT-08 // Locking Diploma EEE academic row',
  },
  {
    slotId: 'edu-sslc',
    sectionId: 'education',
    agentId: 'agent-09',
    visualKind: 'row',
    wireframeAtMs: 1220,
    snapAtMs: 1960,
    actionLog: 'AGENT-09 // Locking SSLC qualification row',
  },

  // ======================== 03 // EXPERIENCE (2,000ms) ========================
  {
    slotId: 'exp-heading',
    sectionId: 'experience',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 460,
    actionLog: 'AGENT-01 // Mounting Section 03 Internship Experience header',
  },
  {
    slotId: 'exp-arrow-automation',
    sectionId: 'experience',
    agentId: 'agent-04',
    visualKind: 'card',
    wireframeAtMs: 360,
    snapAtMs: 1220,
    actionLog: 'AGENT-04 // Assembling Arrow Automation internship card',
  },
  {
    slotId: 'exp-xng-automation',
    sectionId: 'experience',
    agentId: 'agent-05',
    visualKind: 'card',
    wireframeAtMs: 780,
    snapAtMs: 1840,
    actionLog: 'AGENT-05 // Assembling XNG Automation internship card',
  },

  // ======================== 04 // PROJECTS (2,800ms) ========================
  {
    slotId: 'proj-heading',
    sectionId: 'projects',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 480,
    actionLog: 'AGENT-01 // Mounting Section 04 Projects header',
  },
  {
    slotId: 'proj-tabs',
    sectionId: 'projects',
    agentId: 'agent-02',
    visualKind: 'pill',
    wireframeAtMs: 240,
    snapAtMs: 760,
    actionLog: 'AGENT-02 // Calibrating discipline track filter bar',
  },
  {
    slotId: 'proj-submersible-micro-robot',
    sectionId: 'projects',
    agentId: 'agent-03',
    visualKind: 'card',
    wireframeAtMs: 480,
    snapAtMs: 1280,
    actionLog: 'AGENT-03 // Building Submersible Micro Robot flagship card',
  },
  {
    slotId: 'proj-automated-fish-boat',
    sectionId: 'projects',
    agentId: 'agent-04',
    visualKind: 'card',
    wireframeAtMs: 920,
    snapAtMs: 1740,
    actionLog: 'AGENT-04 // Building Automated Fish-Catching Boat card',
  },
  {
    slotId: 'proj-plc-object-segregation',
    sectionId: 'projects',
    agentId: 'agent-05',
    visualKind: 'card',
    wireframeAtMs: 1380,
    snapAtMs: 2200,
    actionLog: 'AGENT-05 // Building PLC Object Segregation prototype card',
  },
  {
    slotId: 'proj-ai-health-assistant',
    sectionId: 'projects',
    agentId: 'agent-06',
    visualKind: 'card',
    wireframeAtMs: 1840,
    snapAtMs: 2660,
    actionLog: 'AGENT-06 // Binding AI Health Assistant deployments',
  },

  // ======================== 05 // SKILLS (2,300ms) ========================
  {
    slotId: 'skills-heading',
    sectionId: 'skills',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 460,
    actionLog: 'AGENT-01 // Mounting Section 05 Technical Skills header',
  },
  {
    slotId: 'skills-cat-0',
    sectionId: 'skills',
    agentId: 'agent-03',
    visualKind: 'card',
    wireframeAtMs: 320,
    snapAtMs: 1020,
    actionLog: 'AGENT-03 // Locking Embedded & Electronics matrix',
  },
  {
    slotId: 'skills-cat-1',
    sectionId: 'skills',
    agentId: 'agent-04',
    visualKind: 'card',
    wireframeAtMs: 620,
    snapAtMs: 1380,
    actionLog: 'AGENT-04 // Locking Industrial Automation matrix',
  },
  {
    slotId: 'skills-cat-2',
    sectionId: 'skills',
    agentId: 'agent-05',
    visualKind: 'card',
    wireframeAtMs: 980,
    snapAtMs: 1780,
    actionLog: 'AGENT-05 // Locking Design & Fabrication matrix',
  },
  {
    slotId: 'skills-cat-3',
    sectionId: 'skills',
    agentId: 'agent-06',
    visualKind: 'card',
    wireframeAtMs: 1340,
    snapAtMs: 2160,
    actionLog: 'AGENT-06 // Locking Project Tools & Platforms matrix',
  },

  // ======================== 06 // ACHIEVEMENTS (2,600ms) ========================
  {
    slotId: 'ach-heading',
    sectionId: 'achievements',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 460,
    actionLog: 'AGENT-01 // Mounting Section 06 Achievements header',
  },
  {
    slotId: 'ach-awards-shell',
    sectionId: 'achievements',
    agentId: 'agent-07',
    visualKind: 'frame',
    wireframeAtMs: 260,
    snapAtMs: 820,
    actionLog: 'AGENT-07 // Framing Awards & Recognitions column',
  },
  {
    slotId: 'ach-workshops-shell',
    sectionId: 'achievements',
    agentId: 'agent-06',
    visualKind: 'frame',
    wireframeAtMs: 380,
    snapAtMs: 940,
    actionLog: 'AGENT-06 // Framing Workshops & Activities column',
  },
  {
    slotId: 'ach-award-innovesta',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    wireframeAtMs: 680,
    snapAtMs: 1120,
    actionLog: 'AGENT-08 // Linking INNOVESTA 2K26 certificate',
  },
  {
    slotId: 'ach-award-innovex',
    sectionId: 'achievements',
    agentId: 'agent-09',
    visualKind: 'row',
    wireframeAtMs: 880,
    snapAtMs: 1340,
    actionLog: 'AGENT-09 // Linking Innovex 2026 First Prize record',
  },
  {
    slotId: 'ach-award-silent-stream',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    wireframeAtMs: 1220,
    snapAtMs: 1680,
    actionLog: 'AGENT-08 // Linking Silent Stream SCR certificate',
  },
  {
    slotId: 'ach-award-sports',
    sectionId: 'achievements',
    agentId: 'agent-09',
    visualKind: 'row',
    wireframeAtMs: 1460,
    snapAtMs: 1940,
    actionLog: 'AGENT-09 // Linking Tug of War & Chess trophies',
  },
  {
    slotId: 'ach-award-agentic-ai',
    sectionId: 'achievements',
    agentId: 'agent-08',
    visualKind: 'row',
    wireframeAtMs: 1800,
    snapAtMs: 2260,
    actionLog: 'AGENT-08 // Linking Agentic AI Hackathon certificate',
  },
  {
    slotId: 'ach-workshop-pneumatics',
    sectionId: 'achievements',
    agentId: 'agent-10',
    visualKind: 'row',
    wireframeAtMs: 960,
    snapAtMs: 1460,
    actionLog: 'AGENT-10 // Verifying Pneumatics 5-day workshop',
  },
  {
    slotId: 'ach-workshop-smart-india-hackathon',
    sectionId: 'achievements',
    agentId: 'agent-05',
    visualKind: 'row',
    wireframeAtMs: 1360,
    snapAtMs: 1920,
    actionLog: 'AGENT-05 // Adding Smart India Hackathon activity',
  },
  {
    slotId: 'ach-workshop-msme',
    sectionId: 'achievements',
    agentId: 'agent-10',
    visualKind: 'row',
    wireframeAtMs: 1680,
    snapAtMs: 2380,
    actionLog: 'AGENT-10 // Verifying MSME Hackathon record',
  },

  // ======================== 07 // LANGUAGES (1,900ms) ========================
  {
    slotId: 'lang-heading',
    sectionId: 'languages',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 440,
    actionLog: 'AGENT-01 // Mounting Section 07 Languages header',
  },
  {
    slotId: 'lang-shell',
    sectionId: 'languages',
    agentId: 'agent-02',
    visualKind: 'frame',
    wireframeAtMs: 260,
    snapAtMs: 760,
    actionLog: 'AGENT-02 // Framing Language Proficiencies HUD',
  },
  {
    slotId: 'lang-card-0',
    sectionId: 'languages',
    agentId: 'agent-03',
    visualKind: 'card',
    wireframeAtMs: 680,
    snapAtMs: 1220,
    actionLog: 'AGENT-03 // Locking Kannada proficiency module',
  },
  {
    slotId: 'lang-card-1',
    sectionId: 'languages',
    agentId: 'agent-04',
    visualKind: 'card',
    wireframeAtMs: 920,
    snapAtMs: 1480,
    actionLog: 'AGENT-04 // Locking Hindi proficiency module',
  },
  {
    slotId: 'lang-card-2',
    sectionId: 'languages',
    agentId: 'agent-05',
    visualKind: 'card',
    wireframeAtMs: 1180,
    snapAtMs: 1760,
    actionLog: 'AGENT-05 // Locking English proficiency module',
  },

  // ======================== 08 // CONTACT (2,600ms) ========================
  {
    slotId: 'contact-heading',
    sectionId: 'contact',
    agentId: 'agent-01',
    visualKind: 'text',
    wireframeAtMs: 40,
    snapAtMs: 460,
    actionLog: 'AGENT-01 // Mounting Section 08 Contact header',
  },
  {
    slotId: 'contact-channels-shell',
    sectionId: 'contact',
    agentId: 'agent-02',
    visualKind: 'frame',
    wireframeAtMs: 260,
    snapAtMs: 800,
    actionLog: 'AGENT-02 // Framing Direct Contact Channels shell',
  },
  {
    slotId: 'contact-email',
    sectionId: 'contact',
    agentId: 'agent-03',
    visualKind: 'row',
    wireframeAtMs: 620,
    snapAtMs: 1120,
    actionLog: 'AGENT-03 // Binding direct email channel',
  },
  {
    slotId: 'contact-whatsapp',
    sectionId: 'contact',
    agentId: 'agent-04',
    visualKind: 'row',
    wireframeAtMs: 860,
    snapAtMs: 1380,
    actionLog: 'AGENT-04 // Binding WhatsApp live chat channel',
  },
  {
    slotId: 'contact-phone',
    sectionId: 'contact',
    agentId: 'agent-05',
    visualKind: 'row',
    wireframeAtMs: 1120,
    snapAtMs: 1640,
    actionLog: 'AGENT-05 // Binding phone uplink & copy action',
  },
  {
    slotId: 'contact-location',
    sectionId: 'contact',
    agentId: 'agent-06',
    visualKind: 'row',
    wireframeAtMs: 1380,
    snapAtMs: 1880,
    actionLog: 'AGENT-06 // Locking Bengaluru location badge',
  },
  {
    slotId: 'contact-links',
    sectionId: 'contact',
    agentId: 'agent-07',
    visualKind: 'row',
    wireframeAtMs: 1620,
    snapAtMs: 2160,
    actionLog: 'AGENT-07 // Binding LinkedIn, GitHub & Demo menu',
  },
  {
    slotId: 'contact-form-card',
    sectionId: 'contact',
    agentId: 'agent-08',
    visualKind: 'card',
    wireframeAtMs: 1020,
    snapAtMs: 2440,
    actionLog: 'AGENT-08 // Mounting interactive Email & WhatsApp composer',
  },

  // ======================== FOOTER (1,800ms) ========================
  {
    slotId: 'footer-identity',
    sectionId: 'footer',
    agentId: 'agent-01',
    visualKind: 'card',
    wireframeAtMs: 60,
    snapAtMs: 740,
    actionLog: 'AGENT-01 // Mounting Footer bio & Verified badge',
  },
  {
    slotId: 'footer-index',
    sectionId: 'footer',
    agentId: 'agent-02',
    visualKind: 'row',
    wireframeAtMs: 360,
    snapAtMs: 1080,
    actionLog: 'AGENT-02 // Binding Portfolio Index navigation links',
  },
  {
    slotId: 'footer-uplink',
    sectionId: 'footer',
    agentId: 'agent-03',
    visualKind: 'row',
    wireframeAtMs: 680,
    snapAtMs: 1420,
    actionLog: 'AGENT-03 // Locking Direct Uplink & social buttons',
  },
  {
    slotId: 'footer-bottom',
    sectionId: 'footer',
    agentId: 'agent-10',
    visualKind: 'row',
    wireframeAtMs: 1120,
    snapAtMs: 1680,
    actionLog: 'AGENT-10 // Sealing footer copyright & Back-to-top bar',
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
    return elapsedMs >= TOTAL_BUILD_DURATION_MS * 0.7 ? 'snapped' : 'wireframe';
  }
  if (elapsedMs >= slot.snapAtMs) return 'snapped';
  if (elapsedMs >= slot.wireframeAtMs) return 'wireframe';
  return 'hidden';
}

/** Returns normalized [0, 1] wireframe trace progress for active slots. */
export function getSlotDrawProgress(
  slotId: string,
  elapsedMs: number,
  phase: AgentBuildPhase
): number {
  if (phase === 'idle' || phase === 'completed') return 1;
  if (phase === 'pending') return 0;
  const slot = SLOT_BY_ID.get(slotId);
  if (!slot) return 0;
  if (elapsedMs <= slot.wireframeAtMs) return 0;
  if (elapsedMs >= slot.snapAtMs) return 1;
  const span = Math.max(1, slot.snapAtMs - slot.wireframeAtMs);
  return Math.min(1, Math.max(0, (elapsedMs - slot.wireframeAtMs) / span));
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

function computeSlotVertices(
  slot: SlotTiming,
  rect: ElementRect,
  vw: number,
  vh: number
): { startPt: { x: number; y: number }; lockPt: { x: number; y: number } } {
  const minTop = slot.slotId.startsWith('nav-') ? 4 : 68;
  const visLeft = Math.max(6, Math.min(rect.left, vw - 20));
  const visRight = Math.max(visLeft + 16, Math.min(rect.left + rect.width, vw - 10));
  const visTop = Math.max(minTop, Math.min(rect.top, vh - 20));
  const visBot = Math.max(visTop + 14, Math.min(rect.top + rect.height, vh - 12));
  const visWidth = visRight - visLeft;
  const visHeight = visBot - visTop;

  const startPt = {
    x: visLeft + Math.min(6, visWidth * 0.14),
    y: visTop + Math.min(6, visHeight * 0.2),
  };

  if (slot.visualKind === 'button' || slot.visualKind === 'pill') {
    return {
      startPt,
      lockPt: {
        x: visLeft + visWidth * 0.5,
        y: visTop + visHeight * 0.5,
      },
    };
  }

  if (slot.visualKind === 'text') {
    return {
      startPt,
      lockPt: {
        x: visLeft + Math.min(visWidth * 0.78, 300),
        y: visTop + Math.min(visHeight * 0.52, 24),
      },
    };
  }

  // 'row' | 'card' | 'frame': trace top-left corner cleanly across to top-right lock reticle
  return {
    startPt,
    lockPt: {
      x: visRight - Math.min(12, visWidth * 0.1),
      y: visTop + Math.min(12, visHeight * 0.22),
    },
  };
}

/**
 * Computes surgical screen-space coordinates and click timing for an agent within a section.
 * Cursors appear right at each visible target's corner, trace directly to its lock vertex,
 * click accurately on snap, and hide immediately instead of roaming across empty space.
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
    .sort((a, b) => a.wireframeAtMs - b.wireframeAtMs)
    .map((slot) => {
      const rect = rects.get(slot.slotId);
      if (!isRectVisibleInViewport(rect, vw, vh, slot.slotId)) {
        return null;
      }
      const { startPt, lockPt } = computeSlotVertices(slot, rect, vw, vh);
      return { slot, startPt, lockPt };
    })
    .filter(
      (
        item
      ): item is {
        slot: SlotTiming;
        startPt: { x: number; y: number };
        lockPt: { x: number; y: number };
      } => item !== null
    );

  if (visibleSteps.length === 0) {
    return { x: 0, y: 0, opacity: 0, isClicking: false };
  }

  const first = visibleSteps[0];
  const last = visibleSteps[visibleSteps.length - 1];
  const appearAt = Math.max(0, first.slot.wireframeAtMs - 140);
  const fadeOutStart = Math.min(durationMs, last.slot.snapAtMs + 200);
  const disappearAt = Math.min(durationMs, last.slot.snapAtMs + 400);

  if (tMs < appearAt || tMs >= disappearAt) {
    return {
      x: Math.min(Math.max(4, first.startPt.x), Math.max(8, vw - 8)),
      y: Math.min(Math.max(4, first.startPt.y), Math.max(12, vh - 10)),
      opacity: 0,
      isClicking: false,
    };
  }

  let opacity = 1;
  if (tMs < first.slot.wireframeAtMs) {
    const entrySpan = Math.max(1, first.slot.wireframeAtMs - appearAt);
    opacity = Math.min(1, Math.max(0, (tMs - appearAt) / entrySpan));
  } else if (tMs > fadeOutStart) {
    const exitSpan = Math.max(1, disappearAt - fadeOutStart);
    opacity = Math.max(0, Math.min(1, 1 - (tMs - fadeOutStart) / exitSpan));
  }

  // Exact piecewise waypoints between startPt and lockPt (no random offsets)
  const waypoints: Array<{ t: number; x: number; y: number }> = [
    {
      t: appearAt,
      x: Math.max(4, first.startPt.x - 10),
      y: Math.max(4, first.startPt.y - 10),
    },
  ];

  visibleSteps.forEach((step, idx) => {
    waypoints.push({ t: step.slot.wireframeAtMs, x: step.startPt.x, y: step.startPt.y });
    waypoints.push({ t: step.slot.snapAtMs, x: step.lockPt.x, y: step.lockPt.y });
    const clickHoldEnd =
      idx < visibleSteps.length - 1
        ? Math.min(step.slot.snapAtMs + 140, visibleSteps[idx + 1].slot.wireframeAtMs)
        : disappearAt;
    waypoints.push({ t: clickHoldEnd, x: step.lockPt.x, y: step.lockPt.y });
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

  const isClicking = visibleSteps.some(
    (s) => tMs >= s.slot.snapAtMs - 50 && tMs <= s.slot.snapAtMs + 200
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
    (slot) => slot.sectionId === sectionId && elapsedMs >= slot.wireframeAtMs
  )
    .sort((a, b) => b.wireframeAtMs - a.wireframeAtMs)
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
