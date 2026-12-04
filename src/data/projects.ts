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
  images: { url: string; caption: string }[];
  verifiedNote?: string;
}

export const projectsData: ProjectItem[] = [
  {
    id: "submersible-micro-robot",
    title: "1. Submersible Micro Robot – Underwater Inspection",
    category: "Robotics & Marine Inspection",
    track: "Robotics & Automation",
    tags: ["ESP8266", "ESP32-CAM", "Turbidity Sensor", "Waterproof Hull", "Telemetry UI"],
    points: [
      "Developing a compact robot concept for visual inspection of confined water environments.",
      "Integrated ESP8266-based control architecture with an ESP32-CAM camera node for image capture and live viewing.",
      "Worked with turbidity sensing and sensor data collection for water-condition monitoring.",
      "Explored propulsion control, waterproof packaging and hardware integration.",
      "Created a PC-based mission-monitoring dashboard concept for camera view, sensor readings and inspection records."
    ],
    githubUrl: "https://github.com/Venkatesh0408",
    demoUrl: "https://submersible-micro-robot.vercel.app/",
    demoLinks: {
      vercelUrl: "https://submersible-micro-robot.vercel.app/",
      renderUrl: "https://submersible-micro-robot.onrender.com",
      backendNote:
        "This project relies on backend processing. Vercel loads the UI rapidly without backend execution — use Render for full backend functionality (may take a moment to wake up)."
    },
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
    category: "Industrial Automation & Material Handling",
    track: "Robotics & Automation",
    tags: ["PLC Logic", "Metal / Non-Metal Sensors", "Actuator Sorting"],
    points: [
      "Designed a prototype to identify and segregate metal and non-metal objects.",
      "Used sensor input, PLC logic and actuator-based sorting concepts.",
      "Demonstrated industrial automation in a material-handling process."
    ],
    githubUrl: "https://github.com/Venkatesh0408",
    images: [
      { url: "/assets/temp.png", caption: "Sensor Input & Actuator Sorting Diagram" }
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
