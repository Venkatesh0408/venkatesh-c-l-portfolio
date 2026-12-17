import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  extractHostname,
  filterProjectsByTrack,
  PORTFOLIO_SECTIONS,
} from '../src/utils/portfolioHelpers.ts';
import {
  AGENT_CURSORS,
  ASSEMBLY_SLOTS,
  SECTION_BUILD_ORDER,
  SECTION_DURATIONS_MS,
  SECTION_PLAYBACK_RATES,
  TOTAL_BUILD_DURATION_MS,
  computeCursorPose,
  getSlotStage,
  getSlotMoveProgress,
  getRealisticTypeCount,
  getSlotsForSection,
  getSectionPlaybackRate,
  getActiveTickerLogs,
  getInitialBuildState,
  type ElementRect,
} from '../src/utils/agentBuildTimeline.ts';
import {
  ANGRY_SPIN_DURATION_SEC,
  ROBOT_MAX_HEIGHT_PX,
  ROBOT_MIN_HEIGHT_PX,
  WALK_SPEED_PX_SEC,
  computeRobotHeightPx,
  createInitialRobotState,
  getFloorY,
  stepRobotKinematics,
  type ClimbWallRect,
} from '../src/utils/robotKinematics.ts';
import {
  SECTION_GUIDE_SEQUENCE,
  selectContextualHint,
} from '../src/utils/visitorGuide.ts';
import { getSkillEvidence } from '../src/utils/skillEvidence.ts';
import { isSoundEnabled } from '../src/utils/soundEngine.ts';
import { skillsResumeData } from '../src/data/skills.ts';
import { projectsData } from '../src/data/projects.ts';
import { awardsList } from '../src/data/achievements.ts';
import { profileData } from '../src/data/profile.ts';
import { educationData } from '../src/data/education.ts';
import { experienceData } from '../src/data/experience.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const publicDir = path.join(repoRoot, 'public');
const srcDir = path.join(repoRoot, 'src');

function collectFiles(dir: string, extFilter: string[]): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, extFilter));
    } else if (extFilter.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('portfolioHelpers utilities', () => {
  it('extractHostname extracts clean domain for valid and fallback URLs', () => {
    assert.equal(
      extractHostname('https://submersible-micro-robot.vercel.app/'),
      'submersible-micro-robot.vercel.app'
    );
    assert.equal(
      extractHostname('https://submersible-micro-robot.onrender.com/dashboard?view=1'),
      'submersible-micro-robot.onrender.com'
    );
    assert.equal(extractHostname('  http://localhost:4173/preview '), 'localhost');
    assert.equal(extractHostname(''), '');
    assert.equal(extractHostname('   '), '');
    assert.equal(extractHostname('demo.example.com/live'), 'demo.example.com');
  });

  it('filterProjectsByTrack filters accurately without mutating source data', () => {
    const all = filterProjectsByTrack(projectsData, 'All');
    assert.equal(all.length, projectsData.length);
    assert.notEqual(all, projectsData);

    const robotics = filterProjectsByTrack(projectsData, 'Robotics & Automation');
    assert.equal(robotics.length, 3);
    assert.ok(robotics.every((p) => p.track === 'Robotics & Automation'));

    const software = filterProjectsByTrack(projectsData, 'Software & AI');
    assert.equal(software.length, 1);
    assert.equal(software[0]?.id, 'ai-health-assistant');
  });

  it('PORTFOLIO_SECTIONS maintains unique ordered section IDs', () => {
    const ids = PORTFOLIO_SECTIONS.map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(ids[0], 'hero');
    assert.equal(ids[ids.length - 1], 'contact');
  });
});

describe('portfolio data & asset integrity', () => {
  it('verifies all certificate, trophy, and resume assets exist and are non-empty on disk', () => {
    const resumeFile = path.join(publicDir, profileData.resumeUrl.replace(/^\//, ''));
    assert.ok(fs.existsSync(resumeFile), `Missing resume file: ${resumeFile}`);
    assert.ok(fs.statSync(resumeFile).size > 1000, 'Resume PDF unexpectedly small');

    for (const award of awardsList) {
      if (award.category === 'Award') {
        assert.ok(award.scanUrl, `Award ${award.id} missing scanUrl`);
        assert.ok(award.pdfUrl, `Award ${award.id} missing pdfUrl`);
      }
      for (const relUrl of [award.scanUrl, award.pdfUrl]) {
        if (!relUrl) continue;
        const assetPath = path.join(publicDir, relUrl.replace(/^\//, ''));
        assert.ok(fs.existsSync(assetPath), `Missing award asset: ${assetPath}`);
        assert.ok(fs.statSync(assetPath).size > 1000, `Empty/corrupt award asset: ${assetPath}`);
      }
    }

    for (const project of projectsData) {
      if (!project.reportUrl) continue;
      const reportPath = path.join(publicDir, project.reportUrl.replace(/^\//, ''));
      assert.ok(fs.existsSync(reportPath), `Missing project report PDF: ${reportPath}`);
      assert.ok(fs.statSync(reportPath).size > 100000, `Project report unexpectedly small: ${reportPath}`);
      const header = fs.readFileSync(reportPath, 'latin1').slice(0, 5);
      assert.equal(header, '%PDF-', `Invalid PDF header in ${reportPath}`);
    }

    const flagship = projectsData.find((p) => p.id === 'submersible-micro-robot');
    assert.equal(
      flagship?.reportUrl,
      '/assets/Autonomous_Submersible_Micro_Robot_Report.pdf',
      'Submersible Micro Robot missing official project report PDF path'
    );
  });

  it('keeps Submersible Micro Robot concise & technical without pH disclaimer note', () => {
    const flagship = projectsData.find((p) => p.id === 'submersible-micro-robot');
    assert.ok(flagship, 'Flagship Submersible Micro Robot missing');
    assert.equal(flagship.verifiedNote, undefined, 'pH technical disclaimer note must remain removed');
    assert.ok(flagship.points.length <= 4, `Expected concise specs (<=4 lines), got ${flagship.points.length}`);
    const joined = flagship.points.join(' ');
    for (const token of ['ESP8266', 'ESP32-CAM', 'L298N', 'KSCST 50th SPP', 'ICRRCE26009']) {
      assert.ok(joined.includes(token), `Missing condensed technical detail: ${token}`);
    }
    assert.ok(!/does not use a pH sensor/i.test(joined), 'pH disclaimer must not appear in bullets');

    for (const project of projectsData) {
      if (!project.verifiedNote) continue;
      assert.ok(
        !project.points.includes(project.verifiedNote),
        `Duplicate verifiedNote repeated in points for ${project.id}`
      );
    }
  });

  it('keeps profile stats synchronized with project, education, and experience records', () => {
    assert.equal(profileData.stats.projectsCount, String(projectsData.length));
    assert.ok(educationData.some((e) => e.score.includes(profileData.stats.cgpaBe)));
    assert.equal(experienceData.length, 2);
  });

  it('includes Smart India Hackathon activity and updated AI Health Assistant Vercel deployment', () => {
    assert.ok(
      awardsList.some(
        (a) => a.category === 'Workshop' && /Smart India Hackathon/i.test(a.title)
      ),
      'Smart India Hackathon missing from Workshop/Activity list'
    );

    const healthApp = projectsData.find((p) => p.id === 'ai-health-assistant');
    assert.ok(healthApp, 'AI Health Assistant project missing');
    assert.equal(healthApp.demoUrl, 'https://ai-health-assistant-iota.vercel.app/');
    assert.ok(
      healthApp.demoLinks?.options?.some(
        (opt) => opt.href === 'https://ai-health-assistant-iota.vercel.app/'
      ),
      'Vercel URL missing from AI Health Assistant demo options'
    );
    assert.ok(
      healthApp.demoLinks?.options?.some(
        (opt) => opt.href === 'https://ai-health-assistant-85q.pages.dev/'
      ),
      'Cloudflare mirror URL missing from AI Health Assistant demo options'
    );
  });

  it('keeps Resume PDF Page 1 and Page 2 streams properly formatted without <~ prefix', () => {
    const resumeFile = path.join(publicDir, profileData.resumeUrl.replace(/^\//, ''));
    const pdfBytes = fs.readFileSync(resumeFile, 'latin1');
    const obj20Match = pdfBytes.match(/20 0 obj\r?\n<<[\s\S]*?stream\r?\n([^\r\n]{0,12})/);
    assert.ok(obj20Match, 'Page 2 content stream (20 0 obj) missing in Resume PDF');
    assert.ok(!obj20Match[1].startsWith('<~'), 'Page 2 ASCII85 stream must not start with <~');
  });

  it('uses updated LinkedIn URL across profile, codebase, and Resume PDF with zero stale handles', () => {
    assert.equal(profileData.linkedin, 'https://www.linkedin.com/in/venkatesh-c-l/');

    const filesToCheck = [
      ...collectFiles(srcDir, ['.ts', '.tsx']),
      path.join(repoRoot, 'index.html'),
    ];
    for (const file of filesToCheck) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(
        !/venkatesh-venky|a63639313/i.test(content),
        `Stale LinkedIn URL handle found in ${file}`
      );
    }

    const resumeFile = path.join(publicDir, profileData.resumeUrl.replace(/^\//, ''));
    const pdfBytes = fs.readFileSync(resumeFile, 'latin1');
    assert.ok(
      !/venkatesh-venky|a63639313/i.test(pdfBytes),
      'Stale LinkedIn handle found in Resume PDF'
    );
    assert.ok(
      pdfBytes.includes('https://www.linkedin.com/in/venkatesh-c-l/'),
      'Updated LinkedIn URI missing from Resume PDF'
    );
  });
});

describe('code & stylesheet hygiene invariants', () => {
  it('contains zero undefined neutral-750/neutral-850 tokens or stale preloads', () => {
    const tsxFiles = collectFiles(srcDir, ['.ts', '.tsx']);
    for (const file of tsxFiles) {
      const content = fs.readFileSync(file, 'utf8');
      assert.ok(!/neutral-(750|850)/.test(content), `Undefined Tailwind neutral token in ${file}`);
      assert.ok(!/:\s*any\b/.test(content), `Explicit any annotation found in ${file}`);
    }

    const html = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
    assert.ok(
      !html.includes('kali-portfolio-background.png'),
      'index.html still preloads unused kali-portfolio-background.png'
    );
    assert.ok(!html.includes('#060913'), 'index.html still contains stale non-black body color');

    const heroSource = fs.readFileSync(path.join(srcDir, 'sections', 'ModernHero.tsx'), 'utf8');
    assert.ok(
      !heroSource.includes('<section id="hero" className="relative min-h-[660px] lg:min-h-[720px] flex items-center pt-24 pb-16 overflow-hidden'),
      'Hero <section> must not use vertical overflow-hidden that clips popovers'
    );
  });
});

describe('10-agent multi-section precision timeline & clean blueprint removal', () => {
  it('confirms Canva blueprint component, PNG asset, and stale slots are removed', () => {
    const bannerAsset = path.join(publicDir, 'assets', 'canva-engineering-blueprint.png');
    const bannerComp = path.join(srcDir, 'sections', 'EngineeringBlueprintBanner.tsx');
    assert.ok(!fs.existsSync(bannerAsset), 'Canva blueprint PNG must be removed');
    assert.ok(!fs.existsSync(bannerComp), 'EngineeringBlueprintBanner.tsx must be removed');

    const appSource = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf8');
    assert.ok(!appSource.includes('EngineeringBlueprintBanner'));
    assert.ok(!appSource.includes('blueprint-banner'));
  });

  it('configures all 10 cursors cleanly across all 10 sections within deterministic durations', () => {
    assert.equal(AGENT_CURSORS.length, 10);
    assert.equal(TOTAL_BUILD_DURATION_MS, 10000);
    assert.equal(SECTION_BUILD_ORDER.length, 10);

    const agentIds = new Set(AGENT_CURSORS.map((a) => a.id));
    assert.equal(agentIds.size, 10);

    for (const agentId of agentIds) {
      const heroAssigned = getSlotsForSection('hero').filter((s) => s.agentId === agentId);
      assert.ok(heroAssigned.length >= 1, `Agent ${agentId} has no Hero UI slot`);
    }

    for (const sectionId of SECTION_BUILD_ORDER) {
      const slots = getSlotsForSection(sectionId);
      assert.ok(slots.length >= 3, `Section ${sectionId} must define granular UI slots`);
      const maxDur = SECTION_DURATIONS_MS[sectionId];
      for (const slot of slots) {
        assert.ok(slot.startAtMs < slot.moveEndMs, `Slot ${slot.slotId} startAtMs must precede moveEndMs`);
        assert.ok(slot.moveEndMs <= slot.snapAtMs, `Slot ${slot.slotId} moveEndMs must precede/equal snapAtMs`);
        assert.ok(slot.snapAtMs <= maxDur, `Slot ${slot.slotId} exceeds section duration ${maxDur}`);
      }
    }

    const slotCompSource = fs.readFileSync(path.join(srcDir, 'components', 'agent', 'AssemblySlot.tsx'), 'utf8');
    assert.ok(!/WIREFRAME|border-dashed/.test(slotCompSource), 'AssemblySlot must not render wireframe loading boxes');

    assert.equal(
      new Set(ASSEMBLY_SLOTS.map((s) => s.slotId)).size,
      ASSEMBLY_SLOTS.length,
      'Duplicate slotId found in ASSEMBLY_SLOTS'
    );
  });

  it('transitions slot stages and physical drag progress without loading boxes', () => {
    assert.equal(getSlotStage('hero-title', 0, 'pending'), 'hidden');
    assert.equal(getSlotStage('hero-title', 0, 'idle'), 'snapped');
    assert.equal(getSlotStage('hero-title', 0, 'completed'), 'snapped');
    assert.equal(getSlotStage('hero-title', 300, 'assembling'), 'hidden');
    assert.equal(getSlotStage('hero-title', 1400, 'assembling'), 'placing');
    assert.equal(getSlotStage('hero-title', 3500, 'assembling'), 'snapped');
    assert.equal(getSlotMoveProgress('hero-title', 1100, 'assembling'), 0);
    assert.equal(getSlotMoveProgress('hero-title', 1580, 'assembling'), 1);

    const sample = 'Robotics, sensors & testing.';
    assert.equal(getRealisticTypeCount(sample, 1000, 1000, 2000), 0);
    assert.equal(getRealisticTypeCount(sample, 2000, 1000, 2000), sample.length);
    const midCount = getRealisticTypeCount(sample, 1500, 1000, 2000);
    assert.ok(midCount > 0 && midCount < sample.length);
  });

  it('locks cursor poses directly onto moving components and hides when offscreen', () => {
    const mockRects = new Map<string, ElementRect>([
      ['nav-brand', { left: 20, top: 16, width: 170, height: 32 }],
      ['hero-title', { left: 32, top: 190, width: 520, height: 110 }],
      ['proj-heading', { left: 40, top: 120, width: 500, height: 80 }],
      ['proj-tabs', { left: 900, top: 140, width: 320, height: 42 }],
    ]);

    const viewports = [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ];
    const sampleTimes = [0, 500, 1400, 2500, 5000, 8500, 10000];

    for (const vp of viewports) {
      for (const t of sampleTimes) {
        for (const cursor of AGENT_CURSORS) {
          const pose = computeCursorPose(cursor.id, mockRects, t, vp, 'hero');
          assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y), `Non-finite pose for ${cursor.id}`);
          assert.ok(pose.x >= 0 && pose.x <= vp.width, `Cursor ${cursor.id} x out of bounds: ${pose.x}`);
          assert.ok(pose.y >= 0 && pose.y <= vp.height, `Cursor ${cursor.id} y out of bounds: ${pose.y}`);
          assert.ok(pose.opacity >= 0 && pose.opacity <= 1);
        }
      }
    }

    // Offscreen elements must hide the cursor rather than dumping into viewport corners
    const offscreenOnly = new Map<string, ElementRect>([
      ['proj-heading', { left: 40, top: 2400, width: 500, height: 80 }],
    ]);
    const offPose = computeCursorPose('agent-01', offscreenOnly, 300, { width: 1440, height: 900 }, 'projects');
    assert.equal(offPose.opacity, 0, 'Offscreen slot must not keep pointer visible/roaming');

    // On-screen button target locks onto button center at moveEndMs (720ms for proj-tabs)
    const buttonClickPose = computeCursorPose('agent-02', mockRects, 720, { width: 1440, height: 900 }, 'projects');
    assert.equal(buttonClickPose.opacity, 1);
    assert.equal(buttonClickPose.x, 1060);
    assert.equal(buttonClickPose.y, 161);

    assert.ok(getActiveTickerLogs(5000, 3, 'hero').length === 3);
    assert.ok(getActiveTickerLogs(500, 3, 'projects').length >= 1);
  });

  it('auto-triggers assembly on initial load and exposes zero manual AI Build buttons', () => {
    const defaultStart = getInitialBuildState(false);
    assert.equal(defaultStart.phase, 'assembling');
    assert.equal(defaultStart.elapsedMs, 0);
    assert.equal(defaultStart.reducedMotionApplied, false);

    const reducedStart = getInitialBuildState(true);
    assert.equal(reducedStart.phase, 'completed');
    assert.equal(reducedStart.elapsedMs, TOTAL_BUILD_DURATION_MS);
    assert.equal(reducedStart.reducedMotionApplied, true);

    const navbarSource = fs.readFileSync(
      path.join(srcDir, 'components', 'layout', 'ModernNavbar.tsx'),
      'utf8'
    );
    const heroSource = fs.readFileSync(
      path.join(srcDir, 'sections', 'ModernHero.tsx'),
      'utf8'
    );
    const contextSource = fs.readFileSync(
      path.join(srcDir, 'contexts', 'AgentBuildContext.tsx'),
      'utf8'
    );

    for (const [label, src] of [
      ['ModernNavbar.tsx', navbarSource],
      ['ModernHero.tsx', heroSource],
      ['AgentBuildContext.tsx', contextSource],
    ] as const) {
      assert.ok(!/Watch AI Build|AI Build/i.test(src), `Manual AI Build label found in ${label}`);
      assert.ok(!/\bstartBuild\b/.test(src), `Manual startBuild trigger found in ${label}`);
    }

    const overlaySource = fs.readFileSync(
      path.join(srcDir, 'components', 'agent', 'AgentSwarmOverlay.tsx'),
      'utf8'
    );
    assert.ok(!overlaySource.includes('10 AGENTS BUILDING'), 'Top "10 AGENTS BUILDING" bar must remain removed');
    assert.ok(!overlaySource.includes('top-20'), 'Top-center HUD banner must not obstruct Hero/Navbar');

    // Verify calm, uniform playback speeds across initial load and all sections
    assert.ok(SECTION_PLAYBACK_RATES.hero <= 0.7, 'Hero playback rate must stay calm on initial tab load');
    for (const sectionId of SECTION_BUILD_ORDER) {
      const rate = getSectionPlaybackRate(sectionId);
      const realDurationMs = SECTION_DURATIONS_MS[sectionId] / rate;
      assert.ok(rate > 0 && rate <= 0.7, `Invalid playback rate for ${sectionId}: ${rate}`);
      assert.ok(
        realDurationMs >= 5000,
        `Section ${sectionId} builds too quickly (${realDurationMs.toFixed(0)}ms real duration)`
      );
    }
  });
});

describe('mini humanoid robot walker, drag-drop head spin, and wall climbing', () => {
  it('keeps compact mini robot scale (46..64 px) across viewports and replaces all dragon files', () => {
    const desktopHeight = computeRobotHeightPx({ width: 1440, height: 900 });
    const mobileHeight = computeRobotHeightPx({ width: 390, height: 844 });

    assert.ok(
      desktopHeight >= ROBOT_MIN_HEIGHT_PX && desktopHeight <= ROBOT_MAX_HEIGHT_PX,
      `Desktop height must stay compact (46..64px), got ${desktopHeight}`
    );
    assert.ok(
      mobileHeight >= ROBOT_MIN_HEIGHT_PX && mobileHeight <= ROBOT_MAX_HEIGHT_PX,
      `Mobile height must stay compact (46..64px), got ${mobileHeight}`
    );

    assert.equal(
      fs.existsSync(path.join(srcDir, 'components', 'background', 'DragonBackground.tsx')),
      false,
      'Stale DragonBackground.tsx should be removed'
    );
    assert.equal(
      fs.existsSync(path.join(srcDir, 'utils', 'dragonKinematics.ts')),
      false,
      'Stale dragonKinematics.ts should be removed'
    );

    const appSource = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf8');
    assert.ok(appSource.includes('<HumanoidRobotStage'), 'HumanoidRobotStage missing from App.tsx');

    const sectionFiles = collectFiles(path.join(srcDir, 'sections'), ['.tsx']);
    for (const file of sectionFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.ok(!/<section[^>]*\bbg-black\b/.test(src), `Opaque bg-black on <section> breaks translucency in ${file}`);
    }
  });

  it('walks autonomously across viewport and climbs card edges onto top roofs', () => {
    const viewport = { width: 1440, height: 900 };
    const cardWall: ClimbWallRect = {
      id: 'card-wall-0',
      left: 760,
      top: 640,
      right: 1120,
      bottom: getFloorY(viewport),
      kind: 'card',
    };

    let state = createInitialRobotState(viewport);
    state = { ...state, x: 700, feetY: getFloorY(viewport), facing: 1, mode: 'walking' };
    const startX = state.x;

    // Walk rightward into card left wall -> latch, lean in naturally, and climb up onto top surface
    let enteredClimb = false;
    let leanedIntoWall = false;
    let landedOnRoof = false;
    for (let s = 0; s < 360; s++) {
      state = stepRobotKinematics(state, { active: false, x: 0, y: 0 }, [cardWall], 1 / 60, viewport);
      if (state.mode === 'climbing' && state.activeWallId === cardWall.id) {
        enteredClimb = true;
        if (Math.abs(state.tiltAngle) > 0.15) leanedIntoWall = true;
      }
      if (state.groundedWallId === cardWall.id && Math.abs(state.feetY - cardWall.top) < 1e-3) {
        landedOnRoof = true;
        break;
      }
    }

    assert.ok(state.x > startX, 'Robot should advance horizontally across viewport');
    assert.ok(enteredClimb, 'Robot should grip card border and enter climbing mode');
    assert.ok(leanedIntoWall, 'Robot should lean its torso inward naturally against the wall while ascending');
    assert.ok(landedOnRoof, `Expected robot to top out onto card roof (top=${cardWall.top}, got feetY=${state.feetY})`);
  });

  it('falls after drag-and-drop onto cards or detail input boxes, spins head angrily 360°, then resumes walking', () => {
    const viewport = { width: 1440, height: 900 };
    const outerCard: ClimbWallRect = {
      id: 'card-contact',
      left: 680,
      top: 220,
      right: 1220,
      bottom: 840,
      kind: 'card',
    };
    const inputDetailBox: ClimbWallRect = {
      id: 'input-message',
      left: 720,
      top: 520,
      right: 1180,
      bottom: 620,
      kind: 'input',
    };

    let state = createInitialRobotState(viewport);

    // 1. Grab with mouse above detail input box inside enclosing card
    for (let s = 0; s < 8; s++) {
      state = stepRobotKinematics(
        state,
        { active: true, x: 900, y: 310 + s * 4, vx: 40, vy: 20 },
        [outerCard, inputDetailBox],
        1 / 60,
        viewport
      );
    }
    assert.equal(state.mode, 'dragging');
    assert.equal(state.wasUserDropped, true);

    // 2. Drop -> fall under gravity -> land directly on top of input detail box -> trigger angrySpin
    let hitAngrySpin = false;
    for (let s = 0; s < 90; s++) {
      state = stepRobotKinematics(
        state,
        { active: false, x: 900, y: 342 },
        [outerCard, inputDetailBox],
        1 / 60,
        viewport
      );
      if (state.mode === 'angrySpin') {
        hitAngrySpin = true;
        break;
      }
    }

    assert.ok(hitAngrySpin, `Dropped robot must trigger angrySpin on impact (mode=${state.mode})`);
    assert.equal(
      state.groundedWallId,
      inputDetailBox.id,
      'Robot dropped inside card should land directly onto inner detail input box rather than clipping to outer roof'
    );
    assert.ok(state.angrySpinTimerSec > ANGRY_SPIN_DURATION_SEC * 0.9);

    // 3. Verify slow, smooth 360° head spin during angry recovery without aggressive body shake, then resume slow walking
    let maxHeadAngle = 0;
    let sawZeroTiltAngry = false;
    const stepTotal = Math.ceil(ANGRY_SPIN_DURATION_SEC * 60) + 18;
    for (let s = 0; s < stepTotal; s++) {
      state = stepRobotKinematics(
        state,
        { active: false, x: 900, y: 342 },
        [outerCard, inputDetailBox],
        1 / 60,
        viewport
      );
      if (state.mode === 'angrySpin' && state.tiltAngle === 0) {
        sawZeroTiltAngry = true;
      }
      if (state.headSpinAngle > maxHeadAngle) {
        maxHeadAngle = state.headSpinAngle;
      }
    }

    assert.ok(sawZeroTiltAngry, 'Angry head spin should hold calm steady stance with zero body tremble');
    assert.ok(
      maxHeadAngle >= Math.PI * 3.5 && maxHeadAngle <= Math.PI * 4.2,
      `Expected slow, smooth 360° head rotations (~2 turns), got maxHeadAngle=${maxHeadAngle.toFixed(2)}`
    );
    assert.equal(state.angrySpinTimerSec, 0);
    assert.equal(state.headSpinAngle, 0);
    assert.equal(state.mode, 'walking', 'Robot must resume walking after angry spin finishes');
    assert.ok(WALK_SPEED_PX_SEC <= 70, `Expected slow calm walk speed (<= 70 px/s), got ${WALK_SPEED_PX_SEC}`);

    const walkStartX = state.x;
    for (let s = 0; s < 20; s++) {
      state = stepRobotKinematics(
        state,
        { active: false, x: 900, y: 342 },
        [outerCard, inputDetailBox],
        1 / 60,
        viewport
      );
    }
    assert.notEqual(state.x, walkStartX, 'Robot must keep walking horizontally after anger cools down');
  });
});

describe('visitor section tour guide, PLC coverage, audio, and removed palette/sim', () => {
  it('selects interaction-aware hints for missed sections and final contact connect invitation', () => {
    const visited = new Set<string>(['hero']);
    const expectedPhrases = new Set(SECTION_GUIDE_SEQUENCE.map((item) => item.message));
    assert.ok(expectedPhrases.has('Discover my Projects!'));
    assert.ok(expectedPhrases.has("You haven't explored my Skills yet!"));
    assert.ok(expectedPhrases.has('Check out my Achievements!'));
    assert.ok(expectedPhrases.has("There's more to explore!"));
    assert.ok(expectedPhrases.has('See my PLC Hardware & Ladder Logic work!'));
    assert.ok(expectedPhrases.has("Interested in working together? Let's connect!"));

    // Non-repeating selection across genuinely missed items
    const hint0 = selectContextualHint({ activeSection: 'hero', visitedSections: visited, pickSeed: 0 });
    assert.ok(hint0);
    assert.equal(hint0.showContactLinks, false);
    const hint1 = selectContextualHint({
      activeSection: 'hero',
      visitedSections: visited,
      lastHintId: hint0.id,
      pickSeed: 0,
    });
    assert.ok(hint1);
    assert.notEqual(hint1.id, hint0.id, 'Contextual hint should avoid repeating same prompt back-to-back');

    // Reaching contact triggers friendly connect invite (unless user already engaged contact)
    const contactHint = selectContextualHint({
      activeSection: 'contact',
      visitedSections: visited,
      interactedContact: false,
    });
    assert.ok(contactHint);
    assert.equal(contactHint.message, "Interested in working together? Let's connect!");
    assert.equal(contactHint.showContactLinks, true);
    assert.equal(contactHint.gesture, 'invite');

    assert.equal(
      selectContextualHint({
        activeSection: 'contact',
        visitedSections: visited,
        interactedContact: true,
      }),
      null
    );

    // Confirm interaction simulator and command palette have been cleanly removed
    assert.equal(fs.existsSync(path.join(srcDir, 'components', 'project', 'RovTelemetrySim.tsx')), false);
    assert.equal(fs.existsSync(path.join(srcDir, 'utils', 'rovTelemetry.ts')), false);
    assert.equal(fs.existsSync(path.join(srcDir, 'components', 'ui', 'CommandPaletteModal.tsx')), false);
  });

  it('highlights PLC Hardware and PLC Programming skills with mapped evidence and active default audio', () => {
    const plcGroup = skillsResumeData.find((g) => /PLC/i.test(g.category));
    assert.ok(plcGroup, 'PLC Hardware skill group should exist in skillsResumeData');
    assert.ok(
      plcGroup.items.some((s) => /PLC Hardware/i.test(s)),
      'Skills should highlight PLC Hardware competence'
    );
    assert.ok(
      plcGroup.items.some((s) => /Ladder Logic/i.test(s)),
      'Skills should highlight PLC Programming (Ladder Logic)'
    );

    for (const group of skillsResumeData) {
      for (const skill of group.items) {
        const links = getSkillEvidence(skill);
        assert.ok(links.length >= 1, `Unmapped interactive proof for skill: ${skill}`);
        for (const link of links) {
          assert.ok(link.title.trim().length > 0);
          assert.ok(['projects', 'experience', 'achievements'].includes(link.sectionId));
        }
      }
    }

    assert.equal(isSoundEnabled(), true, 'Synthesized interaction audio effects must start ON by default every time');
  });
});
