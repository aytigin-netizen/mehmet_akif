import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  ImagePlus,
  Loader2,
  Mic,
  Trash2,
  Wand2,
} from "lucide-react";
import { useState } from "react";
import type {
  AmbientMode,
  ColorGrade,
  DocumentaryScene,
  KenBurnsMotion,
  ScenePlate,
  VoiceActor,
} from "../types/documentary";

interface SceneInspectorProps {
  scene: DocumentaryScene;
  onUpdateScene: (updated: DocumentaryScene) => void;
  onGenerateTts: (
    sceneId: number,
    mode: "narration" | "poem"
  ) => Promise<void>;
  ttsLoadingKey: string | null;
  ttsError: string | null;
}

type InspectorTab = "narration" | "visuals" | "overlay";

const VOICE_OPTIONS: Array<{ value: VoiceActor; label: string }> = [
  { value: "Charon", label: "Charon — Vakur Belgesel Anlatıcısı" },
  { value: "Fenrir", label: "Fenrir — Güçlü ve Tok Tarihçi" },
  { value: "Kore", label: "Kore — Sıcak ve Duru Anlatım" },
  { value: "Zephyr", label: "Zephyr — Sakin ve Akıcı" },
  { value: "Puck", label: "Puck — Genç ve Dinamik" },
];

const GRADE_OPTIONS: Array<{ value: ColorGrade; label: string }> = [
  { value: "sepia", label: "Sepya Arşiv" },
  { value: "bw", label: "Siyah-Beyaz Arşiv" },
  { value: "warm-cinema", label: "Sıcak Sinematik" },
  { value: "natural", label: "Doğal Ton" },
];

const AMBIENT_OPTIONS: Array<{ value: AmbientMode; label: string }> = [
  { value: "wind-horizon", label: "Anadolu Rüzgârı & Derin Fon" },
  { value: "ney-solitude", label: "Hüzünlü Ney & Sakin Akor" },
  { value: "strings-elegy", label: "Ağırbaşlı Yaylı Ağıt" },
  { value: "silent", label: "Yalnızca Seslendirme (Sessiz Fon)" },
];

const MOTION_OPTIONS: Array<{ value: KenBurnsMotion; label: string }> = [
  { value: "slow-zoom-in", label: "Yavaş Yakınlaşma" },
  { value: "slow-zoom-out", label: "Yavaş Uzaklaşma" },
  { value: "pan-left", label: "Sola Kaydırma" },
  { value: "pan-right", label: "Sağa Kaydırma" },
];

export function SceneInspector({
  scene,
  onUpdateScene,
  onGenerateTts,
  ttsLoadingKey,
  ttsError,
}: SceneInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>("narration");
  const [directorLoading, setDirectorLoading] = useState(false);
  const [directorError, setDirectorError] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState("");

  const narrationKey = `${scene.id}-narration`;
  const poemKey = `${scene.id}-poem`;
  const isGeneratingNarration = ttsLoadingKey === narrationKey;
  const isGeneratingPoem = ttsLoadingKey === poemKey;

  const handleUploadImages = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const newPlate: ScenePlate = {
          id: `custom-${Date.now()}-${idx}`,
          src: reader.result,
          caption: file.name.replace(/\.[^.]+$/, ""),
          motion: idx % 2 === 0 ? "slow-zoom-in" : "pan-right",
        };
        onUpdateScene({
          ...scene,
          plates: [...scene.plates, newPlate],
        });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleMovePlate = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= scene.plates.length) return;
    const next = [...scene.plates];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    onUpdateScene({ ...scene, plates: next });
  };

  const handleRemovePlate = (plateId: string) => {
    if (scene.plates.length <= 1) return;
    onUpdateScene({
      ...scene,
      plates: scene.plates.filter((p) => p.id !== plateId),
    });
  };

  const handleDirectorAssist = async (
    task: "shot_list" | "pacing_notes" | "refine_narration"
  ) => {
    setDirectorLoading(true);
    setDirectorError(null);
    try {
      const res = await fetch("/api/director", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sceneTitle: `${scene.code} — ${scene.title}`,
          sceneTimeRange: scene.timeRange,
          visualDirection: scene.visualDirection,
          narration: scene.narration,
          task,
          customInstruction: customNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Yönetmen notu alınamadı.");
      }

      if (task === "refine_narration" && data.result) {
        onUpdateScene({ ...scene, narration: data.result });
      } else if (data.result) {
        onUpdateScene({ ...scene, directorNotes: data.result });
      }
    } catch (err) {
      setDirectorError(
        err instanceof Error ? err.message : "Beklenmeyen bir hata oluştu."
      );
    } finally {
      setDirectorLoading(false);
    }
  };

  const sceneDuration = Math.max(10, scene.endSec - scene.startSec);

  return (
    <section
      aria-label="Sahne düzenleme paneli"
      className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg overflow-hidden"
    >
      {/* Header & Segmented Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E0D4] px-6 py-4">
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
            {scene.code}: {scene.title}
          </h3>
          <p className="mt-0.5 text-xs text-[#78716C] tabular-nums">
            {scene.timeRange} · Süre {sceneDuration} saniye · {scene.plates.length} görsel plan
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Sahne düzenleme sekmeleri"
          className="inline-flex items-center gap-1 rounded-md bg-[#EFEAE0] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "narration"}
            onClick={() => setActiveTab("narration")}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "narration"
                ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            Metin & Seslendirme
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "visuals"}
            onClick={() => setActiveTab("visuals")}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "visuals"
                ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            Görseller & Kurgu
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "overlay"}
            onClick={() => setActiveTab("overlay")}
            className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === "overlay"
                ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs"
                : "text-[#57534E] hover:text-[#1C1917]"
            }`}
          >
            Ekran Yazısı & Süre
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === "narration" && (
          <div className="space-y-6">
            {/* Voiceover Generator Bar */}
            <div className="border border-[#E6E0D4] bg-[#F6F3EC] rounded-md p-4">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-[240px] flex-1">
                  <label
                    htmlFor={`voice-${scene.id}`}
                    className="block text-xs font-medium text-[#57534E] mb-1.5"
                  >
                    Belgesel Seslendirmeni
                  </label>
                  <select
                    id={`voice-${scene.id}`}
                    value={scene.voiceName}
                    onChange={(e) =>
                      onUpdateScene({
                        ...scene,
                        voiceName: e.target.value as VoiceActor,
                      })
                    }
                    className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                  >
                    {VOICE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={isGeneratingNarration}
                    onClick={() => onGenerateTts(scene.id, "narration")}
                    className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8C2D19] px-4 text-xs font-semibold text-[#FCFBF8] hover:bg-[#732313] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isGeneratingNarration ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {scene.voiceAudioUrl
                        ? "Seslendirmeyi Yeniden Üret"
                        : "Seslendirmeyi Oluştur"}
                    </span>
                  </button>

                  {scene.voiceAudioUrl && (
                    <a
                      href={scene.voiceAudioUrl}
                      download={`sahne-${scene.id}-seslendirme.wav`}
                      className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3.5 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>WAV İndir</span>
                    </a>
                  )}
                </div>
              </div>

              {scene.voiceAudioUrl && (
                <div className="mt-4 pt-3 border-t border-[#E6E0D4]">
                  <p className="text-xs font-medium text-[#14532D] mb-2 tabular-nums">
                    Anlatıcı Ses Kaydı Hazır
                    {scene.voiceAudioDurationSec
                      ? ` (${Math.round(scene.voiceAudioDurationSec)} sn)`
                      : ""}{" "}
                    — Altyazılar ve görsel geçişler ses akışıyla senkronize edildi
                  </p>
                  <audio
                    controls
                    src={scene.voiceAudioUrl}
                    className="w-full h-9"
                  />
                </div>
              )}

              {ttsError && (
                <p className="mt-3 text-xs font-medium text-[#991B1B]" role="alert">
                  {ttsError}
                </p>
              )}
            </div>

            {/* Visual Direction */}
            <div>
              <label
                htmlFor={`visual-dir-${scene.id}`}
                className="block text-xs font-medium text-[#57534E] mb-1.5"
              >
                Görüntü Yönergesi
              </label>
              <textarea
                id={`visual-dir-${scene.id}`}
                rows={2}
                value={scene.visualDirection}
                onChange={(e) =>
                  onUpdateScene({ ...scene, visualDirection: e.target.value })
                }
                className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3.5 py-2.5 text-sm leading-relaxed text-[#292524] focus:border-[#8C2D19] focus:outline-none"
              />
            </div>

            {/* Narration Script */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor={`narration-${scene.id}`}
                  className="block text-xs font-medium text-[#57534E]"
                >
                  Seslendirme Metni
                </label>
                <span className="text-xs text-[#78716C] tabular-nums">
                  {scene.narration.trim().split(/\s+/).filter(Boolean).length} kelime
                </span>
              </div>
              <textarea
                id={`narration-${scene.id}`}
                rows={9}
                value={scene.narration}
                onChange={(e) =>
                  onUpdateScene({ ...scene, narration: e.target.value })
                }
                className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-4 py-3 text-[15px] leading-relaxed text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
              />
            </div>

            {/* Poem Break (Sahne 5) */}
            {scene.poemBreak !== undefined && (
              <div className="border border-[#E6E0D4] bg-[#F6F3EC] rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="font-serif text-base font-semibold text-[#1C1917]">
                      Seslendirme Arası — İstiklâl Marşı İlk Kıtası
                    </h4>
                    <p className="text-xs text-[#78716C]">
                      Anlatım sonrası özgün ve saygılı şiir yorumu olarak okunur.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isGeneratingPoem}
                    onClick={() => onGenerateTts(scene.id, "poem")}
                    className="inline-flex h-9 items-center gap-2 rounded-md border border-[#8C2D19] bg-[#FCFBF8] px-3.5 text-xs font-semibold text-[#8C2D19] hover:bg-[#8C2D19] hover:text-[#FCFBF8] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isGeneratingPoem ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Şiir Kıtasını Seslendir</span>
                  </button>
                </div>

                <textarea
                  rows={4}
                  value={scene.poemBreak}
                  onChange={(e) =>
                    onUpdateScene({ ...scene, poemBreak: e.target.value })
                  }
                  className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3.5 py-2.5 font-serif text-base italic leading-relaxed text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                />

                {scene.poemAudioUrl && (
                  <audio controls src={scene.poemAudioUrl} className="w-full h-9" />
                )}
              </div>
            )}

            {/* Director Assistant */}
            <div className="border-t border-[#E6E0D4] pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-serif text-base font-semibold text-[#1C1917]">
                  Yönetmen ve Kurgu Asistanı
                </h4>
                <span className="text-xs text-[#78716C]">
                  Sahne çekim listesi, nefes vurgusu veya metin uyarlama
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Örn: Öğrenci sunumu için cümleleri biraz kısalt..."
                  className="min-w-[240px] flex-1 rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2 text-xs text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8C2D19] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={directorLoading}
                  onClick={() => handleDirectorAssist("shot_list")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Çekim Planı Oluştur</span>
                </button>
                <button
                  type="button"
                  disabled={directorLoading}
                  onClick={() => handleDirectorAssist("pacing_notes")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Vurgu & Es Notları</span>
                </button>
                <button
                  type="button"
                  disabled={directorLoading}
                  onClick={() => handleDirectorAssist("refine_narration")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#8A6220] bg-[#FCFBF8] px-3 text-xs font-medium text-[#78350F] hover:bg-[#F5EFE2] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Metni Uyarla</span>
                </button>
              </div>

              {directorLoading && (
                <p className="text-xs text-[#57534E] flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Yönetmen notları hazırlanıyor...</span>
                </p>
              )}

              {directorError && (
                <p className="text-xs text-[#991B1B]" role="alert">
                  {directorError}
                </p>
              )}

              {scene.directorNotes && (
                <div className="rounded-md border border-[#E6E0D4] bg-[#F6F3EC] p-4 text-xs leading-relaxed text-[#292524] whitespace-pre-wrap">
                  {scene.directorNotes}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "visuals" && (
          <div className="space-y-6">
            {/* Color Grading & Atmosphere Controls */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor={`grade-${scene.id}`}
                  className="block text-xs font-medium text-[#57534E] mb-1.5"
                >
                  Görsel Renk Tonu
                </label>
                <select
                  id={`grade-${scene.id}`}
                  value={scene.colorGrade}
                  onChange={(e) =>
                    onUpdateScene({
                      ...scene,
                      colorGrade: e.target.value as ColorGrade,
                    })
                  }
                  className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                >
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`ambient-${scene.id}`}
                  className="block text-xs font-medium text-[#57534E] mb-1.5"
                >
                  Arka Plan Ses Atmosferi
                </label>
                <select
                  id={`ambient-${scene.id}`}
                  value={scene.ambientMode}
                  onChange={(e) =>
                    onUpdateScene({
                      ...scene,
                      ambientMode: e.target.value as AmbientMode,
                    })
                  }
                  className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                >
                  {AMBIENT_OPTIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-y border-[#E6E0D4] py-4">
              <div>
                <div className="flex items-center justify-between text-xs text-[#57534E] mb-1.5">
                  <span>35mm Film Greni</span>
                  <span className="font-mono tabular-nums">
                    %{Math.round(scene.filmGrain * 100)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={0.8}
                  step={0.05}
                  value={scene.filmGrain}
                  onChange={(e) =>
                    onUpdateScene({
                      ...scene,
                      filmGrain: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#8C2D19] cursor-pointer"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={scene.letterbox}
                  onChange={(e) =>
                    onUpdateScene({ ...scene, letterbox: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#8C2D19] rounded"
                />
                <span>Sinema Şeritleri (2.39:1)</span>
              </label>

              <label className="flex items-center gap-2.5 text-sm text-[#1C1917] cursor-pointer">
                <input
                  type="checkbox"
                  checked={scene.showSubtitles}
                  onChange={(e) =>
                    onUpdateScene({ ...scene, showSubtitles: e.target.checked })
                  }
                  className="h-4 w-4 accent-[#8C2D19] rounded"
                />
                <span>Alt Yazı Göster</span>
              </label>
            </div>

            {/* Visual Plates List + Upload */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div>
                  <h4 className="font-serif text-base font-semibold text-[#1C1917]">
                    Sahne Görsel Planları
                  </h4>
                  <p className="text-xs text-[#78716C]">
                    Sahne süresince bu görseller arasında yumuşak geçiş (crossfade) uygulanır. Kendi tarihî fotoğraflarınızı da ekleyebilirsiniz.
                  </p>
                </div>

                <label className="inline-flex h-9 items-center gap-2 rounded-md border border-[#8C2D19] bg-[#FCFBF8] px-3.5 text-xs font-semibold text-[#8C2D19] hover:bg-[#8C2D19] hover:text-[#FCFBF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Arşiv Fotoğrafı Ekle</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={(e) => handleUploadImages(e.target.files)}
                  />
                </label>
              </div>

              <div className="space-y-3">
                {scene.plates.map((plate, idx) => (
                  <div
                    key={plate.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-4 border border-[#E6E0D4] bg-[#F6F3EC] rounded-md p-3"
                  >
                    <div className="relative h-20 w-36 shrink-0 overflow-hidden rounded bg-gradient-to-br from-[#292524] to-[#1C1917] flex items-center justify-center">
                      <img
                        src={plate.src}
                        alt={plate.caption}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2 w-full">
                      <input
                        type="text"
                        value={plate.caption}
                        onChange={(e) => {
                          const next = scene.plates.map((p) =>
                            p.id === plate.id
                              ? { ...p, caption: e.target.value }
                              : p
                          );
                          onUpdateScene({ ...scene, plates: next });
                        }}
                        aria-label={`Plan ${idx + 1} açıklaması`}
                        className="w-full rounded border border-[#D6CEBE] bg-[#FCFBF8] px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-2.5">
                        <select
                          value={plate.motion}
                          onChange={(e) => {
                            const next = scene.plates.map((p) =>
                              p.id === plate.id
                                ? {
                                    ...p,
                                    motion: e.target.value as KenBurnsMotion,
                                  }
                                : p
                            );
                            onUpdateScene({ ...scene, plates: next });
                          }}
                          aria-label={`Plan ${idx + 1} kamera hareketi`}
                          className="rounded border border-[#D6CEBE] bg-[#FCFBF8] px-2.5 py-1 text-xs text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                        >
                          {MOTION_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value}>
                              {m.label}
                            </option>
                          ))}
                        </select>

                        <select
                          value={plate.focal && plate.focal.zoom > 1.1 ? "closeup" : "wide"}
                          onChange={(e) => {
                            const isClose = e.target.value === "closeup";
                            const next = scene.plates.map((p) =>
                              p.id === plate.id
                                ? {
                                    ...p,
                                    focal: isClose
                                      ? p.focal && p.focal.zoom > 1.1
                                        ? p.focal
                                        : { zoom: 1.5, x: 0.5, y: 0.5 }
                                      : undefined,
                                  }
                                : p
                            );
                            onUpdateScene({ ...scene, plates: next });
                          }}
                          aria-label={`Plan ${idx + 1} kadrajı`}
                          className="rounded border border-[#D6CEBE] bg-[#FCFBF8] px-2.5 py-1 text-xs text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                        >
                          <option value="wide">Geniş Açı</option>
                          <option value="closeup">Yakın Odak</option>
                        </select>

                        <select
                          value={plate.grade ?? "scene-default"}
                          onChange={(e) => {
                            const val = e.target.value;
                            const next = scene.plates.map((p) =>
                              p.id === plate.id
                                ? {
                                    ...p,
                                    grade:
                                      val === "scene-default"
                                        ? undefined
                                        : (val as ColorGrade),
                                  }
                                : p
                            );
                            onUpdateScene({ ...scene, plates: next });
                          }}
                          aria-label={`Plan ${idx + 1} renk tonu`}
                          className="rounded border border-[#D6CEBE] bg-[#FCFBF8] px-2.5 py-1 text-xs text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
                        >
                          <option value="scene-default">Sahne Tonu</option>
                          {GRADE_OPTIONS.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>

                        <span className="text-[11px] text-[#78716C] tabular-nums">
                          Plan {idx + 1} / {scene.plates.length}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMovePlate(idx, -1)}
                        aria-label="Yukarı taşı"
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#D6CEBE] bg-[#FCFBF8] text-[#57534E] hover:text-[#1C1917] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === scene.plates.length - 1}
                        onClick={() => handleMovePlate(idx, 1)}
                        aria-label="Aşağı taşı"
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#D6CEBE] bg-[#FCFBF8] text-[#57534E] hover:text-[#1C1917] disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={scene.plates.length <= 1}
                        onClick={() => handleRemovePlate(plate.id)}
                        aria-label="Görseli kaldır"
                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#D6CEBE] bg-[#FCFBF8] text-[#991B1B] hover:bg-[#FEE2E2] disabled:opacity-35 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "overlay" && (
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor={`duration-${scene.id}`}
                  className="text-xs font-medium text-[#57534E]"
                >
                  Sahne Süresi (Saniye)
                </label>
                <span className="font-mono text-xs text-[#1C1917] tabular-nums">
                  {sceneDuration} sn
                </span>
              </div>
              <input
                id={`duration-${scene.id}`}
                type="range"
                min={15}
                max={140}
                step={5}
                value={sceneDuration}
                onChange={(e) => {
                  const nextDur = Number(e.target.value);
                  onUpdateScene({
                    ...scene,
                    endSec: scene.startSec + nextDur,
                  });
                }}
                className="w-full accent-[#8C2D19] cursor-pointer"
              />
              <p className="mt-1 text-xs text-[#78716C]">
                Varsayılan senaryo süresi: {scene.timeRange}
              </p>
            </div>

            <div className="border-t border-[#E6E0D4] pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-serif text-base font-semibold text-[#1C1917]">
                    Ekran Yazısı (Title Card)
                  </h4>
                  <p className="text-xs text-[#78716C]">
                    Sahne içinde beliren başlık ve anma yazısı katmanı
                  </p>
                </div>

                {!scene.screenText ? (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScene({
                        ...scene,
                        screenText: {
                          heading: scene.title.toUpperCase(),
                          subheading: "Mehmet Âkif Ersoy",
                          position: "bottom-left",
                          showAtSec: 4,
                          durationSec: 8,
                        },
                      })
                    }
                    className="rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#EFEAE0] cursor-pointer"
                  >
                    Ekran Yazısı Ekle
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScene({ ...scene, screenText: undefined })
                    }
                    className="rounded-md border border-[#E6E0D4] px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    Yazıyı Kaldır
                  </button>
                )}
              </div>

              {scene.screenText && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-md border border-[#E6E0D4] bg-[#F6F3EC] p-4">
                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Ana Başlık
                    </label>
                    <input
                      type="text"
                      value={scene.screenText.heading}
                      onChange={(e) =>
                        onUpdateScene({
                          ...scene,
                          screenText: {
                            ...scene.screenText!,
                            heading: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-1.5 text-sm text-[#1C1917]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Alt Başlık
                    </label>
                    <input
                      type="text"
                      value={scene.screenText.subheading ?? ""}
                      onChange={(e) =>
                        onUpdateScene({
                          ...scene,
                          screenText: {
                            ...scene.screenText!,
                            subheading: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-1.5 text-sm text-[#1C1917]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#57534E] mb-1">
                      Kapanış / İthaf Satırı (İsteğe bağlı)
                    </label>
                    <input
                      type="text"
                      value={scene.screenText.footer ?? ""}
                      onChange={(e) =>
                        onUpdateScene({
                          ...scene,
                          screenText: {
                            ...scene.screenText!,
                            footer: e.target.value || undefined,
                          },
                        })
                      }
                      className="w-full rounded border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-1.5 text-sm text-[#1C1917]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#57534E] mb-1">
                        Konum
                      </label>
                      <select
                        value={scene.screenText.position}
                        onChange={(e) =>
                          onUpdateScene({
                            ...scene,
                            screenText: {
                              ...scene.screenText!,
                              position: e.target.value as "center" | "bottom-left",
                            },
                          })
                        }
                        className="w-full rounded border border-[#D6CEBE] bg-[#FCFBF8] px-2.5 py-1.5 text-sm text-[#1C1917]"
                      >
                        <option value="center">Tam Ekran Orta</option>
                        <option value="bottom-left">Alt Köşe Bant</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#57534E] mb-1">
                        Başlangıç (sn)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={sceneDuration}
                        value={scene.screenText.showAtSec}
                        onChange={(e) =>
                          onUpdateScene({
                            ...scene,
                            screenText: {
                              ...scene.screenText!,
                              showAtSec: Number(e.target.value),
                            },
                          })
                        }
                        className="w-full rounded border border-[#D6CEBE] bg-[#FCFBF8] px-2.5 py-1.5 text-sm font-mono tabular-nums text-[#1C1917]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
