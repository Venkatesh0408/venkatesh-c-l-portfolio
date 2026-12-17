export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  duration: string;
  points: string[];
}

export const experienceData: ExperienceItem[] = [
  {
    id: "arrow-automation",
    role: "Electrical Engineering Intern",
    company: "Arrow Automation",
    duration: "4 months",
    points: [
      "Gained practical hands-on experience with industrial PLC hardware, automation equipment, and engineering troubleshooting.",
      "Worked around automated laser engraving machines and car-seat assembly/testing production lines.",
      "Assisted with control-panel wiring, field I/O routing, relay logic interfacing, and industrial electrical systems."
    ]
  },
  {
    id: "xng-automation",
    role: "Electrical Engineering Intern",
    company: "XNG Automation",
    duration: "10 June – 11 September",
    points: [
      "Completed an industrial internship working in an electrical and PLC-based automation engineering environment.",
      "Contributed to hardware panel assembly checks, automation wiring routines, and equipment testing workflows."
    ]
  }
];
