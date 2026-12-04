import React from 'react';
import { ArrowRight, Mail, Award, CheckCircle2, Globe, Eye, MousePointerClick } from 'lucide-react';
import { profileData } from '../data/profile';
import { educationData } from '../data/education';
import { projectsData } from '../data/projects';
import { GithubIcon, LinkedinIcon } from '../components/ui/Icons';
import { DemoHoverMenu } from '../components/project/DemoHoverMenu';
import { CopyButton } from '../components/ui/CopyButton';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { useAgentBuildActions, useAgentBuildTiming } from '../contexts/AgentBuildContext';

interface ModernHeroProps {
  onExploreProjects: () => void;
  onContactMe: () => void;
  onViewResume: () => void;
}

/**
 * Isolated typing display that reserves full headline footprint (zero CLS)
 * and streams characters cleanly at 100% opacity right after hero-title snaps (2.1s–3.4s).
 */
const HeroNameDisplay: React.FC<{ fullName: string }> = ({ fullName }) => {
  const { phase } = useAgentBuildActions();
  const { elapsedMs } = useAgentBuildTiming();

  let visibleName = fullName;
  const startMs = 2100;
  const endMs = 3400;
  if (phase === 'assembling') {
    if (elapsedMs < startMs) {
      visibleName = '';
    } else if (elapsedMs < endMs) {
      const ratio = (elapsedMs - startMs) / (endMs - startMs);
      const count = Math.max(1, Math.ceil(ratio * fullName.length));
      visibleName = fullName.slice(0, count);
    }
  }

  return (
    <h1
      aria-label={fullName}
      className="relative text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]"
    >
      {/* Reserves exact desktop & wrapped mobile height from frame 0 to eliminate CLS */}
      <span className="invisible" aria-hidden="true">
        {fullName}
      </span>
      <span className="absolute inset-0" aria-hidden="true">
        {visibleName}
        {phase === 'assembling' && visibleName.length > 0 && visibleName.length < fullName.length && (
          <span className="inline-block w-1 h-[0.8em] bg-white ml-1 align-middle animate-pulse" />
        )}
      </span>
    </h1>
  );
};

export const ModernHero: React.FC<ModernHeroProps> = ({
  onExploreProjects,
  onContactMe,
  onViewResume,
}) => {
  const { phase, startBuild } = useAgentBuildActions();
  const flagshipDemoLinks = projectsData.find((p) => p.id === 'submersible-micro-robot')?.demoLinks;

  return (
    <section id="hero" className="relative z-20 min-h-[660px] lg:min-h-[720px] flex items-center pt-24 pb-16 overflow-x-clip bg-black">
      {/* Subtle Monochrome Technical Grid */}
      <div className="absolute inset-0 tech-grid opacity-20 pointer-events-none overflow-hidden" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left Column: Identity & Objective */}
          <div className="lg:col-span-7 space-y-5 relative z-30">
            
            {/* Status Reticle Badge */}
            <AssemblySlot slotId="hero-badge" label="STATUS">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-700 text-white text-xs font-mono font-semibold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span>BE – ROBOTICS &amp; AUTOMATION | INTERNSHIP APPLICANT</span>
              </div>
            </AssemblySlot>

            {/* Name & Personal Details Only (No College Name under Name) */}
            <AssemblySlot slotId="hero-title" label="IDENTITY">
              <div className="space-y-2">
                <HeroNameDisplay fullName={profileData.name} />
                <div className="text-base sm:text-lg font-bold text-neutral-200 font-mono tracking-tight">
                  Robotics &amp; Automation Engineer
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-neutral-400 font-mono">
                  <span>{profileData.location}</span>
                  <span className="text-neutral-600">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <a href={`tel:${profileData.phone}`} className="hover:text-white transition-colors">
                      {profileData.phone}
                    </a>
                    <CopyButton value={profileData.phone} label="phone number" />
                  </span>
                  <span className="text-neutral-600">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <a href={`mailto:${profileData.email}`} className="hover:text-white transition-colors break-all">
                      {profileData.email}
                    </a>
                    <CopyButton value={profileData.email} label="email address" />
                  </span>
                </div>
              </div>
            </AssemblySlot>

            {/* Career Objective */}
            <AssemblySlot slotId="hero-objective" label="OBJECTIVE">
              <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-white uppercase tracking-wider">
                  CAREER OBJECTIVE
                </div>
                <p className="text-neutral-300 text-xs sm:text-sm leading-relaxed">
                  &ldquo;{profileData.careerObjective}&rdquo;
                </p>
              </div>
            </AssemblySlot>

            {/* Functional Call To Actions */}
            <AssemblySlot slotId="hero-ctas" label="ACTIONS">
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onExploreProjects}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-black bg-white hover:bg-neutral-200 transition-all cursor-pointer font-mono shadow-sm"
                >
                  <span>View Projects</span>
                  <ArrowRight className="w-4 h-4 text-black" />
                </button>

                {/* View Resume Button (Opens Modal with Download Inside) */}
                <button
                  type="button"
                  onClick={onViewResume}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-white transition-all cursor-pointer font-mono"
                >
                  <Eye className="w-4 h-4 text-white" />
                  <span>View Resume</span>
                </button>

                <button
                  type="button"
                  onClick={onContactMe}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-neutral-300 hover:text-white bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-all cursor-pointer font-mono"
                >
                  <Mail className="w-4 h-4 text-white" />
                  <span>Contact Me</span>
                </button>

                <button
                  type="button"
                  onClick={startBuild}
                  disabled={phase === 'assembling'}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-black hover:bg-neutral-900 border border-white/60 hover:border-white disabled:opacity-50 transition-all cursor-pointer font-mono"
                  title="Watch 10 autonomous cursor agents assemble the UI in 10 seconds"
                >
                  <MousePointerClick className="w-4 h-4 text-white" />
                  <span>Watch AI Build</span>
                </button>
              </div>
            </AssemblySlot>

            {/* Professional Links */}
            <AssemblySlot slotId="hero-links" label="LINKS" className="relative z-20">
              <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center gap-3 text-xs font-mono text-neutral-400">
                <span className="font-bold text-white">Links:</span>
                <a
                  href={profileData.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-white hover:text-white transition-all"
                >
                  <LinkedinIcon className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </a>
                <a
                  href={profileData.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-white hover:text-white transition-all"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  <span>GitHub</span>
                </a>
                {flagshipDemoLinks && (
                  <DemoHoverMenu
                    demoLinks={flagshipDemoLinks}
                    label="Project Demo"
                    variant="pill"
                    align="left"
                    direction="down"
                    icon={<Globe className="w-3.5 h-3.5 text-white" />}
                  />
                )}
              </div>
            </AssemblySlot>
          </div>

          {/* Right Column: Academic & Credential Overview synced from single source of truth */}
          <div className="lg:col-span-5 space-y-4">
            <AssemblySlot slotId="hero-cred-shell" label="HUD">
              <div className="hud-panel hud-corner rounded-3xl p-6 relative border border-neutral-800 bg-neutral-950">
                <div className="flex items-center justify-between pb-3 border-b border-neutral-800 font-mono text-xs">
                  <span className="text-white font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-white" />
                    ACADEMIC &amp; CREDENTIAL PROFILE
                  </span>
                  <span className="text-neutral-400 text-[10px]">VERIFIED</span>
                </div>

                {/* Award Callout */}
                <AssemblySlot slotId="hero-award" label="AWARD">
                  <div className="my-4 p-3 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-start gap-3">
                    <Award className="w-5 h-5 text-white shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-bold text-white">First Prize – Innovex 2026 (3 Nov 2026)</div>
                      <div className="text-neutral-400 text-[11px] mt-0.5">
                        College-Level Project Exhibition, Rajarajeswari College of Engineering.
                      </div>
                    </div>
                  </div>
                </AssemblySlot>

                {/* Derived from educationData + profileData.stats */}
                <AssemblySlot slotId="hero-creds" label="METRICS">
                  <div className="space-y-2.5 text-xs font-mono">
                    {educationData.map((edu) => {
                      const metricLabel =
                        edu.id === 'be-robotics'
                          ? 'CGPA'
                          : edu.id === 'diploma-eee'
                          ? 'Score / CGPA'
                          : 'Percentage';
                      const shortInstitution = edu.institution.split(',')[0].split(' (')[0];
                      return (
                        <div
                          key={edu.id}
                          className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-900/60 border border-neutral-800"
                        >
                          <div className="min-w-0">
                            <div className="text-white font-bold">{edu.degree}</div>
                            <div className="text-[10px] text-neutral-400">
                              {shortInstitution} • {edu.status}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-neutral-400 block uppercase">{metricLabel}</span>
                            <span className="text-sm font-black text-white whitespace-nowrap">
                              {edu.score.replace('CGPA: ', '')}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <div>
                        <div className="text-white font-bold">Internships</div>
                        <div className="text-[10px] text-neutral-400">Arrow Automation &amp; XNG Automation</div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-neutral-400 block uppercase">Duration</span>
                        <span className="text-xs font-bold text-white whitespace-nowrap">
                          {profileData.stats.internshipDuration}
                        </span>
                      </div>
                    </div>
                  </div>
                </AssemblySlot>
              </div>
            </AssemblySlot>

            <AssemblySlot slotId="hero-verified" label="BADGE">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] font-mono text-neutral-300">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span>Verified Academic &amp; Engineering Profile.</span>
              </div>
            </AssemblySlot>
          </div>

        </div>
      </div>
    </section>
  );
};
