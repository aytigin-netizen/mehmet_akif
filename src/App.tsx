import { useState } from "react";
import { AudioBatchView } from "./components/AudioBatchView";
import { ExportStudioView } from "./components/ExportStudioView";
import { FullScriptView } from "./components/FullScriptView";
import { HeaderBar, type StudioView } from "./components/HeaderBar";
import { SceneInspector } from "./components/SceneInspector";
import { SceneMonitor } from "./components/SceneMonitor";
import { SceneSidebar } from "./components/SceneSidebar";
import {
  DOCUMENTARY_META,
  INITIAL_SCENES,
  UNIFIED_SCENES,
} from "./data/initialScenes";
import type { DocumentaryScene } from "./types/documentary";
import { getVoiceStartOffset } from "./utils/canvasRenderer";

export type ScriptPreset = "unified" | "original";

function formatRangeClock(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function measureAudioDurationSec(dataUrl: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio(dataUrl);
    const timer = setTimeout(() => resolve(0), 2500);
    audio.addEventListener("loadedmetadata", () => {
      clearTimeout(timer);
      resolve(Number.isFinite(audio.duration) ? audio.duration : 0);
    });
    audio.addEventListener("error", () => {
      clearTimeout(timer);
      resolve(0);
    });
  });
}

function recalculateTimeline(list: DocumentaryScene[]): DocumentaryScene[] {
  let cursor = 0;
  return list.map((s) => {
    const dur = Math.max(10, s.endSec - s.startSec);
    const startSec = cursor;
    const endSec = cursor + dur;
    cursor = endSec;
    return {
      ...s,
      startSec,
      endSec,
      timeRange: `${formatRangeClock(startSec)}–${formatRangeClock(endSec)}`,
    };
  });
}

export default function App() {
  const [scriptPreset, setScriptPreset] = useState<ScriptPreset>("unified");
  const [scenes, setScenes] = useState<DocumentaryScene[]>(UNIFIED_SCENES);
  const [activeSceneId, setActiveSceneId] = useState<number>(1);
  const [activeView, setActiveView] = useState<StudioView>("studio");
  const [isFullPlaying, setIsFullPlaying] = useState<boolean>(false);

  const [ttsLoadingKey, setTtsLoadingKey] = useState<string | null>(null);
  const [ttsError, setTtsError] = useState<string | null>(null);

  const activeScene =
    scenes.find((s) => s.id === activeSceneId) ?? scenes[0];

  const handleSwitchPreset = (preset: ScriptPreset) => {
    if (preset === scriptPreset) return;
    setIsFullPlaying(false);
    setTtsError(null);
    setScriptPreset(preset);
    setScenes(preset === "unified" ? UNIFIED_SCENES : INITIAL_SCENES);
    setActiveSceneId(1);
  };

  const handleUpdateScene = (updated: DocumentaryScene) => {
    setScenes((prev) =>
      recalculateTimeline(
        prev.map((s) => (s.id === updated.id ? updated : s))
      )
    );
  };

  const handleGenerateTts = async (
    sceneId: number,
    mode: "narration" | "poem"
  ) => {
    const target = scenes.find((s) => s.id === sceneId);
    if (!target) return;

    const textToSpeak =
      mode === "poem" ? target.poemBreak ?? "" : target.narration;
    if (!textToSpeak.trim()) return;

    const loadingKey = `${sceneId}-${mode}`;
    setTtsLoadingKey(loadingKey);
    setTtsError(null);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSpeak,
          voiceName: target.voiceName,
          mode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Seslendirme oluşturulamadı.");
      }

      const audioDataUrl = `data:${data.mimeType || "audio/wav"};base64,${
        data.audioBase64
      }`;

      const measuredDuration = await measureAudioDurationSec(audioDataUrl);

      setScenes((prev) =>
        recalculateTimeline(
          prev.map((s) => {
            if (s.id !== sceneId) return s;
            const currentDur = Math.max(10, s.endSec - s.startSec);
            const voiceOffset = getVoiceStartOffset(s);

            if (mode === "poem") {
              const voiceDur =
                s.voiceAudioDurationSec ?? Math.max(10, currentDur - 18);
              const neededDur = Math.ceil(
                voiceOffset + voiceDur + 0.8 + (measuredDuration || 14) + 2
              );
              return {
                ...s,
                poemAudioUrl: audioDataUrl,
                poemAudioDurationSec: measuredDuration || undefined,
                endSec: s.startSec + Math.max(currentDur, neededDur),
              };
            }

            const tailPad = s.poemBreak
              ? (s.poemAudioDurationSec ?? 16) + 2.5
              : s.screenText
              ? 4
              : 2;
            const neededDur = Math.ceil(
              voiceOffset + (measuredDuration || currentDur) + tailPad
            );

            return {
              ...s,
              voiceAudioUrl: audioDataUrl,
              voiceAudioDurationSec: measuredDuration || undefined,
              endSec: s.startSec + Math.max(currentDur, neededDur),
              status: "seslendirildi",
            };
          })
        )
      );
    } catch (err) {
      setTtsError(
        err instanceof Error
          ? err.message
          : "Seslendirme sırasında bir hata oluştu."
      );
    } finally {
      setTtsLoadingKey(null);
    }
  };

  const handleToggleFullPlay = () => {
    if (isFullPlaying) {
      setIsFullPlaying(false);
    } else {
      setActiveView("studio");
      setActiveSceneId(scenes[0].id);
      setIsFullPlaying(true);
    }
  };

  const totalSec = scenes.reduce(
    (sum, s) => sum + Math.max(1, s.endSec - s.startSec),
    0
  );
  const totalMin = Math.floor(totalSec / 60);
  const totalRemSec = totalSec % 60;

  return (
    <div className="min-h-screen bg-[#F6F3EC] text-[#1C1917] flex flex-col">
      <HeaderBar
        activeView={activeView}
        onSelectView={setActiveView}
        isFullPlaying={isFullPlaying}
        onToggleFullPlay={handleToggleFullPlay}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-6 py-6">
        {activeView === "studio" && (
          <div className="space-y-6">
            {/* Editorial intro strip */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#DDD6C8] pb-4">
              <div>
                <h1 className="font-serif text-2xl md:text-3xl font-semibold text-[#1C1917] tracking-tight">
                  {DOCUMENTARY_META.title} — {DOCUMENTARY_META.subtitle}
                </h1>
                <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                  {DOCUMENTARY_META.format} · Toplam süre {totalMin} dakika {totalRemSec} saniye · Sahne sahne seslendirme, kurgu ve video hazırlama alanı
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div
                  role="group"
                  aria-label="Senaryo kurgusu seçimi"
                  className="inline-flex rounded-md border border-[#D6CEBE] bg-[#EFEAE0] p-0.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchPreset("unified")}
                    className={`rounded px-3 py-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      scriptPreset === "unified"
                        ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs font-semibold"
                        : "text-[#57534E] hover:text-[#1C1917]"
                    }`}
                  >
                    Yeni Birleştirilmiş Kurgu (7:05)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchPreset("original")}
                    className={`rounded px-3 py-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      scriptPreset === "original"
                        ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs font-semibold"
                        : "text-[#57534E] hover:text-[#1C1917]"
                    }`}
                  >
                    İlk Senaryo (7:25)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveView("export")}
                  className="text-xs font-semibold text-[#8C2D19] underline underline-offset-4 hover:text-[#732313] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Hazır MP4 Video Oluştur
                </button>
              </div>
            </div>

            {/* Studio Split Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4 xl:col-span-3">
                <SceneSidebar
                  scenes={scenes}
                  activeSceneId={activeScene.id}
                  onSelectScene={(id) => {
                    setIsFullPlaying(false);
                    setActiveSceneId(id);
                  }}
                />
              </div>

              <div className="lg:col-span-8 xl:col-span-9 space-y-6">
                <SceneMonitor
                  scenes={scenes}
                  activeScene={activeScene}
                  isFullPlaying={isFullPlaying}
                  onSelectScene={setActiveSceneId}
                  onStopFullPlay={() => setIsFullPlaying(false)}
                  onToggleSubtitles={(show) =>
                    handleUpdateScene({ ...activeScene, showSubtitles: show })
                  }
                />

                <SceneInspector
                  scene={activeScene}
                  onUpdateScene={handleUpdateScene}
                  onGenerateTts={handleGenerateTts}
                  ttsLoadingKey={ttsLoadingKey}
                  ttsError={ttsError}
                />
              </div>
            </div>
          </div>
        )}

        {activeView === "script" && (
          <FullScriptView
            scenes={scenes}
            onOpenSceneInStudio={(sceneId) => {
              setActiveSceneId(sceneId);
              setActiveView("studio");
            }}
          />
        )}

        {activeView === "audio" && (
          <AudioBatchView
            scenes={scenes}
            onGenerateTts={handleGenerateTts}
            ttsLoadingKey={ttsLoadingKey}
            ttsError={ttsError}
          />
        )}

        {activeView === "export" && (
          <ExportStudioView
            scenes={scenes}
            scriptPreset={scriptPreset}
            onSwitchPreset={handleSwitchPreset}
          />
        )}
      </main>

      <footer className="border-t border-[#DDD6C8] bg-[#EFEAE0]/60 px-6 py-4 text-xs text-[#78716C] print:hidden">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <span>
            Mehmet Âkif Ersoy Anma Etkinliği · 1873 – 1936 · Saygı ve minnetle
          </span>
          <span className="tabular-nums">
            7 Sahne · {String(totalMin).padStart(2, "0")}:{String(totalRemSec).padStart(2, "0")}{" "}
            {scriptPreset === "unified" ? "Birleştirilmiş Kurgu" : "İlk Ana Senaryo"}
          </span>
        </div>
      </footer>
    </div>
  );
}
