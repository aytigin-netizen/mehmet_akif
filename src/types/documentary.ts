export type ColorGrade = "sepia" | "bw" | "warm-cinema" | "natural";

export type KenBurnsMotion =
  | "slow-zoom-in"
  | "slow-zoom-out"
  | "pan-left"
  | "pan-right";

export type AmbientMode =
  | "wind-horizon"
  | "ney-solitude"
  | "strings-elegy"
  | "silent";

export type VoiceActor = "Charon" | "Fenrir" | "Kore" | "Puck" | "Zephyr";

export type SceneReadiness = "taslak" | "seslendirildi" | "hazir";

export interface PlateFocal {
  zoom: number;
  x: number;
  y: number;
}

export interface ScenePlate {
  id: string;
  src: string;
  caption: string;
  motion: KenBurnsMotion;
  focal?: PlateFocal;
  grade?: ColorGrade;
}

export interface TitleOverlay {
  heading: string;
  subheading?: string;
  footer?: string;
  position: "center" | "bottom-left";
  showAtSec: number;
  durationSec: number;
}

export interface DocumentaryScene {
  id: number;
  code: string;
  title: string;
  startSec: number;
  endSec: number;
  timeRange: string;
  visualDirection: string;
  narration: string;
  poemBreak?: string;
  screenText?: TitleOverlay;
  colorGrade: ColorGrade;
  ambientMode: AmbientMode;
  filmGrain: number;
  letterbox: boolean;
  showSubtitles: boolean;
  fadeFromBlackSec?: number;
  plates: ScenePlate[];
  voiceName: VoiceActor;
  voiceAudioUrl?: string;
  voiceAudioDurationSec?: number;
  poemAudioUrl?: string;
  poemAudioDurationSec?: number;
  directorNotes?: string;
  status: SceneReadiness;
}
