export type ProjectTrack = "All" | "Robotics & Automation" | "Software & AI";

export interface DemoOption {
  id: string;
  title: string;
  badge: string;
  href: string;
  kind: 'vercel' | 'render' | 'cloudflare';
}

export interface ProjectDemoLinks {
  vercelUrl: string;
  renderUrl?: string;
  headerTag?: string;
  backendNote?: string;
  options?: DemoOption[];
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  track: Exclude<ProjectTrack, "All">;
  tags: string[];
  points: string[];
  githubUrl?: string;
  demoUrl?: string;
  demoLinks?: ProjectDemoLinks;
  reportUrl?: string;
  reportFilename?: string;
  reportTitle?: string;
  reportSubtitle?: string;
  images: { url: string; caption: string }[];
  verifiedNote?: string;
}

export const projectsData: ProjectItem[] = [
  {
    id: "submersible-micro-robot",
    title: "1. Submersible Micro Robot – Underwater Inspection",
    category: "Robotics & Marine Inspection",
    track: "Robotics & Automation",
    tags: [
      "ESP8266",
      "ESP32-CAM",
      "L298N Driver",
      "Turbidity Sensor",
      "Waterproof Hull",
      "KSCST 50th SPP",
      "ICRRCE-2026"
    ],
    points: [
      "Team Leader (B.E. Capstone, RRCE 2026–2027) developing a compact submersible prototype (10 × 9 × 24 cm) for safe inspection of overhead water tanks, reservoirs, and compatible sewer lines.",
      "Integrated ESP8266 control architecture with ESP32-CAM live MJPEG (/stream) imaging, L298N dual H-bridge driver, and four R385 DC motors with propellers powered by an 11.1 V 2200 mAh LiPo battery via LM2596 5 V regulation.",
      "Implemented analog turbidity sensing (0–1023, 20-sample averaging) for water-clarity estimation and ultrasonic obstacle detection logic (30 cm threshold; standard HC-SR04 limitation underwater noted for dedicated marine transducer upgrade).",
      "Validated 4/4 static waterproofing tests across 10–40 cm immersion depth (5–10 min, zero moisture ingress), 100 cm clear-water image capture (50 cm turbid/low light), and ~45 min battery runtime.",
      "Submitted to KSCST 50th Series Student Project Programme (Theme 6) and accepted as a Regular Paper (ID: ICRRCE26009) at the 2nd International Conference ICRRCE-2026."
    ],
    githubUrl: "https://github.com/Venkatesh0408",
    demoUrl: "https://submersible-micro-robot.vercel.app/",
    demoLinks: {
      vercelUrl: "https://submersible-micro-robot.vercel.app/",
      renderUrl: "https://submersible-micro-robot.onrender.com",
      backendNote:
        "This project relies on backend processing. Vercel loads the UI rapidly without backend execution — use Render for full backend functionality (may take a moment to wake up)."
    },
    reportUrl: "/assets/Autonomous_Submersible_Micro_Robot_Report.pdf",
    reportFilename: "Autonomous_Submersible_Micro_Robot_Report.pdf",
    reportTitle: "Development of an Autonomous Submersible Micro Robot — Project Report",
    reportSubtitle: "Dept. of Robotics & Automation, RRCE (VTU 2026–2027) • 87 Pages • PDF",
    images: [
      { url: "/assets/test1.png", caption: "Physical Tank Submersion & Buoyancy Testing" },
      { url: "/assets/test2.png", caption: "Electronics Assembly & Turbidity Sensor Calibration" },
      { url: "/assets/sim1.png", caption: "CAD Simulation & Chassis Layout" }
    ],
    verifiedNote: "Camera-based visual assessment is distinguished from measured pH; the project does not use a pH sensor."
  },
  {
    id: "automated-fish-boat",
    title: "2. Automated Fish-Catching Boat",
    category: "Marine Robotics & Basic Automation",
    track: "Robotics & Automation",
    tags: ["Floating Platform", "Propulsion", "Mechanical Collection"],
    points: [
      "Developed an automated boat concept to support fish-catching activities.",
      "Explored a floating platform, propulsion and a mechanism for assisting fish collection.",
      "Focused on combining basic automation with a practical marine application."
    ],
    githubUrl: "https://github.com/Venkatesh0408",
    images: [
      { url: "/assets/im2.png", caption: "Floating Platform & Propulsion Integration Rig" }
    ]
  },
  {
    id: "plc-object-segregation",
    title: "3. PLC-Based Object Segregation Prototype",
    category: "PLC Hardware, Programming & Industrial Automation",
    track: "Robotics & Automation",
    tags: ["PLC Programming", "Ladder Logic", "PLC Hardware & I/O", "Metal / Non-Metal Sensors", "Actuator Sorting"],
    points: [
      "Engineered a PLC hardware and programming prototype to detect, classify, and segregate metallic and non-metallic industrial objects.",
      "Wrote structured Ladder Logic programs with input debouncing, safety interlocks, timers, counters, and sequential actuator diverter routines.",
      "Integrated 24V discrete PLC I/O hardware, proximity sensor inputs, relay interfacing, and actuator-driven material handling."
    ],
    githubUrl: "https://github.com/Venkatesh0408",
    images: [
      { url: "/assets/temp.png", caption: "PLC I/O Hardware & Actuator Sorting Architecture" }
    ]
  },
  {
    id: "ai-health-assistant",
    title: "4. AI Health Assistant",
    category: "Digital Assistant & Software Systems",
    track: "Software & AI",
    tags: ["AI Workflow", "Web App", "Vercel", "Cloudflare Pages"],
    points: [
      "Worked on an AI-assisted health information project and explored a digital assistant concept for health-related queries.",
      "Focused on presenting information through a user-friendly interface."
    ],
    githubUrl: "https://github.com/Venkatesh0408",
    demoUrl: "https://ai-health-assistant-iota.vercel.app/",
    demoLinks: {
      vercelUrl: "https://ai-health-assistant-iota.vercel.app/",
      headerTag: "Vercel / Cloudflare",
      options: [
        {
          id: "vercel",
          title: "Open on Vercel",
          badge: "PRIMARY",
          href: "https://ai-health-assistant-iota.vercel.app/",
          kind: "vercel"
        },
        {
          id: "cloudflare",
          title: "Open on Cloudflare",
          badge: "PAGES MIRROR",
          href: "https://ai-health-assistant-85q.pages.dev/",
          kind: "cloudflare"
        }
      ]
    },
    images: []
  }
];
