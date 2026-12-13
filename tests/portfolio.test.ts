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
  TOTAL_BUILD_DURATION_MS,
  computeCursorPose,
  getSlotStage,
  getActiveTickerLogs,
  getInitialBuildState,
  type ElementRect,
} from '../src/utils/agentBuildTimeline.ts';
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

describe('10-agent 10s build timeline & Canva asset verification', () => {
  it('verifies Canva engineering blueprint asset exists and is valid size on disk', () => {
    const bannerPath = path.join(publicDir, 'assets', 'canva-engineering-blueprint.png');
    assert.ok(fs.existsSync(bannerPath), 'Missing Canva blueprint PNG in public/assets/');
    assert.ok(fs.statSync(bannerPath).size > 10000, 'Canva blueprint PNG unexpectedly small');
  });

  it('configures all 10 unique cursors finishing within the 10-second duration', () => {
    assert.equal(AGENT_CURSORS.length, 10);
    assert.equal(TOTAL_BUILD_DURATION_MS, 10000);

    const agentIds = new Set(AGENT_CURSORS.map((a) => a.id));
    assert.equal(agentIds.size, 10);

    for (const agentId of agentIds) {
      const assigned = ASSEMBLY_SLOTS.filter((s) => s.agentId === agentId);
      assert.ok(assigned.length >= 1, `Agent ${agentId} has no assigned UI slot`);
    }

    for (const slot of ASSEMBLY_SLOTS) {
      assert.ok(slot.wireframeAtMs < slot.snapAtMs, `Slot ${slot.slotId} wireframe must precede snap`);
      assert.ok(slot.snapAtMs <= TOTAL_BUILD_DURATION_MS, `Slot ${slot.slotId} exceeds 10s duration`);
    }
  });

  it('transitions slot stages deterministically across assembly and resets in idle/completed', () => {
    assert.equal(getSlotStage('hero-title', 0, 'idle'), 'snapped');
    assert.equal(getSlotStage('hero-title', 0, 'completed'), 'snapped');
    assert.equal(getSlotStage('hero-title', 500, 'assembling'), 'hidden');
    assert.equal(getSlotStage('hero-title', 2000, 'assembling'), 'wireframe');
    assert.equal(getSlotStage('hero-title', 4000, 'assembling'), 'snapped');
  });

  it('computes finite, viewport-clamped poses for all 10 cursors on desktop and mobile', () => {
    const mockRects = new Map<string, ElementRect>([
      ['nav-brand', { left: 20, top: 16, width: 170, height: 32 }],
      ['hero-title', { left: 32, top: 190, width: 520, height: 110 }],
      ['below-projects-final', { left: 0, top: 2400, width: 1200, height: 900 }],
    ]);

    const viewports = [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ];
    const sampleTimes = [0, 500, 2500, 5000, 8500, 10000];

    for (const vp of viewports) {
      for (const t of sampleTimes) {
        for (const cursor of AGENT_CURSORS) {
          const pose = computeCursorPose(cursor.id, mockRects, t, vp);
          assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y), `Non-finite pose for ${cursor.id}`);
          assert.ok(pose.x >= 0 && pose.x <= vp.width, `Cursor ${cursor.id} x out of bounds: ${pose.x}`);
          assert.ok(pose.y >= 0 && pose.y <= vp.height, `Cursor ${cursor.id} y out of bounds: ${pose.y}`);
          assert.ok(pose.opacity >= 0 && pose.opacity <= 1);
        }
      }
    }

    assert.ok(getActiveTickerLogs(5000, 4).length === 4);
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
  });
});
