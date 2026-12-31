'use client';

import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  Home,
  Moon,
  Sparkles,
  Sun,
  Sunrise,
  User,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LightingMood, QualityLevel } from '@/types/sitcom';

interface ControlBarProps {
  mood: LightingMood;
  quality: QualityLevel;
  tourActive: boolean;
  muted: boolean;
  thirdPerson: boolean;
  isOnline: boolean;
  onCycleMood: () => void;
  onCycleQuality: () => void;
  onToggleTour: () => void;
  onPrevTour?: () => void;
  onNextTour?: () => void;
  onTogglePhoto: () => void;
  onToggleMute: () => void;
  onToggleThirdPerson: () => void;
  onOpenCustomizer: () => void;
  onOpenOnline: () => void;
  onOpenMap: () => void;
  onGoHub: () => void;
}

export function ControlBar({
  mood,
  quality,
  tourActive,
  muted,
  thirdPerson,
  isOnline,
  onCycleMood,
  onCycleQuality,
  onToggleTour,
  onPrevTour,
  onNextTour,
  onTogglePhoto,
  onToggleMute,
  onToggleThirdPerson,
  onOpenCustomizer,
  onOpenOnline,
  onOpenMap,
  onGoHub,
}: ControlBarProps) {
  const MoodIcon = mood === 'day' ? Sun : mood === 'golden' ? Sunrise : Moon;
  const moodLabel = mood === 'day' ? 'Day' : mood === 'golden' ? 'Golden' : 'Night';
  const qualLabel = quality === 'ultra' ? 'Ultra' : quality === 'high' ? 'High' : 'Perf';

  return (
    <div className="glass-panel control-bar">
      <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onGoHub(); }} title="Return to Stage 99 Lobby (H)">
        <Home size={14} />
        <span>Hub</span>
      </button>
      <button className="ctrl-btn active" onClick={(e) => { e.currentTarget.blur(); onOpenMap(); }} title="Stage Map (M / Tab)">
        <Compass size={14} />
        <span>Sets</span>
      </button>
      <div className="ctrl-sep" />
      <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onCycleMood(); }} title="Cycle Lighting Mood (L)">
        <MoodIcon size={14} />
        <span>{moodLabel}</span>
      </button>
      <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onCycleQuality(); }} title="Graphics Quality">
        <Sparkles size={14} />
        <span>{qualLabel}</span>
      </button>
      {tourActive && onPrevTour && (
        <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onPrevTour(); }} title="Previous Tour Stop ([)" aria-label="Previous Tour Stop">
          <ChevronLeft size={14} />
        </button>
      )}
      <button className={`ctrl-btn ${tourActive ? 'active' : ''}`} onClick={(e) => { e.currentTarget.blur(); onToggleTour(); }} title="Cinematic Auto-Tour (C)">
        <Video size={14} />
        <span>Tour</span>
      </button>
      {tourActive && onNextTour && (
        <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onNextTour(); }} title="Next Tour Stop (])" aria-label="Next Tour Stop">
          <ChevronRight size={14} />
        </button>
      )}
      <button className={`ctrl-btn ${thirdPerson ? 'active' : ''}`} onClick={(e) => { e.currentTarget.blur(); onToggleThirdPerson(); }} title="Toggle 3rd-Person Avatar (V)">
        <User size={14} />
        <span>{thirdPerson ? '3P' : '1P'}</span>
      </button>
      <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onOpenCustomizer(); }} title="Customize Blender Avatar">
        <span>Avatar</span>
      </button>
      <button className={`ctrl-btn ${isOnline ? 'online-active' : ''}`} onClick={(e) => { e.currentTarget.blur(); onOpenOnline(); }} title="Online Multiplayer">
        <Globe size={14} />
        <span>{isOnline ? 'Live' : 'Online'}</span>
      </button>
      <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onTogglePhoto(); }} title="Photo Mode (P)">
        <Camera size={14} />
        <span>Photo</span>
      </button>
      <button className="ctrl-btn" onClick={(e) => { e.currentTarget.blur(); onToggleMute(); }} title="Toggle Sound">
        {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
      </button>
    </div>
  );
}
