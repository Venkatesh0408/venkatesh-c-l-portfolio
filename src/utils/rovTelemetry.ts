export interface RovTelemetrySample {
  depthMeters: number;
  pressureBar: number;
  turbidityAdc: number;
  clarityStatus: 'Clear' | 'Moderate' | 'Turbid';
  powerWatts: number;
  rangeCm: number;
  obstacleAlert: boolean;
  pitchDeg: number;
  visibilityCm: number;
}

export interface RovPreset {
  id: string;
  label: string;
  depth: number;
  throttle: number;
  turbidity: number;
}

export const ROV_PRESETS: readonly RovPreset[] = [
  { id: 'tank', label: 'Tank Test (0.4m)', depth: 0.4, throttle: 42, turbidity: 210 },
  { id: 'trim', label: 'Deep Hover (8.5m)', depth: 8.5, throttle: 68, turbidity: 390 },
  { id: 'surge', label: 'Turbid Surge (4.2m)', depth: 4.2, throttle: 92, turbidity: 790 },
];

/**
 * Pure telemetry computation modeling hydrostatic pressure, LiPo power draw across
 * four R385 thrusters, ultrasonic 30cm obstacle flagging, and visibility degradation.
 */
export function computeRovTelemetrySample(
  targetDepth: number,
  throttlePct: number,
  turbidityAdc: number,
  phaseSec: number
): RovTelemetrySample {
  const depthMeters = Math.max(
    0.05,
    Math.min(12.5, targetDepth + Math.sin(phaseSec * 1.4) * 0.04)
  );
  // 1.013 bar surface + ~0.0981 bar/meter freshwater head
  const pressureBar = Number((1.013 + depthMeters * 0.0981).toFixed(3));
  const clampedAdc = Math.max(
    0,
    Math.min(1023, Math.round(turbidityAdc + Math.sin(phaseSec * 2.1) * 12))
  );
  const clarityStatus: RovTelemetrySample['clarityStatus'] =
    clampedAdc < 350 ? 'Clear' : clampedAdc < 650 ? 'Moderate' : 'Turbid';

  // Idle ESP8266 + ESP32-CAM (~3.2W) + four R385 thrusters driven via L298N
  const throttleFactor = Math.max(0, Math.min(1, throttlePct / 100));
  const powerWatts = Number((3.2 + Math.pow(throttleFactor, 1.35) * 28.5).toFixed(1));

  // Simulated ultrasonic sonar sweep oscillating cleanly near wall threshold under high throttle
  const baseRange = throttlePct > 82 ? 27 : 68 - throttleFactor * 26;
  const rangeCm = Math.max(12, Math.round(baseRange + Math.cos(phaseSec * 1.9) * 7));
  const obstacleAlert = rangeCm < 30;
  const pitchDeg = Number((-throttleFactor * 9.5 + Math.sin(phaseSec * 2.3) * 1.2).toFixed(1));
  const visibilityCm = Math.max(25, Math.round(115 - (clampedAdc / 1023) * 75));

  return {
    depthMeters: Number(depthMeters.toFixed(2)),
    pressureBar,
    turbidityAdc: clampedAdc,
    clarityStatus,
    powerWatts,
    rangeCm,
    obstacleAlert,
    pitchDeg,
    visibilityCm,
  };
}
