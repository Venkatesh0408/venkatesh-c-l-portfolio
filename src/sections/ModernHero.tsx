import React from 'react';
import { ArrowRight, Mail, Award, CheckCircle2, Globe, Eye } from 'lucide-react';
import { profileData } from '../data/profile';
import { educationData } from '../data/education';
import { projectsData } from '../data/projects';
import { GithubIcon, LinkedinIcon } from '../components/ui/Icons';
import { DemoHoverMenu } from '../components/project/DemoHoverMenu';
import { CopyButton } from '../components/ui/CopyButton';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { TypedText } from '../components/agent/TypedText';

interface ModernHeroProps {
  onExploreProjects: () => void;
  onContactMe: () => void;
  onViewResume: () => void;
}

export const ModernHero: React.FC<ModernHeroProps> = ({
  onExploreProjects,
  onContactMe,
  onViewResume,
}) => {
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
            <AssemblySlot slotId="hero-badge" className="inline-flex">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-neutral-900 border border-neutral-700 text-white text-xs font-mono font-semibold tracking-wide">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <TypedText
                  slotId="hero-badge"
                  text="BE – ROBOTICS & AUTOMATION | INTERNSHIP APPLICANT"
                  startMs={2100}
                  endMs={3050}
                />
              </div>
            </AssemblySlot>

            {/* Name & Role Header with Realistic Character Streaming */}
            <div className="space-y-2">
              <AssemblySlot slotId="hero-title">
                <div>
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
                    <TypedText
                      slotId="hero-title"
                      text={profileData.name}
                      startMs={1050}
                      endMs={2250}
                      asBlock
                    />
                  </h1>
                  <div className="text-base sm:text-lg font-bold text-neutral-200 font-mono tracking-tight mt-2">
                    <TypedText
                      slotId="hero-title"
                      text="Robotics & Automation Engineer"
                      startMs={2300}
                      endMs={3200}
                      asBlock
                    />
                  </div>
                </div>
              </AssemblySlot>

              <AssemblySlot slotId="hero-meta">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs sm:text-sm text-neutral-400 font-mono">
                  <span>
                    <TypedText
                      slotId="hero-meta"
                      text={profileData.location}
                      startMs={3900}
                      endMs={4350}
                    />
                  </span>
                  <span className="text-neutral-600">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <a href={`tel:${profileData.phone}`} className="hover:text-white transition-colors">
                      <TypedText
                        slotId="hero-meta"
                        text={profileData.phone}
                        startMs={4350}
                        endMs={4700}
                      />
                    </a>
                    <CopyButton value={profileData.phone} label="phone number" />
                  </span>
                  <span className="text-neutral-600">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <a href={`mailto:${profileData.email}`} className="hover:text-white transition-colors break-all">
                      <TypedText
                        slotId="hero-meta"
                        text={profileData.email}
                        startMs={4700}
                        endMs={5100}
                      />
                    </a>
                    <CopyButton value={profileData.email} label="email address" />
                  </span>
                </div>
              </AssemblySlot>
            </div>

            {/* Career Objective */}
            <AssemblySlot slotId="hero-objective">
              <div className="p-4 rounded-2xl bg-neutral-950 border border-neutral-800 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-white uppercase tracking-wider">
                  CAREER OBJECTIVE
                </div>
                <p className="text-neutral-300 text-xs sm:text-sm leading-relaxed">
                  <TypedText
                    slotId="hero-objective"
                    text={`\u201C${profileData.careerObjective}\u201D`}
                    startMs={2250}
                    endMs={6100}
                    asBlock
                  />
                </p>
              </div>
            </AssemblySlot>

            {/* Functional Call To Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <AssemblySlot slotId="hero-btn-projects" className="inline-flex">
                <button
                  type="button"
                  onClick={onExploreProjects}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-black bg-white hover:bg-neutral-200 transition-all cursor-pointer font-mono shadow-sm"
                >
                  <span>View Projects</span>
                  <ArrowRight className="w-4 h-4 text-black" />
                </button>
              </AssemblySlot>

              <AssemblySlot slotId="hero-btn-resume" className="inline-flex">
                <button
                  type="button"
                  onClick={onViewResume}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 hover:border-white transition-all cursor-pointer font-mono"
                >
                  <Eye className="w-4 h-4 text-white" />
                  <span>View Resume</span>
                </button>
              </AssemblySlot>

              <AssemblySlot slotId="hero-btn-contact" className="inline-flex">
                <button
                  type="button"
                  onClick={onContactMe}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-neutral-300 hover:text-white bg-neutral-950 hover:bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-all cursor-pointer font-mono"
                >
                  <Mail className="w-4 h-4 text-white" />
                  <span>Contact Me</span>
                </button>
              </AssemblySlot>
            </div>

            {/* Professional Links */}
            <div className="pt-3 border-t border-neutral-800 flex flex-wrap items-center gap-3 text-xs font-mono text-neutral-400 relative z-20">
              <span className="font-bold text-white">Links:</span>

              <AssemblySlot slotId="hero-link-linkedin" className="inline-flex">
                <a
                  href={profileData.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-white hover:text-white transition-all"
                >
                  <LinkedinIcon className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </a>
              </AssemblySlot>

              <AssemblySlot slotId="hero-link-github" className="inline-flex">
                <a
                  href={profileData.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-950 border border-neutral-800 hover:border-white hover:text-white transition-all"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                  <span>GitHub</span>
                </a>
              </AssemblySlot>

              {flagshipDemoLinks && (
                <AssemblySlot slotId="hero-link-demo" className="inline-flex">
                  <DemoHoverMenu
                    demoLinks={flagshipDemoLinks}
                    label="Project Demo"
                    variant="pill"
                    align="left"
                    direction="down"
                    icon={<Globe className="w-3.5 h-3.5 text-white" />}
                  />
                </AssemblySlot>
              )}
            </div>
          </div>

          {/* Right Column: Academic & Credential Overview */}
          <div className="lg:col-span-5 space-y-4">
            <AssemblySlot slotId="hero-cred-shell">
              <div className="hud-panel hud-corner rounded-3xl p-6 relative border border-neutral-800 bg-neutral-950">
                <AssemblySlot slotId="hero-hud-status">
                  <div className="flex items-center justify-between pb-3 border-b border-neutral-800 font-mono text-xs">
                    <span className="text-white font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-white" />
                      <TypedText
                        slotId="hero-hud-status"
                        text="ACADEMIC & CREDENTIAL PROFILE"
                        startMs={1850}
                        endMs={2650}
                      />
                    </span>
                    <span className="text-neutral-400 text-[10px]">VERIFIED</span>
                  </div>
                </AssemblySlot>

                {/* Award Callout */}
                <AssemblySlot slotId="hero-award">
                  <div className="my-4 p-3 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-start gap-3">
                    <Award className="w-5 h-5 text-white shrink-0 mt-0.5" />
                    <div className="text-xs min-w-0 flex-1">
                      <div className="font-bold text-white">
                        <TypedText
                          slotId="hero-award"
                          text="First Prize – Innovex 2026 (3 Nov 2026)"
                          startMs={2950}
                          endMs={3750}
                          asBlock
                        />
                      </div>
                      <div className="text-neutral-400 text-[11px] mt-0.5">
                        <TypedText
                          slotId="hero-award"
                          text="College-Level Project Exhibition, Rajarajeswari College of Engineering."
                          startMs={3750}
                          endMs={4380}
                          asBlock
                        />
                      </div>
                    </div>
                  </div>
                </AssemblySlot>

                {/* Individual Credential Telemetry Rows */}
                <div className="space-y-2.5 text-xs font-mono">
                  {educationData.map((edu) => {
                    const metricLabel =
                      edu.id === 'be-robotics'
                        ? 'CGPA'
                        : edu.id === 'diploma-eee'
                        ? 'Score / CGPA'
                        : 'Percentage';
                    const shortInstitution = edu.institution.split(',')[0].split(' (')[0];
                    const rowSlot = `hero-edu-${edu.id}`;
                    const scoreStart =
                      edu.id === 'be-robotics' ? 4150 : edu.id === 'diploma-eee' ? 6600 : 5000;
                    const scoreEnd =
                      edu.id === 'be-robotics' ? 4650 : edu.id === 'diploma-eee' ? 7200 : 5550;
                    const degreeStart =
                      edu.id === 'be-robotics' ? 3350 : edu.id === 'diploma-eee' ? 5750 : 4350;

                    return (
                      <AssemblySlot key={edu.id} slotId={rowSlot}>
                        <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-900/60 border border-neutral-800">
                          <div className="min-w-0 flex-1">
                            <div className="text-white font-bold">
                              <TypedText
                                slotId={rowSlot}
                                text={edu.degree}
                                startMs={degreeStart}
                                endMs={scoreStart}
                                asBlock
                              />
                            </div>
                            <div className="text-[10px] text-neutral-400">
                              {shortInstitution} • {edu.status}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-[10px] text-neutral-400 block uppercase">{metricLabel}</span>
                            <span className="text-sm font-black text-white whitespace-nowrap">
                              <TypedText
                                slotId={rowSlot}
                                text={edu.score.replace('CGPA: ', '')}
                                startMs={scoreStart}
                                endMs={scoreEnd}
                              />
                            </span>
                          </div>
                        </div>
                      </AssemblySlot>
                    );
                  })}

                  <AssemblySlot slotId="hero-cred-internships">
                    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-neutral-900/60 border border-neutral-800">
                      <div className="min-w-0 flex-1">
                        <div className="text-white font-bold">
                          <TypedText
                            slotId="hero-cred-internships"
                            text="Internships"
                            startMs={6750}
                            endMs={7250}
                            asBlock
                          />
                        </div>
                        <div className="text-[10px] text-neutral-400">
                          <TypedText
                            slotId="hero-cred-internships"
                            text="Arrow Automation & XNG Automation"
                            startMs={7250}
                            endMs={7950}
                            asBlock
                          />
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-neutral-400 block uppercase">Duration</span>
                        <span className="text-xs font-bold text-white whitespace-nowrap">
                          <TypedText
                            slotId="hero-cred-internships"
                            text={profileData.stats.internshipDuration}
                            startMs={7900}
                            endMs={8250}
                          />
                        </span>
                      </div>
                    </div>
                  </AssemblySlot>
                </div>
              </div>
            </AssemblySlot>

            <AssemblySlot slotId="hero-verified" className="inline-flex w-full">
              <div className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-950 border border-neutral-800 text-[11px] font-mono text-neutral-300">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <TypedText
                  slotId="hero-verified"
                  text="Verified Academic & Engineering Profile."
                  startMs={8550}
                  endMs={9650}
                />
              </div>
            </AssemblySlot>
          </div>

        </div>
      </div>
    </section>
  );
};
