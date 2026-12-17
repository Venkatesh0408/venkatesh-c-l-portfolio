import React from 'react';
import { Target, CheckCircle2, Compass } from 'lucide-react';
import { profileData } from '../data/profile';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { TypedText } from '../components/agent/TypedText';

export const ModernAbout: React.FC = () => {
  return (
    <section id="about" className="py-20 relative bg-transparent border-t border-neutral-800">
      <div className="absolute inset-0 tech-grid opacity-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">

        {/* Section Heading */}
        <AssemblySlot slotId="about-heading" className="max-w-3xl mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-neutral-900/40 backdrop-blur-sm border border-neutral-700 text-white text-xs font-mono font-bold uppercase tracking-wider mb-3">
              <span>01 // Profile & Career Objective</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              <TypedText slotId="about-heading" text="About Venkatesh C L" startMs={320} endMs={740} asBlock />
            </h2>
            <p className="mt-2 text-neutral-400 text-sm sm:text-base leading-relaxed">
              BE – Robotics & Automation student experienced in PLC hardware, ladder-logic programming, embedded systems, and industrial automation.
            </p>
          </div>
        </AssemblySlot>

        {/* Career Objective Full Width */}
        <AssemblySlot slotId="about-objective-card" className="mb-8">
          <div className="hud-panel hud-corner rounded-3xl p-7 sm:p-9 space-y-5 border border-neutral-800">
            <div className="flex items-center gap-2 text-xs font-mono text-white font-bold uppercase tracking-wider pb-3 border-b border-neutral-800">
              <Target className="w-4 h-4 text-white" />
              <span>CAREER OBJECTIVE</span>
            </div>

            <blockquote className="text-neutral-200 text-base sm:text-lg leading-relaxed italic border-l-2 border-white pl-4 py-1">
              <TypedText
                slotId="about-objective-card"
                text={`\u201C${profileData.careerObjective}\u201D`}
                startMs={720}
                endMs={1820}
                asBlock
              />
            </blockquote>

            <div className="pt-4 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono text-neutral-300">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span>PLC hardware wiring, Ladder Logic programming, sensor integration &amp; microcontroller systems.</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                <span>Prototyping, testing, and willingness to contribute to practical engineering projects.</span>
              </div>
            </div>
          </div>
        </AssemblySlot>

        {/* Areas of Interest Grid */}
        <AssemblySlot slotId="about-interests-shell">
          <div className="hud-panel hud-corner rounded-3xl p-7 sm:p-9 space-y-5 border border-neutral-800">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-800 font-mono text-xs">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-white" />
                <span className="text-white font-bold uppercase tracking-wider">
                  AREAS OF INTEREST
                </span>
              </div>
              <span className="text-neutral-400">8 KEY DISCIPLINES</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {profileData.areasOfInterest.map((interest, idx) => {
                const slotId = `about-interest-${idx}`;
                return (
                  <AssemblySlot
                    key={idx}
                    slotId={slotId}
                    className="h-full"
                    fullHeight
                  >
                    <div className="h-full px-4 py-3 rounded-xl bg-neutral-900/26 backdrop-blur-[4px] border border-neutral-800 text-white font-mono text-xs hover:border-white transition-colors flex items-center gap-2">
                      <span className="text-neutral-500 font-bold">•</span>
                      <TypedText slotId={slotId} text={interest} />
                    </div>
                  </AssemblySlot>
                );
              })}
            </div>
          </div>
        </AssemblySlot>

      </div>
    </section>
  );
};
