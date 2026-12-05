import { Download, Loader2, Mic } from "lucide-react";
import { useState } from "react";
import type { DocumentaryScene } from "../types/documentary";

interface AudioBatchViewProps {
  scenes: DocumentaryScene[];
  onGenerateTts: (
    sceneId: number,
    mode: "narration" | "poem"
  ) => Promise<void>;
  ttsLoadingKey: string | null;
  ttsError: string | null;
}

export function AudioBatchView({
  scenes,
  onGenerateTts,
  ttsLoadingKey,
  ttsError,
}: AudioBatchViewProps) {
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchCurrentLabel, setBatchCurrentLabel] = useState<string | null>(null);

  const missingCount = scenes.filter((s) => !s.voiceAudioUrl).length;

  const handleGenerateAllMissing = async () => {
    setBatchRunning(true);
    try {
      for (const scene of scenes) {
        if (!scene.voiceAudioUrl) {
          setBatchCurrentLabel(`${scene.code} — ${scene.title}`);
          await onGenerateTts(scene.id, "narration");
        }
        if (scene.poemBreak && !scene.poemAudioUrl) {
          setBatchCurrentLabel(`${scene.code} — İstiklâl Marşı Kıtası`);
          await onGenerateTts(scene.id, "poem");
        }
      }
    } finally {
      setBatchRunning(false);
      setBatchCurrentLabel(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1060px] py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg px-6 py-5">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#1C1917]">
            Belgesel Seslendirme Merkezi
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Tüm sahneler için Türkçe belgesel seslendirmelerini tek tek veya sırayla oluşturun ve WAV olarak indirin.
          </p>
        </div>

        <button
          type="button"
          disabled={batchRunning || missingCount === 0}
          onClick={handleGenerateAllMissing}
          className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8C2D19] px-5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#732313] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {batchRunning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>Üretiliyor: {batchCurrentLabel}</span>
            </>
          ) : (
            <>
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {missingCount > 0
                  ? `Eksik Sahneleri Seslendir (${missingCount})`
                  : "Tüm Sahneler Seslendirildi"}
              </span>
            </>
          )}
        </button>
      </div>

      {ttsError && (
        <div
          role="alert"
          className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
        >
          {ttsError}
        </div>
      )}

      <div className="divide-y divide-[#E6E0D4] border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg">
        {scenes.map((scene) => {
          const isLoading = ttsLoadingKey === `${scene.id}-narration`;
          return (
            <div
              key={scene.id}
              className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-6 py-5"
            >
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#78716C] tabular-nums">
                  <span className="font-medium text-[#8C2D19]">{scene.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{scene.timeRange}</span>
                  <span aria-hidden="true">·</span>
                  <span>Ses: {scene.voiceName}</span>
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
                  {scene.title}
                </h2>
                <p className="text-xs text-[#57534E] line-clamp-2 max-w-2xl">
                  {scene.narration}
                </p>

                {scene.voiceAudioUrl && (
                  <div className="pt-2 max-w-md">
                    <audio controls src={scene.voiceAudioUrl} className="w-full h-9" />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={isLoading || batchRunning}
                  onClick={() => onGenerateTts(scene.id, "narration")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#8C2D19] bg-[#FCFBF8] px-3.5 text-xs font-semibold text-[#8C2D19] hover:bg-[#8C2D19] hover:text-[#FCFBF8] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {scene.voiceAudioUrl ? "Yeniden Seslendir" : "Seslendir"}
                  </span>
                </button>

                {scene.voiceAudioUrl && (
                  <a
                    href={scene.voiceAudioUrl}
                    download={`mehmet-akif-sahne-${scene.id}.wav`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#F6F3EC] px-3.5 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WAV</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
