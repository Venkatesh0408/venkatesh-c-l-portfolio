import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, AlertTriangle, Compass, Gauge, Radio, Sliders } from 'lucide-react';
import { playSuccessChime, playUiTick } from '../../utils/soundEngine';
import {
  ROV_PRESETS,
  computeRovTelemetrySample,
  type RovPreset,
  type RovTelemetrySample,
} from '../../utils/rovTelemetry';

export type { RovTelemetrySample, RovPreset };
export { ROV_PRESETS, computeRovTelemetrySample };

export const RovTelemetrySim: React.FC = () => {
  const [targetDepth, setTargetDepth] = useState(0.4);
  const [throttle, setThrottle] = useState(42);
  const [turbidity, setTurbidity] = useState(210);
  const [activePreset, setActivePreset] = useState('tank');
  const [tickSec, setTickSec] = useState(0);
  const [history, setHistory] = useState<RovTelemetrySample[]>(() =>
    Array.from({ length: 24 }, (_, idx) => computeRovTelemetrySample(0.4, 42, 210, idx * 0.2))
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setTickSec((prev) => {
        const next = prev + 0.25;
        setHistory((prevHist) => [
          ...prevHist.slice(1),
          computeRovTelemetrySample(targetDepth, throttle, turbidity, next),
        ]);
        return next;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [targetDepth, throttle, turbidity]);

  const current = history[history.length - 1] ?? computeRovTelemetrySample(targetDepth, throttle, turbidity, tickSec);

  const applyPreset = (preset: RovPreset) => {
    playSuccessChime();
    setActivePreset(preset.id);
    setTargetDepth(preset.depth);
    setThrottle(preset.throttle);
    setTurbidity(preset.turbidity);
  };

  // Build SVG polylines for pressure (bar) & turbidity (ADC 0..1023)
  const { depthLine, turbidityLine } = useMemo(() => {
    const w = 260;
    const h = 68;
    const count = Math.max(2, history.length);
    const pPts = history
      .map((s, idx) => {
        const x = (idx / (count - 1)) * w;
        const normY = Math.min(1, Math.max(0, s.depthMeters / 12.5));
        const y = h - 6 - normY * (h - 14);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const tPts = history
      .map((s, idx) => {
        const x = (idx / (count - 1)) * w;
        const normY = Math.min(1, Math.max(0, s.turbidityAdc / 1023));
        const y = h - 6 - normY * (h - 14);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return { depthLine: pPts, turbidityLine: tPts };
  }, [history]);

  const spinDurationSec = throttle <= 0 ? 0 : Math.max(0.16, 1.4 - (throttle / 100) * 1.24);
  const lensHazeOpacity = Number((0.12 + (current.turbidityAdc / 1023) * 0.55).toFixed(2));

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.24 }}
      className="mt-5 p-4 sm:p-5 rounded-2xl bg-neutral-950/32 backdrop-blur-sm border border-neutral-700/80 space-y-4 font-mono"
      data-testid="rov-telemetry-sim"
    >
      {/* Header + Presets */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-800">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-white animate-pulse" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">
            Simulated ROV Telemetry HUD • Client Model
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {ROV_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer border ${
                activePreset === preset.id
                  ? 'bg-white text-black border-white'
                  : 'bg-neutral-900/40 text-neutral-300 border-neutral-700 hover:border-white hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Wireframe Submersible Schematic + Live Metrics & Waveforms */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Left: Wireframe ROV Schematic & Sliders */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative rounded-xl bg-black/40 border border-neutral-800 p-3 overflow-hidden">
            <div className="flex items-center justify-between text-[10px] text-neutral-400 mb-1.5">
              <span>HULL: 10 × 9 × 24 CM (PITCH {current.pitchDeg}°)</span>
              <span className={current.obstacleAlert ? 'text-red-400 font-bold' : 'text-neutral-400'}>
                {current.obstacleAlert ? 'SONAR < 30 CM ALERT' : 'SONAR CLEAR'}
              </span>
            </div>

            <svg
              viewBox="0 0 300 116"
              className="w-full h-28"
              role="img"
              aria-label="Submersible Micro Robot wireframe attitude and sonar schematic"
            >
              {/* Depth Grid Hairlines */}
              <line x1="0" y1="28" x2="300" y2="28" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />
              <line x1="0" y1="58" x2="300" y2="58" stroke="rgba(255,255,255,0.09)" strokeDasharray="3 4" />
              <line x1="0" y1="88" x2="300" y2="88" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 4" />

              {/* Tilted Submersible Chassis */}
              <g transform={`translate(112, 58) rotate(${current.pitchDeg})`}>
                {/* Ultrasonic Forward Sonar Cone */}
                <polygon
                  points="62,-4 152,-34 152,26"
                  fill={current.obstacleAlert ? 'rgba(239,35,60,0.22)' : 'rgba(255,255,255,0.04)'}
                  stroke={current.obstacleAlert ? 'rgba(239,68,68,0.85)' : 'rgba(255,255,255,0.22)'}
                  strokeWidth="1"
                  strokeDasharray="4 3"
                />

                {/* Underwater Turbidity Visibility Arc */}
                <circle
                  cx="56"
                  cy="0"
                  r={18 + (current.visibilityCm / 115) * 28}
                  fill="none"
                  stroke={`rgba(255,255,255,${lensHazeOpacity})`}
                  strokeWidth="1.2"
                  strokeDasharray="2 3"
                />

                {/* Cylindrical Waterproof Hull Frame */}
                <rect
                  x="-54"
                  y="-17"
                  width="108"
                  height="34"
                  rx="11"
                  fill="rgba(255,255,255,0.04)"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                {/* Top Vertical Thruster Pod + Mast */}
                <rect x="-12" y="-27" width="24" height="10" rx="2" fill="rgba(255,255,255,0.07)" stroke="#a3a3a3" strokeWidth="1" />
                {/* ESP32-CAM Front Dome */}
                <path d="M54,-11 A11,11 0 0,1 54,11" fill="rgba(255,255,255,0.14)" stroke="#ffffff" strokeWidth="1.4" />
                <circle cx="57" cy="0" r="3" fill="#ffffff" />

                {/* Internal Node Markers */}
                <rect x="-32" y="-7" width="22" height="14" rx="2" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
                <text x="-21" y="2.5" fontSize="6" fill="#d4d4d4" textAnchor="middle">LiPo</text>
                <rect x="-4" y="-7" width="28" height="14" rx="2" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="0.9" />
                <text x="10" y="2.5" fontSize="6" fill="#ffffff" textAnchor="middle">ESP8266</text>

                {/* Animated Rear R385 Propeller Fin */}
                <line x1="-62" y1="0" x2="-54" y2="0" stroke="#ffffff" strokeWidth="1.5" />
                <rect x="-65" y="-12" width="3" height="24" rx="1.5" fill="#ffffff">
                  {throttle > 0 && (
                    <animateTransform
                      attributeName="transform"
                      type="scale"
                      values="1 1;1 0.25;1 1"
                      dur={`${spinDurationSec}s`}
                      repeatCount="indefinite"
                    />
                  )}
                </rect>
              </g>
            </svg>
          </div>

          {/* Sliders */}
          <div className="space-y-2.5 text-[11px]">
            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-300">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3 h-3 text-white" />
                  <span>Target Immersion Depth</span>
                </span>
                <span className="text-white font-bold">{targetDepth.toFixed(1)} m</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={12}
                step={0.1}
                value={targetDepth}
                onChange={(e) => {
                  setActivePreset('custom');
                  setTargetDepth(Number(e.target.value));
                  playUiTick();
                }}
                aria-label="Target Immersion Depth"
                className="w-full accent-white cursor-pointer h-1.5 bg-neutral-800 rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-300">
                <span className="flex items-center gap-1.5">
                  <Gauge className="w-3 h-3 text-white" />
                  <span>4× R385 Thruster Throttle</span>
                </span>
                <span className="text-white font-bold">{throttle}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={2}
                value={throttle}
                onChange={(e) => {
                  setActivePreset('custom');
                  setThrottle(Number(e.target.value));
                  playUiTick();
                }}
                aria-label="Thruster Throttle"
                className="w-full accent-white cursor-pointer h-1.5 bg-neutral-800 rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-neutral-300">
                <span className="flex items-center gap-1.5">
                  <Compass className="w-3 h-3 text-white" />
                  <span>Water Turbidity (0–1023 ADC)</span>
                </span>
                <span className="text-white font-bold">{turbidity} ADC</span>
              </div>
              <input
                type="range"
                min={50}
                max={960}
                step={10}
                value={turbidity}
                onChange={(e) => {
                  setActivePreset('custom');
                  setTurbidity(Number(e.target.value));
                  playUiTick();
                }}
                aria-label="Water Turbidity Level"
                className="w-full accent-white cursor-pointer h-1.5 bg-neutral-800 rounded-lg"
              />
            </label>
          </div>
        </div>

        {/* Right: Numeric Readouts + Scrolling Monochrome Waveforms */}
        <div className="lg:col-span-6 space-y-3">
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-xl bg-neutral-900/35 border border-neutral-800">
              <span className="text-[10px] text-neutral-400 uppercase block">Hydrostatic Pressure</span>
              <span className="text-base font-black text-white">{current.pressureBar.toFixed(3)} bar</span>
              <span className="text-[10px] text-neutral-400 block">Depth: {current.depthMeters} m</span>
            </div>

            <div className="p-2.5 rounded-xl bg-neutral-900/35 border border-neutral-800">
              <span className="text-[10px] text-neutral-400 uppercase block">Turbidity / Optics</span>
              <span className="text-base font-black text-white">
                {current.turbidityAdc} <span className="text-xs font-normal text-neutral-300">({current.clarityStatus})</span>
              </span>
              <span className="text-[10px] text-neutral-400 block">Cam Vis ~ {current.visibilityCm} cm</span>
            </div>

            <div className="p-2.5 rounded-xl bg-neutral-900/35 border border-neutral-800">
              <span className="text-[10px] text-neutral-400 uppercase block">11.1V LiPo Load</span>
              <span className="text-base font-black text-white">{current.powerWatts} W</span>
              <span className="text-[10px] text-neutral-400 block">LM2596 5V Rail Nominal</span>
            </div>

            <div className="p-2.5 rounded-xl bg-neutral-900/35 border border-neutral-800">
              <span className="text-[10px] text-neutral-400 uppercase block">Ultrasonic Clearance</span>
              <span className="text-base font-black text-white flex items-center gap-1.5">
                <span>{current.rangeCm} cm</span>
                {current.obstacleAlert && <AlertTriangle className="w-3.5 h-3.5 text-white shrink-0" />}
              </span>
              <span className="text-[10px] text-neutral-400 block">Threshold: 30 cm</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-black/40 border border-neutral-800 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] text-neutral-400">
              <span className="flex items-center gap-1.5 text-white font-semibold">
                <Activity className="w-3 h-3" />
                <span>LIVE SENSOR WAVEFORM</span>
              </span>
              <span>SOLID: DEPTH • DASHED: TURBIDITY</span>
            </div>
            <svg viewBox="0 0 260 68" className="w-full h-16" aria-label="Simulated depth and turbidity telemetry waveform">
              <line x1="0" y1="34" x2="260" y2="34" stroke="rgba(255,255,255,0.08)" />
              <polyline fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.3" strokeDasharray="4 3" points={turbidityLine} />
              <polyline fill="none" stroke="#ffffff" strokeWidth="1.8" points={depthLine} />
            </svg>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
