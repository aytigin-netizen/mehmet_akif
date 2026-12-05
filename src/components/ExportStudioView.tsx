import { Download, Film, FileText, Loader2, Subtitles, X } from "lucide-react";
import { useRef, useState } from "react";
import type { DocumentaryScene } from "../types/documentary";
import {
  buildSrtSubtitles,
  exportDocumentaryVideo,
  type ExportProgress,
} from "../utils/videoExporter";

interface ExportStudioViewProps {
  scenes: DocumentaryScene[];
}

export function ExportStudioView({ scenes }: ExportStudioViewProps) {
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [selectedScope, setSelectedScope] = useState<"all" | number>("all");
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<ExportProgress | null>(null);
  const [exportedUrl, setExportedUrl] = useState<string | null>(null);
  const [exportedFilename, setExportedFilename] = useState<string>("belgesel.webm");
  const [exportError, setExportError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const targetScenes =
    selectedScope === "all"
      ? scenes
      : scenes.filter((s) => s.id === selectedScope);

  const targetTotalSec = targetScenes.reduce(
    (sum, s) => sum + Math.max(1, s.endSec - s.startSec),
    0
  );

  const handleStartExport = async () => {
    setIsExporting(true);
    setExportError(null);
    if (exportedUrl) {
      URL.revokeObjectURL(exportedUrl);
      setExportedUrl(null);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const blob = await exportDocumentaryVideo({
        scenes: targetScenes,
        resolution,
        onProgress: setProgress,
        signal: controller.signal,
      });
      const url = URL.createObjectURL(blob);
      const fname =
        selectedScope === "all"
          ? `mehmet-akif-ersoy-belgesel-${resolution}.webm`
          : `mehmet-akif-sahne-${selectedScope}-${resolution}.webm`;
      setExportedUrl(url);
      setExportedFilename(fname);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setExportError("Video oluşturma işlemi iptal edildi.");
      } else {
        setExportError(
          err instanceof Error ? err.message : "Video dışa aktarılamadı."
        );
      }
    } finally {
      setIsExporting(false);
      abortRef.current = null;
    }
  };

  const handleDownloadSrt = () => {
    const srt = buildSrtSubtitles(scenes);
    const blob = new Blob([srt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mehmet-akif-ersoy-altyazi.srt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadTxtScript = () => {
    const lines = [
      "MEHMET ÂKİF ERSOY — Bir Milletin Vicdanı, Bir İstiklâlin Sesi",
      "Sinematik Kısa Belgesel (7 dakika 25 saniye)",
      "==============================================================",
      "",
      ...scenes.flatMap((s) => [
        `${s.code.toUpperCase()} – ${s.title} (${s.timeRange})`,
        `Görüntü: ${s.visualDirection}`,
        "",
        s.narration,
        ...(s.poemBreak ? ["", "[Seslendirme Arası — İstiklâl Marşı]", s.poemBreak] : []),
        ...(s.screenText
          ? [
              "",
              `[Ekran Yazısı] ${s.screenText.heading}${
                s.screenText.subheading ? ` / ${s.screenText.subheading}` : ""
              }`,
            ]
          : []),
        "",
        "--------------------------------------------------------------",
        "",
      ]),
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mehmet-akif-ersoy-senaryo.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const voicedCount = targetScenes.filter((s) => Boolean(s.voiceAudioUrl)).length;

  return (
    <div className="mx-auto max-w-[1060px] py-4 space-y-6">
      <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg p-6 md:p-8 space-y-6">
        <div className="border-b border-[#E6E0D4] pb-5">
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-[#1C1917]">
            Video ve Etkinlik Dosyalarını Dışa Aktar
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E] max-w-2xl">
            Seçtiğiniz sahneyi veya 7 sahnelik tüm belgeseli seslendirme, arka plan atmosferi, ekran yazıları ve altyazılarıyla tek bir video dosyası (.webm) olarak kaydedin.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="export-scope"
              className="block text-xs font-medium text-[#57534E] mb-1.5"
            >
              Dışa Aktarılacak Kapsam
            </label>
            <select
              id="export-scope"
              disabled={isExporting}
              value={selectedScope}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedScope(v === "all" ? "all" : Number(v));
              }}
              className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
            >
              <option value="all">
                Tüm Belgesel (7 Sahne · 7 dk 25 sn)
              </option>
              {scenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.title} ({s.timeRange})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="export-res"
              className="block text-xs font-medium text-[#57534E] mb-1.5"
            >
              Görüntü Çözünürlüğü
            </label>
            <select
              id="export-res"
              disabled={isExporting}
              value={resolution}
              onChange={(e) =>
                setResolution(e.target.value as "720p" | "1080p")
              }
              className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
            >
              <option value="720p">1280 × 720 HD (Hızlı ve Dengeli)</option>
              <option value="1080p">1920 × 1080 Full HD (Salon Gösterimi)</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E6E0D4] bg-[#F6F3EC] rounded-md px-5 py-4 text-xs text-[#57534E]">
          <div className="space-y-1">
            <p className="text-[#1C1917] font-medium tabular-nums">
              Seçili süre: {Math.floor(targetTotalSec / 60)} dk {targetTotalSec % 60} sn ·{" "}
              {voicedCount}/{targetScenes.length} sahne seslendirmesi hazır
            </p>
            <p>
              Kayıt gerçek zamanlı işlenir; çıktı alırken bu sekmeyi kapatmayın. Seslendirmesi olmayan sahnelerde atmosferik fon sesi ve altyazılar yine videoya eklenir.
            </p>
          </div>

          {!isExporting ? (
            <button
              type="button"
              onClick={handleStartExport}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8C2D19] px-5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#732313] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>Videoyu Oluştur ve İndir</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-[#991B1B] bg-[#FEF2F2] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>İptal Et</span>
            </button>
          )}
        </div>

        {isExporting && progress && (
          <div className="space-y-2 border border-[#E6E0D4] rounded-md p-4 bg-[#FCFBF8]">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-[#1C1917]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8C2D19]" aria-hidden="true" />
                <span>{progress.currentSceneTitle}</span>
              </span>
              <span className="font-mono tabular-nums text-[#57534E]">
                %{progress.percent}
              </span>
            </div>
            <div className="h-2 w-full rounded bg-[#EBE5D9] overflow-hidden">
              <div
                className="h-full bg-[#8C2D19] transition-all duration-200"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {exportError && (
          <p className="text-xs font-medium text-[#991B1B]" role="alert">
            {exportError}
          </p>
        )}

        {exportedUrl && (
          <div className="border border-[#BBF7D0] bg-[#F0FDF4] rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#14532D]">
                  Video Hazır: {exportedFilename}
                </h2>
                <p className="text-xs text-[#166534]">
                  Aşağıdan önizleyebilir ve doğrudan cihazınıza indirebilirsiniz.
                </p>
              </div>
              <a
                href={exportedUrl}
                download={exportedFilename}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#14532D] px-4 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Videoyu Kaydet (.webm)</span>
              </a>
            </div>
            <video
              controls
              src={exportedUrl}
              className="w-full max-h-[380px] rounded bg-black"
            />
          </div>
        )}
      </div>

      {/* Supporting Event Deliverables */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Altyazı Dosyası (.srt)
            </h2>
            <p className="mt-1.5 text-sm text-[#57534E]">
              Harici kurgu programları (CapCut, Premiere Pro, DaVinci Resolve) için 7 sahnenin zaman kodlu Türkçe altyazı dosyasını indirin.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={handleDownloadSrt}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#D6CEBE] bg-[#F6F3EC] px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>SRT Altyazı İndir</span>
            </button>
          </div>
        </div>

        <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg p-6 flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
              Etkinlik Senaryo Metni (.txt)
            </h2>
            <p className="mt-1.5 text-sm text-[#57534E]">
              Etkinlik sunucusu, ses teknisyeni ve sahne ekibi için düzenlediğiniz tüm metinleri ve görüntü yönergelerini düz metin olarak alın.
            </p>
          </div>
          <div>
            <button
              type="button"
              onClick={handleDownloadTxtScript}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#D6CEBE] bg-[#F6F3EC] px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Senaryo Metnini İndir</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
