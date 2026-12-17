import { projectsData } from '../data/projects.ts';
import { experienceData } from '../data/experience.ts';
import { awardsList } from '../data/achievements.ts';

export type EvidenceKind = 'project' | 'experience' | 'achievement';

export interface SkillEvidenceItem {
  kind: EvidenceKind;
  sectionId: 'projects' | 'experience' | 'achievements';
  title: string;
  detail: string;
}

/**
 * Curated exact keyword/record associations linking every technical skill in
 * skillsResumeData to grounded portfolio projects, internships, and workshops/awards.
 */
const SKILL_MATCH_RULES: Record<
  string,
  { projectIds?: string[]; experienceIds?: string[]; awardIds?: string[]; detail: string }
> = {
  ESP8266: {
    projectIds: ['submersible-micro-robot'],
    awardIds: ['innovex'],
    detail: 'Primary thruster & control telemetry MCU on Submersible Micro Robot',
  },
  'ESP32-CAM': {
    projectIds: ['submersible-micro-robot'],
    awardIds: ['innovex'],
    detail: 'Live MJPEG (/stream) underwater inspection camera module',
  },
  'Arduino platforms': {
    projectIds: ['submersible-micro-robot', 'automated-fish-boat'],
    detail: 'Microcontroller interfacing for prototyping and sensor averaging',
  },
  'Sensor interfacing': {
    projectIds: ['submersible-micro-robot', 'plc-object-segregation'],
    detail: 'Analog turbidity sensing, ultrasonic ranging, and metal/non-metal detection',
  },
  'Turbidity sensing': {
    projectIds: ['submersible-micro-robot'],
    awardIds: ['innovex'],
    detail: '0–1023 analog ADC averaging (20 samples) for tank water clarity checks',
  },
  'Basic motor-control hardware': {
    projectIds: ['submersible-micro-robot', 'automated-fish-boat'],
    detail: 'L298N dual H-bridge driving four R385 DC thrusters on 11.1V LiPo',
  },
  'Electronics prototyping': {
    projectIds: ['submersible-micro-robot'],
    experienceIds: ['arrow-automation', 'xng-automation'],
    detail: 'Bench power regulation (LM2596 5V), sensor integration & cabinet wiring',
  },
  'PLC Hardware & I/O Wiring': {
    projectIds: ['plc-object-segregation'],
    experienceIds: ['arrow-automation', 'xng-automation'],
    detail: '24V DC field I/O wiring, relay switching hardware, terminal blocks & control-panel integration',
  },
  'PLC Programming (Ladder Logic)': {
    projectIds: ['plc-object-segregation'],
    experienceIds: ['arrow-automation', 'xng-automation'],
    detail: 'Structured ladder-logic sequencing, material-sorting state routines & industrial workflow control',
  },
  'Timers, Counters & Interlocks': {
    projectIds: ['plc-object-segregation'],
    awardIds: ['pneumatics'],
    detail: 'TON/TOF timing control, cycle counters & safety-interlock actuation logic',
  },
  'Industrial Sensor & Actuator Interface': {
    projectIds: ['plc-object-segregation'],
    awardIds: ['pneumatics'],
    detail: 'Metal/non-metal proximity detection wired cleanly to pneumatic & electromechanical diverters',
  },
  'Electrical Control Panels & Relay Logic': {
    experienceIds: ['arrow-automation', 'xng-automation'],
    detail: 'Control-panel assembly, contractor/relay hardware wiring & industrial distribution troubleshooting',
  },
  'Industrial automation': {
    projectIds: ['plc-object-segregation'],
    experienceIds: ['arrow-automation', 'xng-automation'],
    detail: 'Laser engraving machines, assembly lines, panel hardware & PLC sorting rig',
  },
  'Pneumatics and electro-pneumatics': {
    projectIds: ['plc-object-segregation'],
    awardIds: ['pneumatics'],
    detail: 'Five-day technical workshop + actuator sorting concepts',
  },
  'Solid Edge': {
    projectIds: ['submersible-micro-robot'],
    detail: 'Mechanical CAD hull modeling for the 10 × 9 × 24 cm submersible chassis',
  },
  'CAD modelling concepts': {
    projectIds: ['submersible-micro-robot', 'automated-fish-boat'],
    detail: 'Buoyancy geometry and component housing simulation layouts',
  },
  '3D-printing concepts and prototyping': {
    projectIds: ['submersible-micro-robot'],
    detail: 'Waterproof enclosure iteration and bracket fabrication',
  },
  'Arduino IDE': {
    projectIds: ['submersible-micro-robot'],
    detail: 'Embedded firmware compilation for ESP8266 and ESP32-CAM targets',
  },
  GitHub: {
    projectIds: ['submersible-micro-robot', 'automated-fish-boat', 'plc-object-segregation', 'ai-health-assistant'],
    detail: 'Source version control across robotics and web software builds',
  },
  Vercel: {
    projectIds: ['submersible-micro-robot', 'ai-health-assistant'],
    detail: 'Fast frontend deployments for Submersible Dashboard and AI Health Assistant',
  },
  Render: {
    projectIds: ['submersible-micro-robot'],
    detail: 'Backend runtime service hosting for telemetry & processing',
  },
  Flask: {
    projectIds: ['submersible-micro-robot'],
    detail: 'Python backend bridge supporting robotics web dashboard endpoints',
  },
  React: {
    projectIds: ['submersible-micro-robot', 'ai-health-assistant'],
    detail: 'Interactive frontend UIs and portfolio engineering dashboard',
  },
  'OpenCV (project-level exposure)': {
    projectIds: ['submersible-micro-robot'],
    detail: 'Camera inspection pipeline exploration alongside ESP32-CAM video streams',
  },
};

/** Returns grounded projects, internships, and awards linked to a given skill item. */
export function getSkillEvidence(skillName: string): SkillEvidenceItem[] {
  const rule = SKILL_MATCH_RULES[skillName];
  if (!rule) return [];

  const results: SkillEvidenceItem[] = [];

  for (const pid of rule.projectIds ?? []) {
    const project = projectsData.find((p) => p.id === pid);
    if (project) {
      results.push({
        kind: 'project',
        sectionId: 'projects',
        title: project.title,
        detail: rule.detail,
      });
    }
  }

  for (const eid of rule.experienceIds ?? []) {
    const exp = experienceData.find((e) => e.id === eid);
    if (exp) {
      results.push({
        kind: 'experience',
        sectionId: 'experience',
        title: `${exp.role} — ${exp.company}`,
        detail: rule.detail,
      });
    }
  }

  for (const aid of rule.awardIds ?? []) {
    const award = awardsList.find((a) => a.id === aid);
    if (award) {
      results.push({
        kind: 'achievement',
        sectionId: 'achievements',
        title: award.title,
        detail: rule.detail,
      });
    }
  }

  return results;
}
