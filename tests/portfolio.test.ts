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
  TOTAL_BUILD_DURATION_MS,
  computeCursorPose,
  getSlotStage,
  getSlotMoveProgress,
  getRealisticTypeCount,
  getSlotsForSection,
  getActiveTickerLogs,
  getInitialBuildState,
  type ElementRect,
} from '../src/utils/agentBuildTimeline.ts';
import {
  DRAGON_SEGMENT_COUNT,
  IDLE_ORBIT_DELAY_SEC,
  PULSE_LIFETIME_SEC,
  createInitialDragonState,
  stepDragonKinematics,
  computeSpineRibbonOutline,
  computeWingBlades,
  computeNeckSpines,
  computeHeadGeometry,
  computeAuraTendrils,
  computeProjectedDragonFacets,
  normalizeAngle,
} from '../src/utils/dragonKinematics.ts';
import { computeRovTelemetrySample } from '../src/utils/rovTelemetry.ts';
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

  it('prevents duplicate verifiedNote text inside project bullet points', () => {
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
  });
});

describe('dragon background kinematics & silhouette integrity', () => {
  it('maintains fixed spine arc length and aims head cleanly toward active cursor', () => {
    const viewport = { width: 1440, height: 900 };
    let state = createInitialDragonState(viewport);
    assert.equal(state.nodes.length, DRAGON_SEGMENT_COUNT);

    // Verify uniform segment distance on initial pose
    for (let i = 1; i < state.nodes.length; i++) {
      const dist = Math.hypot(
        state.nodes[i].x - state.nodes[i - 1].x,
        state.nodes[i].y - state.nodes[i - 1].y
      );
      assert.ok(Math.abs(dist - state.segmentLength) < 1e-6, `Segment ${i} distance drifted`);
    }

    // Steer toward upper-left pointer over multiple frames
    const leftTarget = { x: 180, y: 160, active: true };
    const startDist = Math.hypot(leftTarget.x - state.nodes[0].x, leftTarget.y - state.nodes[0].y);
    for (let step = 0; step < 90; step++) {
      state = stepDragonKinematics(state, leftTarget, 1 / 60, step / 60, viewport);
    }
    const endDist = Math.hypot(leftTarget.x - state.nodes[0].x, leftTarget.y - state.nodes[0].y);
    assert.ok(endDist < startDist, 'Dragon head should glide closer to active pointer target');
    assert.equal(state.dorsalFlip, -1, 'Facing left should invert dorsal flip so crests stay upward');

    const bearingToTarget = Math.atan2(leftTarget.y - state.nodes[0].y, leftTarget.x - state.nodes[0].x);
    const aimError = Math.abs(normalizeAngle(bearingToTarget - state.headRenderAngle));
    assert.ok(aimError < 0.35, `Expected head snout to aim toward cursor, error=${aimError}`);

    for (let i = 1; i < state.nodes.length; i++) {
      const dist = Math.hypot(
        state.nodes[i].x - state.nodes[i - 1].x,
        state.nodes[i].y - state.nodes[i - 1].y
      );
      assert.ok(Math.abs(dist - state.segmentLength) < 1e-6, `Segment ${i} stretched after stepping`);
    }
  });

  it('generates sculptural head, neck spines, 3 wing blades, and split twin tail', () => {
    const state = createInitialDragonState({ width: 1440, height: 900 });
    const ribbon = computeSpineRibbonOutline(state);
    const { shoulderStrut, blades } = computeWingBlades(state);
    const neckSpines = computeNeckSpines(state);
    const head = computeHeadGeometry(state);

    assert.equal(ribbon.leftEdge.length, DRAGON_SEGMENT_COUNT);
    assert.equal(ribbon.rightEdge.length, DRAGON_SEGMENT_COUNT);
    assert.ok(ribbon.forkLeftEdge.length >= 4, 'Missing secondary bifurcated tail blade');
    assert.equal(shoulderStrut.length, 4);
    assert.equal(blades.length, 3, 'Must preserve exact 3-blade silhouette');
    assert.equal(neckSpines.length, 4, 'Must preserve 4 dorsal neck spines');
    assert.ok(head.outerContour.length >= 12);
    assert.equal(head.eyeCutout.length, 4, 'Hollow angular eye socket must remain intact');

    for (const pt of [...head.outerContour, ...head.eyeCutout, ...ribbon.leftEdge, ...blades.flatMap((b) => [b.rootTop, b.ctrlTop, b.tip])]) {
      assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y), 'Generated geometry contains NaN/Infinity');
    }
  });

  it('keeps section wrappers transparent above DragonBackground canvas and generates 3D feathered wyrm with crimson aura', () => {
    const viewport = { width: 1440, height: 900 };
    let state = createInitialDragonState(viewport);
    const facets = computeProjectedDragonFacets(state, viewport);
    const tendrils = computeAuraTendrils(state, 0.5);

    assert.ok(facets.length >= 250, `Expected full 3D mesh facets, got ${facets.length}`);
    assert.ok(facets.some((f) => f.tone === 'crimsonEye'), 'Feathered wyrm skull missing crimson eye facet');
    assert.ok(tendrils.length >= 6, 'Dragon must shed swirling black/crimson aura tendrils');
    for (let i = 1; i < facets.length; i++) {
      assert.ok(facets[i].avgZ >= facets[i - 1].avgZ - 1e-6, '3D facets must stay sorted back-to-front');
    }

    // Step briefly and confirm aura embers emit cleanly
    for (let s = 0; s < 15; s++) {
      state = stepDragonKinematics(state, { x: 800, y: 320, active: true }, 1 / 60, s / 60, viewport);
    }
    assert.ok(state.embers.length > 0, 'Moving dragon should shed crimson embers into the background aura');

    const appSource = fs.readFileSync(path.join(srcDir, 'App.tsx'), 'utf8');
    assert.ok(appSource.includes('<DragonBackground'), 'DragonBackground missing from App.tsx');

    const sectionFiles = collectFiles(path.join(srcDir, 'sections'), ['.tsx']);
    for (const file of sectionFiles) {
      const src = fs.readFileSync(file, 'utf8');
      assert.ok(!/<section[^>]*\bbg-black\b/.test(src), `Opaque bg-black on <section> occludes DragonBackground in ${file}`);
    }
  });

  it('orbits around stationary pointer after idle dwell (~1.35s) and snaps back when pointer moves', () => {
    const viewport = { width: 1440, height: 900 };
    let state = createInitialDragonState(viewport);
    const idleCursor = { x: 700, y: 420, active: true };

    // First frame registers pointer movement
    state = stepDragonKinematics(state, idleCursor, 1 / 60, 0.016, viewport);
    const stepAfterMove = Math.round(IDLE_ORBIT_DELAY_SEC * 60) + 5;
    for (let step = 1; step < stepAfterMove; step++) {
      state = stepDragonKinematics(state, idleCursor, 1 / 60, step / 60, viewport);
    }
    assert.ok(state.idleTimeSec >= IDLE_ORBIT_DELAY_SEC, 'Idle timer should cross orbital threshold');

    const orbitStartAngle = state.orbitAngle;
    for (let step = 0; step < 60; step++) {
      state = stepDragonKinematics(state, idleCursor, 1 / 60, 1.6 + step / 60, viewport);
    }
    const angularDelta = Math.abs(normalizeAngle(state.orbitAngle - orbitStartAngle));
    assert.ok(angularDelta > 0.6, `Expected orbital rotation around idle pointer, delta=${angularDelta}`);

    // Moving the pointer immediately resets idle dwell for rapid reflex pursuit
    state = stepDragonKinematics(state, { x: 240, y: 200, active: true }, 1 / 60, 2.7, viewport);
    assert.equal(state.idleTimeSec, 0, 'New cursor motion must reset idle orbit timer');
  });

  it('triggers click sonar pulse dash, card perimeter perch, and scroll dive dynamics', () => {
    const viewport = { width: 1440, height: 900 };
    let state = createInitialDragonState(viewport);

    // 1. Trigger a click sonar pulse
    state = stepDragonKinematics(
      state,
      {
        x: 320,
        y: 260,
        active: true,
        pulseOrigin: { x: 320, y: 260, seq: 1 },
      },
      1 / 60,
      0.016,
      viewport
    );
    assert.equal(state.pulses.length, 1, 'Sonar pulse should be spawned on new pulse sequence');
    assert.ok(state.dashTimerSec > 0.6, 'Click must ignite dash reflex timer');
    assert.equal(state.highlightBoost, 1, 'Click must boost crest highlight');

    // Prune pulses past lifetime
    for (let s = 0; s < Math.ceil(PULSE_LIFETIME_SEC * 60) + 10; s++) {
      state = stepDragonKinematics(
        state,
        { x: 320, y: 260, active: true, pulseOrigin: { x: 320, y: 260, seq: 1 } },
        1 / 60,
        0.1 + s / 60,
        viewport
      );
    }
    assert.equal(state.pulses.length, 0, 'Expired sonar pulses should prune cleanly');

    // 2. Hover-card perimeter perch keeps idle orbit outside the card interior
    const cardBox = { left: 100, top: 340, right: 680, bottom: 520 };
    for (let s = 0; s < 140; s++) {
      state = stepDragonKinematics(
        state,
        { x: 390, y: 430, active: true, hoverBox: cardBox },
        1 / 60,
        2.0 + s / 60,
        viewport
      );
    }
    const halfW = (cardBox.right - cardBox.left) * 0.5;
    const halfH = (cardBox.bottom - cardBox.top) * 0.5;
    const normEllipseSq =
      ((state.nodes[0].x - 390) / halfW) ** 2 + ((state.nodes[0].y - 430) / halfH) ** 2;
    assert.ok(normEllipseSq >= 1.0, `Dragon should perch outside hovered card perimeter, normSq=${normEllipseSq}`);

    // 3. Fast vertical page scroll injects dive speed surge & vertical drag
    const preScrollSpeed = state.speed;
    state = stepDragonKinematics(
      state,
      { x: 390, y: 430, active: true, scrollVelocityY: 1600 },
      1 / 60,
      4.5,
      viewport
    );
    assert.ok(state.speed > preScrollSpeed, 'Rapid scrolling should accelerate dive velocity');
  });

  it('ramps crimson chargeLevel on pointer hold, widens roaring jawOpen, records eyeTrail, and emits/prunes breathParticles', () => {
    const viewport = { width: 1440, height: 900 };
    let state = createInitialDragonState(viewport);

    // Hold-to-charge while tracking across canvas
    for (let s = 0; s < 45; s++) {
      state = stepDragonKinematics(
        state,
        {
          x: 780 + s * 6,
          y: 340 + Math.sin(s * 0.15) * 30,
          active: true,
          charging: true,
        },
        1 / 60,
        0.5 + s / 60,
        viewport
      );
    }

    assert.ok(state.chargeLevel > 0.35, `Expected chargeLevel ramp during pointer hold, got ${state.chargeLevel}`);
    assert.ok(state.jawOpen > 0.35, `Expected roaring jawOpen widening while charging, got ${state.jawOpen}`);
    assert.ok(state.eyeTrail.length > 0, 'Expected moving dragon to populate eyeTrail ribbon');

    // Trigger Crimson Dragon Breath release blast
    state = stepDragonKinematics(
      state,
      {
        x: 1120,
        y: 360,
        active: true,
        charging: false,
        breathBurstSeq: 1,
      },
      1 / 60,
      1.3,
      viewport
    );
    assert.equal(state.lastBreathSeq, 1, 'Expected breathBurstSeq to register once');
    assert.ok(state.breathStreamSec > 0, 'Expected breathStreamSec active after breath release');

    // Step briefly during breath stream to accumulate bounded particles
    for (let s = 1; s <= 15; s++) {
      state = stepDragonKinematics(
        state,
        { x: 1120, y: 360, active: true, charging: false, breathBurstSeq: 1 },
        1 / 60,
        1.3 + s / 60,
        viewport
      );
    }
    assert.ok(state.breathParticles.length > 0, 'Expected crimson breathParticles emission');
    assert.ok(state.breathParticles.length <= 72, `Expected bounded breathParticles (<=72), got ${state.breathParticles.length}`);

    // Step long enough for stream & particles to decay and prune cleanly
    for (let s = 0; s < 180; s++) {
      state = stepDragonKinematics(
        state,
        { x: 1120, y: 360, active: true, charging: false, breathBurstSeq: 1 },
        1 / 60,
        1.6 + s / 60,
        viewport
      );
    }
    assert.equal(state.breathStreamSec, 0, 'Expected breathStreamSec to finish decaying');
    assert.equal(state.breathParticles.length, 0, 'Expired breathParticles should prune cleanly');
  });
});

describe('interactive ROV telemetry, skill evidence links, and opt-in sound', () => {
  it('computes accurate hydrostatic pressure, clarity tiers, and 30cm obstacle alerts', () => {
    const calmSample = computeRovTelemetrySample(0.4, 42, 210, 0);
    assert.equal(calmSample.clarityStatus, 'Clear');
    assert.equal(calmSample.obstacleAlert, false);
    assert.ok(calmSample.pressureBar > 1.04 && calmSample.pressureBar < 1.07);

    const deepTurbidAlert = computeRovTelemetrySample(8.5, 92, 820, Math.PI / 1.9);
    assert.equal(deepTurbidAlert.clarityStatus, 'Turbid');
    assert.equal(deepTurbidAlert.obstacleAlert, true);
    assert.ok(deepTurbidAlert.pressureBar > 1.80, 'Deep immersion must increase hydrostatic pressure');
    assert.ok(deepTurbidAlert.powerWatts > calmSample.powerWatts, 'Higher throttle must increase LiPo wattage');
  });

  it('links every technical skill pill cleanly to verified portfolio records and starts muted', () => {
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

    assert.equal(isSoundEnabled(), false, 'Opt-in synthesized sound effects must remain muted by default');
  });
});
