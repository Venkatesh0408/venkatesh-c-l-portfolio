import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Terminal,
  Search,
  ArrowRight,
  FileText,
  Eye,
  Copy,
  Radio,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Bot,
  X,
} from 'lucide-react';
import { PORTFOLIO_SECTIONS } from '../../utils/portfolioHelpers';
import { profileData } from '../../data/profile';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { playPaletteToggle, playSuccessChime, playUiTick } from '../../utils/soundEngine';

export interface CommandPaletteAction {
  id: string;
  group: 'Navigation' | 'Engineering & Documents' | 'Controls';
  label: string;
  hint?: string;
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (sectionId: string) => void;
  onViewResume: () => void;
  onOpenProjectReport: () => void;
  onLaunchRovSim: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  robotCalmMode: boolean;
  onToggleRobotCalm: () => void;
  onTriggerRobotDrop?: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onViewResume,
  onOpenProjectReport,
  onLaunchRovSim,
  soundEnabled,
  onToggleSound,
  robotCalmMode,
  onToggleRobotCalm,
  onTriggerRobotDrop,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useModalAccessibility(isOpen, onClose);

  useEffect(() => {
    playPaletteToggle(isOpen);
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setStatusFeedback(null);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const commands: CommandPaletteAction[] = useMemo(() => {
    const copyText = async (text: string, label: string) => {
      try {
        await navigator.clipboard.writeText(text);
        playSuccessChime();
        setStatusFeedback(`Copied ${label} to clipboard.`);
        window.setTimeout(() => onClose(), 550);
      } catch {
        setStatusFeedback(`Copy unavailable — ${text}`);
      }
    };

    const navItems: CommandPaletteAction[] = PORTFOLIO_SECTIONS.map((sec) => ({
      id: `nav-${sec.id}`,
      group: 'Navigation',
      label: `Jump to ${sec.label}`,
      hint: `Section ${sec.code}`,
      keywords: `${sec.label} ${sec.id} ${sec.code} section navigate`,
      icon: <ArrowRight className="w-3.5 h-3.5 text-neutral-300" />,
      run: () => {
        playUiTick();
        onNavigate(sec.id);
        onClose();
      },
    }));

    const engineeringItems: CommandPaletteAction[] = [
      {
        id: 'act-rov-sim',
        group: 'Engineering & Documents',
        label: 'Launch Submersible Micro Robot — ROV Telemetry Sim',
        hint: 'Interactive HUD',
        keywords: 'sim simulator rov telemetry submersible depth sonar thruster',
        icon: <Radio className="w-3.5 h-3.5 text-white" />,
        run: () => {
          playSuccessChime();
          onLaunchRovSim();
          onClose();
        },
      },
      {
        id: 'act-resume',
        group: 'Engineering & Documents',
        label: 'View Resume PDF (Venkatesh C L)',
        hint: 'PDF Modal',
        keywords: 'resume cv pdf download view',
        icon: <Eye className="w-3.5 h-3.5 text-white" />,
        run: () => {
          playUiTick();
          onViewResume();
          onClose();
        },
      },
      {
        id: 'act-report',
        group: 'Engineering & Documents',
        label: 'Open Submersible Micro Robot — Official B.E. Project Report',
        hint: '87-Page PDF',
        keywords: 'project report pdf submersible robot rrce vtu',
        icon: <FileText className="w-3.5 h-3.5 text-white" />,
        run: () => {
          playUiTick();
          onOpenProjectReport();
          onClose();
        },
      },
      {
        id: 'act-copy-email',
        group: 'Engineering & Documents',
        label: `Copy Email Address (${profileData.email})`,
        hint: 'Clipboard',
        keywords: 'email copy mail contact gmail',
        icon: <Copy className="w-3.5 h-3.5 text-neutral-300" />,
        run: () => {
          void copyText(profileData.email, 'email');
        },
      },
      {
        id: 'act-copy-phone',
        group: 'Engineering & Documents',
        label: `Copy Phone Number (${profileData.phone})`,
        hint: 'Clipboard',
        keywords: 'phone call whatsapp mobile copy',
        icon: <Copy className="w-3.5 h-3.5 text-neutral-300" />,
        run: () => {
          void copyText(profileData.phone, 'phone number');
        },
      },
    ];

    const controlItems: CommandPaletteAction[] = [
      {
        id: 'ctrl-drop',
        group: 'Controls',
        label: 'Drop & Spin Mini Humanoid Robot',
        hint: 'Key R',
        keywords: 'robot humanoid drop drag spin angry walk climb wall',
        icon: <Bot className="w-3.5 h-3.5 text-sky-400" />,
        run: () => {
          playSuccessChime();
          onTriggerRobotDrop?.();
          onClose();
        },
      },
      {
        id: 'ctrl-calm',
        group: 'Controls',
        label: robotCalmMode
          ? 'Resume Mini Robot Patrol & Wall Climb'
          : 'Enable Calm Pose Mode (Pause Mini Robot)',
        hint: robotCalmMode ? 'Paused' : 'Active',
        keywords: 'robot calm pause freeze background motion',
        icon: robotCalmMode ? (
          <Play className="w-3.5 h-3.5 text-white" />
        ) : (
          <Pause className="w-3.5 h-3.5 text-white" />
        ),
        run: () => {
          playUiTick();
          onToggleRobotCalm();
          onClose();
        },
      },
      {
        id: 'ctrl-sound',
        group: 'Controls',
        label: soundEnabled ? 'Mute Monochrome Synth SFX' : 'Enable Monochrome Synth SFX (Opt-In Audio)',
        hint: soundEnabled ? 'On' : 'Muted',
        keywords: 'sound audio sfx mute unmute synth',
        icon: soundEnabled ? <VolumeX className="w-3.5 h-3.5 text-white" /> : <Volume2 className="w-3.5 h-3.5 text-white" />,
        run: () => {
          onToggleSound();
        },
      },
    ];

    return [...engineeringItems, ...controlItems, ...navItems];
  }, [
    robotCalmMode,
    onClose,
    onLaunchRovSim,
    onNavigate,
    onOpenProjectReport,
    onToggleRobotCalm,
    onToggleSound,
    onTriggerRobotDrop,
    onViewResume,
    soundEnabled,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q) ||
        (c.hint?.toLowerCase().includes(q) ?? false)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((idx) => (filtered.length > 0 ? (idx + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((idx) =>
        filtered.length > 0 ? (idx - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].run();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="command-palette-title"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-[12vh] px-4"
      data-testid="command-palette-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-neutral-950/92 border border-red-900/50 shadow-[0_0_50px_rgba(239,35,68,0.18)] overflow-hidden font-mono"
      >
        {/* Top Command Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-800">
          <Terminal className="w-4 h-4 text-white shrink-0" />
          <label htmlFor="cmd-palette-input" id="command-palette-title" className="sr-only">
            Engineer Command Palette
          </label>
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-neutral-500 mr-2 shrink-0" />
            <input
              ref={inputRef}
              id="cmd-palette-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a command: robot, drop, sim, report, resume, calm..."
              className="w-full bg-transparent text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-white hover:border-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {statusFeedback && (
          <div className="px-4 py-2 bg-neutral-900 border-b border-neutral-800 text-xs text-white font-bold">
            {statusFeedback}
          </div>
        )}

        {/* Filtered Command List */}
        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-neutral-400">
              No matching commands found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.run}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-black'
                      : 'text-neutral-200 hover:bg-neutral-900/70'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={isSelected ? 'text-black' : ''}>{item.icon}</span>
                    <span className="text-xs font-bold truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.hint && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded border ${
                          isSelected
                            ? 'bg-black text-white border-black'
                            : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                        }`}
                      >
                        {item.hint}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Key Hints */}
        <div className="px-4 py-2.5 border-t border-neutral-800 bg-black/50 flex items-center justify-between text-[10px] text-neutral-500">
          <span>↑↓ Navigate • Enter Run • Esc Close</span>
          <span>Ctrl+K Palette • J/K Sections • Drag Bot / Key R: Drop</span>
        </div>
      </div>
    </div>
  );
};
