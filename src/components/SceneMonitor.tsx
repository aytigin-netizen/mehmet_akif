import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DocumentaryScene } from "../types/documentary";
import { type AmbientGraph, startAmbientSoundscape } from "../utils/audioEngine";
import {
  buildSubtitleCues,
  getPoemStartOffset,
  getVoiceStartOffset,
  renderSceneFrame,
} from "../utils/canvasRenderer";

interface SceneMonitorProps {
  scenes: DocumentaryScene[];
  activeScene: DocumentaryScene;
  isFullPlaying: boolean;
  onSelectScene: (id: number) => void;
  onStopFullPlay: () => void;
  onToggleSubtitles: (show: boolean) => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function SceneMonitor({
  scenes,
  activeScene,
  isFullPlaying,
  onSelectScene,
  onStopFullPlay,
  onToggleSubtitles,
}: SceneMonitorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const [imagesVersion, setImagesVersion] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [localTimeSec, setLocalTimeSec] = useState(0);
  const localTimeRef = useRef(0);
  const prevSceneIdRef = useRef(activeScene.id);
  const [isMuted, setIsMuted] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const ambientRef = useRef<AmbientGraph | null>(null);
  const voiceAudioElRef = useRef<HTMLAudioElement | null>(null);
  const poemAudioElRef = useRef<HTMLAudioElement | null>(null);

  const sceneDuration = Math.max(1, activeScene.endSec - activeScene.startSec);
  const cues = useMemo(() => buildSubtitleCues(activeScene), [activeScene]);

  // Preload plate images whenever plates change
  useEffect(() => {
    let cancelled = false;
    activeScene.plates.forEach((plate) => {
      if (loadedImagesRef.current.has(plate.src)) return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!cancelled) {
          loadedImagesRef.current.set(plate.src, img);
          setImagesVersion((v) => v + 1);
        }
      };
      img.src = plate.src;
    });
    return () => {
      cancelled = true;
    };
  }, [activeScene.plates]);

  // Sync external full-play trigger
  useEffect(() => {
    if (isFullPlaying) {
      localTimeRef.current = 0;
      setLocalTimeSec(0);
      setIsPlaying(true);
    }
  }, [isFullPlaying]);

  // Reset local clock when switching scenes
  useEffect(() => {
    if (prevSceneIdRef.current !== activeScene.id) {
      prevSceneIdRef.current = activeScene.id;
      localTimeRef.current = 0;
      setLocalTimeSec(0);
    }
  }, [activeScene.id]);

  // Render static frame when paused or scrubbed
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    renderSceneFrame(
      ctx,
      canvas.width,
      canvas.height,
      activeScene,
      localTimeSec,
      loadedImagesRef.current,
      cues
    );
  }, [activeScene, localTimeSec, cues, imagesVersion]);

  const stopAllAudio = () => {
    ambientRef.current?.stop();
    ambientRef.current = null;
    if (voiceAudioElRef.current) {
      voiceAudioElRef.current.pause();
      voiceAudioElRef.current.src = "";
      voiceAudioElRef.current = null;
    }
    if (poemAudioElRef.current) {
      poemAudioElRef.current.pause();
      poemAudioElRef.current.src = "";
      poemAudioElRef.current = null;
    }
  };

  // Master audio-locked playback loop
  useEffect(() => {
    if (!isPlaying) {
      stopAllAudio();
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let lastPerf = performance.now();
    let currentLocal =
      localTimeRef.current >= sceneDuration - 0.1 ? 0 : localTimeRef.current;

    const voiceOffset = getVoiceStartOffset(activeScene);
    const poemOffset = getPoemStartOffset(activeScene);
    const hasVoice = Boolean(activeScene.voiceAudioUrl);
    const hasPoem = Boolean(activeScene.poemAudioUrl);

    let voiceStarted = false;
    let voiceEnded = !hasVoice;
    let poemStarted = false;
    let poemEnded = !hasPoem;

    // Prepare audio elements up front so metadata loads immediately
    let voiceEl: HTMLAudioElement | null = null;
    let poemEl: HTMLAudioElement | null = null;

    if (!isMuted) {
      if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
        audioCtxRef.current = new AudioContext();
      }
      const actx = audioCtxRef.current;
      if (actx.state === "suspended") {
        void actx.resume();
      }

      ambientRef.current = startAmbientSoundscape(
        actx,
        actx.destination,
        activeScene.ambientMode,
        hasVoice ? 0.08 : 0.2
      );

      if (activeScene.voiceAudioUrl) {
        voiceEl = new Audio(activeScene.voiceAudioUrl);
        voiceEl.preload = "auto";
        voiceAudioElRef.current = voiceEl;
        voiceEl.addEventListener("ended", () => {
          voiceEnded = true;
        });

        const voiceDur = activeScene.voiceAudioDurationSec ?? sceneDuration;
        if (currentLocal >= voiceOffset + voiceDur) {
          voiceStarted = true;
          voiceEnded = true;
        }
      }

      if (activeScene.poemAudioUrl) {
        poemEl = new Audio(activeScene.poemAudioUrl);
        poemEl.preload = "auto";
        poemAudioElRef.current = poemEl;
        poemEl.addEventListener("ended", () => {
          poemEnded = true;
        });

        const poemDur = activeScene.poemAudioDurationSec ?? 16;
        if (currentLocal >= poemOffset + poemDur) {
          poemStarted = true;
          poemEnded = true;
        }
      }
    }

    const startAudioAt = (el: HTMLAudioElement, offsetSec: number) => {
      const seekAndPlay = () => {
        if (cancelled) return;
        const safeOffset = Math.max(
          0,
          Math.min(offsetSec, Math.max(0, (el.duration || 999) - 0.1))
        );
        if (safeOffset > 0.05) {
          el.currentTime = safeOffset;
        }
        void el.play().catch(() => {});
      };

      if (el.readyState >= 1) {
        seekAndPlay();
      } else {
        el.addEventListener("loadedmetadata", seekAndPlay, { once: true });
      }
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      // Trigger voiceover at exact voiceOffset
      if (voiceEl && !voiceStarted && !voiceEnded && currentLocal >= voiceOffset) {
        voiceStarted = true;
        startAudioAt(voiceEl, currentLocal - voiceOffset);
      }

      // Trigger poem recitation at exact poemOffset
      if (
        poemEl &&
        voiceEnded &&
        !poemStarted &&
        !poemEnded &&
        currentLocal >= poemOffset
      ) {
        poemStarted = true;
        startAudioAt(poemEl, currentLocal - poemOffset);
      }

      // Lock visual clock directly to active HTMLAudioElement so subtitles & frames never drift
      if (voiceEl && voiceStarted && !voiceEnded && !voiceEl.paused) {
        currentLocal = voiceOffset + voiceEl.currentTime;
      } else if (poemEl && poemStarted && !poemEnded && !poemEl.paused) {
        currentLocal = poemOffset + poemEl.currentTime;
      } else {
        currentLocal += dt;
      }

      localTimeRef.current = currentLocal;

      if (currentLocal >= sceneDuration) {
        localTimeRef.current = sceneDuration;
        setLocalTimeSec(sceneDuration);
        if (isFullPlaying) {
          const idx = scenes.findIndex((s) => s.id === activeScene.id);
          if (idx >= 0 && idx < scenes.length - 1) {
            localTimeRef.current = 0;
            onSelectScene(scenes[idx + 1].id);
            return;
          } else {
            setIsPlaying(false);
            onStopFullPlay();
            return;
          }
        } else {
          setIsPlaying(false);
          return;
        }
      }

      setLocalTimeSec(currentLocal);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) {
        renderSceneFrame(
          ctx,
          canvas.width,
          canvas.height,
          activeScene,
          currentLocal,
          loadedImagesRef.current,
          cues
        );
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      stopAllAudio();
    };
  }, [isPlaying, activeScene.id, isMuted, sceneDuration]);

  const currentIdx = scenes.findIndex((s) => s.id === activeScene.id);
  const hasPrev = currentIdx > 0;
  const hasNext = currentIdx >= 0 && currentIdx < scenes.length - 1;

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (isFullPlaying) onStopFullPlay();
    } else {
      if (localTimeRef.current >= sceneDuration - 0.1) {
        localTimeRef.current = 0;
        setLocalTimeSec(0);
      }
      setIsPlaying(true);
    }
  };

  const handleScrub = (val: number) => {
    setIsPlaying(false);
    if (isFullPlaying) onStopFullPlay();
    localTimeRef.current = val;
    setLocalTimeSec(val);
  };

  const totalDocumentarySec = scenes.reduce(
    (sum, s) => sum + Math.max(1, s.endSec - s.startSec),
    0
  );
  const globalElapsed =
    scenes
      .slice(0, Math.max(0, currentIdx))
      .reduce((sum, s) => sum + Math.max(1, s.endSec - s.startSec), 0) +
    localTimeSec;

  return (
    <section
      aria-label="Sahne önizleme monitörü"
      className="border border-[#DDD6C8] bg-[#161412] rounded-lg overflow-hidden"
    >
      {/* Top screening caption bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2B2622] px-5 py-3 text-xs text-[#D6CEBE]">
        <div className="flex items-center gap-2.5">
          <span className="font-medium text-[#F7F3EA]">{activeScene.code}</span>
          <span aria-hidden="true" className="text-[#78716C]">·</span>
          <span>{activeScene.title}</span>
          <span aria-hidden="true" className="text-[#78716C]">·</span>
          <span className="font-mono text-[#A8A29E] tabular-nums">
            {activeScene.timeRange}
          </span>
        </div>
        <div className="font-mono text-[11px] text-[#A8A29E] tabular-nums">
          Toplam Akış: {formatClock(globalElapsed)} / {formatClock(totalDocumentarySec)}
        </div>
      </div>

      {/* 16:9 Canvas */}
      <div className="relative aspect-video w-full bg-[#0C0A09]">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          className="h-full w-full object-contain block"
        />
      </div>

      {/* Transport & Scrubber */}
      <div className="border-t border-[#2B2622] bg-[#1C1917] px-5 py-3.5 text-[#F7F3EA]">
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-[#D6CEBE] tabular-nums w-12">
            {formatClock(localTimeSec)}
          </span>
          <input
            type="range"
            min={0}
            max={sceneDuration}
            step={0.1}
            value={localTimeSec}
            onChange={(e) => handleScrub(Number(e.target.value))}
            aria-label="Sahne zaman çubuğu"
            className="h-1.5 flex-1 cursor-pointer accent-[#8C2D19] bg-[#3A342E] rounded-sm"
          />
          <span className="font-mono text-xs text-[#A8A29E] tabular-nums w-12 text-right">
            {formatClock(sceneDuration)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => {
                setIsPlaying(false);
                localTimeRef.current = 0;
                if (hasPrev) onSelectScene(scenes[currentIdx - 1].id);
              }}
              aria-label="Önceki sahne"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#3A342E] text-[#E7E5E4] hover:bg-[#292524] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#8C2D19] px-4 text-xs font-semibold text-[#FCFBF8] hover:bg-[#A1351E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Duraklat</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Sahneyi Oynat</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                localTimeRef.current = 0;
                setLocalTimeSec(0);
              }}
              aria-label="Sahneyi başa sar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#3A342E] text-[#E7E5E4] hover:bg-[#292524] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => {
                setIsPlaying(false);
                localTimeRef.current = 0;
                if (hasNext) onSelectScene(scenes[currentIdx + 1].id);
              }}
              aria-label="Sonraki sahne"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#3A342E] text-[#E7E5E4] hover:bg-[#292524] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleSubtitles(!activeScene.showSubtitles)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeScene.showSubtitles
                  ? "border-[#8A6220] bg-[#2C2419] text-[#F3E5C2]"
                  : "border-[#3A342E] text-[#A8A29E] hover:text-[#F7F3EA]"
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Altyazı</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              aria-label={isMuted ? "Sesi aç" : "Sesi kapat"}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#3A342E] px-3 text-xs font-medium text-[#D6CEBE] hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isMuted ? "Sessiz" : "Ses Açık"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
