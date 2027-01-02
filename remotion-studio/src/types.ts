export type MascotEmotion = 'surprised' | 'thinking' | 'genius' | 'working' | 'happy' | 'excited' | 'wink';

export interface TimedVoiceLine {
  id: string;
  scene: string;
  emotion: MascotEmotion;
  text: string;
  subtitle: string;
  audioSrc: string;
  startS: number;
  durationS: number;
  endS: number;
  startFrame: number;
  durationInFrames: number;
}

export interface VoiceManifest {
  slug: string;
  speaker: string;
  fps: number;
  totalDurationS: number;
  totalFrames: number;
  lines: TimedVoiceLine[];
}

export interface EpisodeProps {
  showSafeZone?: boolean;
}
