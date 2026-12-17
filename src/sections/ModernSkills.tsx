import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cpu,
  Wrench,
  Layers,
  Terminal,
  CheckCircle2,
  ArrowUpRight,
  Link2,
} from 'lucide-react';
import { skillsResumeData } from '../data/skills';
import { AssemblySlot } from '../components/agent/AssemblySlot';
import { TypedText } from '../components/agent/TypedText';
import { getSkillEvidence } from '../utils/skillEvidence';
import { playUiTick } from '../utils/soundEngine';

interface ModernSkillsProps {
  onNavigate?: (sectionId: string) => void;
}

export const ModernSkills: React.FC<ModernSkillsProps> = ({ onNavigate }) => {
  const [selectedSkill, setSelectedSkill] = useState<{
    category: string;
    skill: string;
  } | null>(null);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Embedded & Electronics':
        return <Cpu className="w-5 h-5 text-white" />;
      case 'PLC Hardware & Automation':
      case 'Automation':
        return <Wrench className="w-5 h-5 text-white" />;
      case 'Design & Fabrication':
        return <Layers className="w-5 h-5 text-white" />;
      default:
        return <Terminal className="w-5 h-5 text-white" />;
    }
  };

  const handleToggleSkill = (category: string, skill: string) => {
    playUiTick();
    setSelectedSkill((prev) =>
      prev?.category === category && prev?.skill === skill ? null : { category, skill }
    );
  };

  const jumpToTarget = (sectionId: string) => {
    playUiTick();
    if (onNavigate) {
      onNavigate(sectionId);
      return;
    }
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="skills" className="py-20 relative bg-transparent border-t border-neutral-800">
      <div className="absolute inset-0 tech-grid opacity-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Section Heading */}
        <AssemblySlot slotId="skills-heading" className="max-w-3xl mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-neutral-900/40 backdrop-blur-sm border border-neutral-700 text-white text-xs font-mono font-bold uppercase tracking-wider mb-3">
              <span>05 // Technical Skills</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              <TypedText slotId="skills-heading" text="Technical Skills" startMs={320} endMs={740} asBlock />
            </h2>
            <p className="mt-2 text-neutral-400 text-sm sm:text-base leading-relaxed">
              Core engineering competencies across embedded robotics, PLC hardware and ladder-logic programming, industrial automation, CAD, and software tools. Select any skill to inspect matching proof of work.
            </p>
          </div>
        </AssemblySlot>

        {/* 4 Categories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {skillsResumeData.map((group, idx) => {
            const catSlot = `skills-cat-${idx}`;
            const activeSkillInGroup =
              selectedSkill?.category === group.category ? selectedSkill.skill : null;
            const evidenceList = activeSkillInGroup ? getSkillEvidence(activeSkillInGroup) : [];

            return (
              <AssemblySlot key={idx} slotId={catSlot} className="h-full" fullHeight>
                <div className="hud-panel hud-corner rounded-3xl p-7 flex flex-col justify-between h-full hover:border-neutral-700 transition-all duration-300 border border-neutral-800">
                  <div>
                    <div className="flex items-center gap-3 pb-3 border-b border-neutral-800 mb-4">
                      <div className="w-10 h-10 rounded-xl bg-neutral-900/35 border border-neutral-800 flex items-center justify-center shrink-0">
                        {getCategoryIcon(group.category)}
                      </div>
                      <h3 className="text-lg font-bold text-white tracking-tight font-mono min-w-0">
                        <TypedText slotId={catSlot} text={group.category} />
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {group.items.map((item, itemIdx) => {
                        const isSelected = activeSkillInGroup === item;
                        return (
                          <button
                            key={itemIdx}
                            type="button"
                            onClick={() => handleToggleSkill(group.category, item)}
                            aria-pressed={isSelected}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer border flex items-center gap-1.5 ${
                              isSelected
                                ? 'bg-white text-black border-white font-bold shadow-[0_0_16px_rgba(239,68,68,0.45)]'
                                : 'bg-neutral-900/32 border-neutral-800 text-neutral-200 hover:border-red-500/70 hover:text-white'
                            }`}
                          >
                            <span>{item}</span>
                            <Link2
                              className={`w-3 h-3 shrink-0 ${
                                isSelected ? 'text-red-600' : 'text-neutral-500'
                              }`}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {/* Interactive Proof-of-Work Evidence Drawer */}
                    <AnimatePresence mode="wait">
                      {activeSkillInGroup && evidenceList.length > 0 && (
                        <motion.div
                          key={activeSkillInGroup}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.18 }}
                          data-testid="skill-evidence-drawer"
                          className="mt-4 pt-3.5 border-t border-red-900/50 space-y-2"
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-neutral-400">
                            <span>
                              Verified Proof: <strong className="text-white">{activeSkillInGroup}</strong>
                            </span>
                            <span className="text-red-400">{evidenceList.length} Link{evidenceList.length > 1 ? 's' : ''}</span>
                          </div>
                          <div className="space-y-1.5">
                            {evidenceList.map((ev, evIdx) => (
                              <button
                                key={evIdx}
                                type="button"
                                onClick={() => jumpToTarget(ev.sectionId)}
                                className="w-full text-left p-2.5 rounded-xl bg-neutral-900/45 hover:bg-neutral-800/65 border border-neutral-800 hover:border-red-500/60 transition-all cursor-pointer flex items-start justify-between gap-2.5 group"
                              >
                                <div className="min-w-0 space-y-0.5">
                                  <div className="flex items-center gap-2 font-mono text-[10px]">
                                    <span className="px-1.5 py-0.5 rounded bg-red-950/60 border border-red-800/60 text-red-300 font-bold uppercase">
                                      {ev.kind}
                                    </span>
                                    <span className="text-xs font-bold text-white truncate">
                                      {ev.title}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-neutral-400 leading-snug">
                                    {ev.detail}
                                  </p>
                                </div>
                                <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-red-400 shrink-0 mt-1 transition-colors" />
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="mt-6 pt-3 border-t border-neutral-800 flex items-center justify-between text-neutral-400 text-xs font-mono">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                      <span>Verified Technical Competencies</span>
                    </span>
                    <span className="text-[10px] text-neutral-500">Click skill to inspect</span>
                  </div>
                </div>
              </AssemblySlot>
            );
          })}
        </div>
      </div>
    </section>
  );
};
