export interface SkillCategoryGroup {
  category: string;
  items: string[];
}

export const skillsResumeData: SkillCategoryGroup[] = [
  {
    category: "Embedded & Electronics",
    items: [
      "ESP8266",
      "ESP32-CAM",
      "Arduino platforms",
      "Sensor interfacing",
      "Turbidity sensing",
      "Basic motor-control hardware",
      "Electronics prototyping"
    ]
  },
  {
    category: "PLC Hardware & Automation",
    items: [
      "PLC Hardware & I/O Wiring",
      "PLC Programming (Ladder Logic)",
      "Timers, Counters & Interlocks",
      "Industrial Sensor & Actuator Interface",
      "Electrical Control Panels & Relay Logic",
      "Industrial automation",
      "Pneumatics and electro-pneumatics"
    ]
  },
  {
    category: "Design & Fabrication",
    items: [
      "Solid Edge",
      "CAD modelling concepts",
      "3D-printing concepts and prototyping"
    ]
  },
  {
    category: "Project Tools / Platforms",
    items: [
      "Arduino IDE",
      "GitHub",
      "Vercel",
      "Render",
      "Flask",
      "React",
      "OpenCV (project-level exposure)"
    ]
  }
];
