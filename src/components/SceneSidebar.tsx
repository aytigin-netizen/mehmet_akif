import type { DocumentaryScene } from "../types/documentary";

interface SceneSidebarProps {
  scenes: DocumentaryScene[];
  activeSceneId: number;
  onSelectScene: (id: number) => void;
}

export function SceneSidebar({
  scenes,
  activeSceneId,
  onSelectScene,
}: SceneSidebarProps) {
  const voicedCount = scenes.filter((s) => Boolean(s.voiceAudioUrl)).length;
  const totalSec = scenes.reduce((sum, s) => sum + Math.max(1, s.endSec - s.startSec), 0);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;

  return (
    <aside className="flex flex-col border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg overflow-hidden">
      <div className="border-b border-[#E6E0D4] px-5 py-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
            Sahne Akışı
          </h2>
          <span className="font-mono text-xs text-[#57534E] tabular-nums">
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </span>
        </div>
        <p className="mt-1 text-xs text-[#78716C] tabular-nums">
          7 sahne · {voicedCount}/7 seslendirildi
        </p>
        <div className="mt-3 h-1 w-full bg-[#EBE5D9] overflow-hidden">
          <div
            className="h-full bg-[#8C2D19] transition-all duration-300"
            style={{ width: `${Math.round((voicedCount / scenes.length) * 100)}%` }}
          />
        </div>
      </div>

      <div className="divide-y divide-[#EDE8DE]">
        {scenes.map((scene) => {
          const isActive = scene.id === activeSceneId;
          const duration = Math.max(1, scene.endSec - scene.startSec);
          const readinessLabel = scene.voiceAudioUrl
            ? "Ses hazır"
            : "Ses bekleniyor";

          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onSelectScene(scene.id)}
              className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#8C2D19] ${
                isActive
                  ? "bg-[#EFEAE0]"
                  : "bg-transparent hover:bg-[#F5F1E9]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`text-xs font-medium tabular-nums ${
                    isActive ? "text-[#8C2D19]" : "text-[#78716C]"
                  }`}
                >
                  {scene.code} · {scene.timeRange}
                </span>
                <span className="font-mono text-[11px] text-[#78716C] tabular-nums">
                  {duration} sn
                </span>
              </div>
              <div className="mt-1 font-serif text-[17px] font-semibold leading-snug text-[#1C1917]">
                {scene.title}
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-[#78716C]">
                <span>{scene.plates.length} görsel</span>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    scene.voiceAudioUrl ? "text-[#14532D] font-medium" : "text-[#78716C]"
                  }
                >
                  {readinessLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
