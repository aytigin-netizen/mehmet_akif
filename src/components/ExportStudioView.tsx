import {
  Archive,
  CheckCircle2,
  Download,
  Film,
  FileText,
  Loader2,
  Subtitles,
  Video,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import type { ScriptPreset } from "../App";
import type { DocumentaryScene } from "../types/documentary";
import {
  buildSrtSubtitles,
  exportDocumentaryVideo,
  type ExportProgress,
} from "../utils/videoExporter";

interface ExportStudioViewProps {
  scenes: DocumentaryScene[];
  scriptPreset: ScriptPreset;
  onSwitchPreset: (preset: ScriptPreset) => void;
}

interface Mp4DoneResult {
  downloadUrl: string;
  filename: string;
  sizeBytes: number;
  durationSec: number;
  warnings?: string[];
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function ExportStudioView({
  scenes,
  scriptPreset,
  onSwitchPreset,
}: ExportStudioViewProps) {
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [selectedScope, setSelectedScope] = useState<"all" | number>("all");
  const [autoVoiceMissing, setAutoVoiceMissing] = useState<boolean>(true);

  // Server-side FFmpeg MP4 state
  const [isMp4Rendering, setIsMp4Rendering] = useState(false);
  const [mp4Progress, setMp4Progress] = useState<{
    percent: number;
    message: string;
  } | null>(null);
  const [mp4Result, setMp4Result] = useState<Mp4DoneResult | null>(null);
  const [mp4Error, setMp4Error] = useState<string | null>(null);
  const mp4AbortRef = useRef<AbortController | null>(null);
  const mp4JobIdRef = useRef<string | null>(null);

  // Browser-side real-time WebM state
  const [isWebmExporting, setIsWebmExporting] = useState(false);
  const [webmProgress, setWebmProgress] = useState<ExportProgress | null>(null);
  const [webmUrl, setWebmUrl] = useState<string | null>(null);
  const [webmFilename, setWebmFilename] = useState<string>("belgesel.webm");
  const [webmError, setWebmError] = useState<string | null>(null);
  const webmAbortRef = useRef<AbortController | null>(null);

  const targetScenes =
    selectedScope === "all"
      ? scenes
      : scenes.filter((s) => s.id === selectedScope);

  const targetTotalSec = targetScenes.reduce(
    (sum, s) => sum + Math.max(1, s.endSec - s.startSec),
    0
  );

  const voicedCount = targetScenes.filter((s) => Boolean(s.voiceAudioUrl)).length;
  const isAnyBusy = isMp4Rendering || isWebmExporting;

  const uploadAssetIfNeeded = async (
    val: string | undefined,
    signal: AbortSignal
  ): Promise<string | undefined> => {
    if (!val || !val.startsWith("data:")) return val;
    const upRes = await fetch("/api/render-mp4/upload-asset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl: val }),
      signal,
    });
    const upData = await upRes.json().catch(() => ({}));
    if (!upRes.ok || !upData.assetRef) {
      throw new Error(upData.error || "Ses veya görsel dosyası sunucuya aktarılamadı.");
    }
    return String(upData.assetRef);
  };

  const handleStartMp4Render = async () => {
    setIsMp4Rendering(true);
    setMp4Error(null);
    setMp4Result(null);
    setMp4Progress({
      percent: 1,
      message: "Sahne ses ve görselleri sunucuya hazırlanıyor...",
    });

    const controller = new AbortController();
    mp4AbortRef.current = controller;
    mp4JobIdRef.current = null;

    try {
      // Upload any client-side base64 audio/images separately so /start stays < 50 KB
      const preparedScenes = [];
      for (let i = 0; i < targetScenes.length; i++) {
        const sc = targetScenes[i];
        const voiceAudioUrl = await uploadAssetIfNeeded(
          sc.voiceAudioUrl,
          controller.signal
        );
        const poemAudioUrl = await uploadAssetIfNeeded(
          sc.poemAudioUrl,
          controller.signal
        );
        const plates = await Promise.all(
          sc.plates.map(async (p) => ({
            ...p,
            src:
              (await uploadAssetIfNeeded(p.src, controller.signal)) ?? p.src,
          }))
        );
        preparedScenes.push({
          ...sc,
          voiceAudioUrl,
          poemAudioUrl,
          plates,
        });
      }

      setMp4Progress({
        percent: 2,
        message: "Sunucu video oluşturma kuyruğu başlatılıyor...",
      });

      const startRes = await fetch("/api/render-mp4/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scenes: preparedScenes,
          resolution,
          autoVoiceMissing,
        }),
        signal: controller.signal,
      });

      const startData = await startRes.json().catch(() => ({}));
      if (!startRes.ok || !startData.jobId) {
        throw new Error(
          startData.error || "MP4 oluşturma görevi başlatılamadı."
        );
      }

      const jobId = String(startData.jobId);
      mp4JobIdRef.current = jobId;
      let consecutiveFailures = 0;

      while (!controller.signal.aborted) {
        await new Promise<void>((resolve, reject) => {
          const timer = setTimeout(resolve, 1500);
          controller.signal.addEventListener(
            "abort",
            () => {
              clearTimeout(timer);
              reject(new DOMException("Aborted", "AbortError"));
            },
            { once: true }
          );
        });

        let statusRes: Response;
        try {
          statusRes = await fetch(`/api/render-mp4/status/${jobId}`, {
            signal: controller.signal,
          });
        } catch (netErr) {
          if (netErr instanceof DOMException && netErr.name === "AbortError") {
            throw netErr;
          }
          consecutiveFailures++;
          if (consecutiveFailures >= 8) {
            throw new Error(
              "Sunucuyla bağlantı kesildi. Lütfen işlemi yeniden başlatın."
            );
          }
          continue;
        }

        if (statusRes.status === 404) {
          throw new Error(
            "Sunucu oturumu yenilendiği için video görevi sıfırlandı. Lütfen tekrar başlatın."
          );
        }

        if (!statusRes.ok) {
          consecutiveFailures++;
          if (consecutiveFailures >= 8) {
            const errBody = await statusRes.json().catch(() => ({}));
            throw new Error(
              errBody.error || "Video oluşturma durumu alınamadı."
            );
          }
          continue;
        }

        consecutiveFailures = 0;
        const statusData = await statusRes.json().catch(() => ({}));

        setMp4Progress({
          percent: Number(statusData.percent ?? 0),
          message: String(statusData.message ?? "İşleniyor..."),
        });

        if (statusData.status === "done" && statusData.result) {
          setMp4Result({
            downloadUrl: String(statusData.result.downloadUrl),
            filename: String(statusData.result.filename),
            sizeBytes: Number(statusData.result.sizeBytes ?? 0),
            durationSec: Number(statusData.result.durationSec ?? 0),
            warnings: Array.isArray(statusData.result.warnings)
              ? statusData.result.warnings.map(String)
              : undefined,
          });
          break;
        }

        if (statusData.status === "error") {
          throw new Error(
            String(statusData.error || "MP4 video oluşturulurken hata oluştu.")
          );
        }

        if (statusData.status === "cancelled") {
          throw new DOMException("Aborted", "AbortError");
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        if (mp4JobIdRef.current) {
          void fetch(`/api/render-mp4/cancel/${mp4JobIdRef.current}`, {
            method: "POST",
          }).catch(() => {});
        }
        setMp4Error("MP4 oluşturma işlemi iptal edildi.");
      } else {
        setMp4Error(
          err instanceof Error
            ? err.message
            : "MP4 video oluşturulurken bir hata oluştu."
        );
      }
    } finally {
      setIsMp4Rendering(false);
      mp4AbortRef.current = null;
      mp4JobIdRef.current = null;
    }
  };

  const handleStartWebmExport = async () => {
    setIsWebmExporting(true);
    setWebmError(null);
    if (webmUrl) {
      URL.revokeObjectURL(webmUrl);
      setWebmUrl(null);
    }

    const controller = new AbortController();
    webmAbortRef.current = controller;

    try {
      const blob = await exportDocumentaryVideo({
        scenes: targetScenes,
        resolution,
        onProgress: setWebmProgress,
        signal: controller.signal,
      });
      const url = URL.createObjectURL(blob);
      const fname =
        selectedScope === "all"
          ? `mehmet-akif-ersoy-belgesel-${resolution}.webm`
          : `mehmet-akif-sahne-${selectedScope}-${resolution}.webm`;
      setWebmUrl(url);
      setWebmFilename(fname);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setWebmError("WebM kayıt işlemi iptal edildi.");
      } else {
        setWebmError(
          err instanceof Error ? err.message : "Video dışa aktarılamadı."
        );
      }
    } finally {
      setIsWebmExporting(false);
      webmAbortRef.current = null;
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
    const min = Math.floor(targetTotalSec / 60);
    const sec = targetTotalSec % 60;
    const lines = [
      "MEHMET ÂKİF ERSOY — Bir Milletin Vicdanı, Bir İstiklâlin Sesi",
      `Sinematik Kısa Belgesel (${min} dakika ${sec} saniye)`,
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

  return (
    <div className="mx-auto max-w-[1060px] py-4 space-y-6">
      {/* Audit Comparison Card: ChatGPT Video + PDF vs Unified Build */}
      <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-4">
          <div>
            <h2 className="font-serif text-xl md:text-2xl font-semibold text-[#1C1917]">
              Video Kontrolü ve Yeni Birleştirilmiş Kurgu Özeti
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Gönderdiğiniz sessiz 1080p kurgu ve konuşma metni PDF dosyası incelenerek eksikler giderildi ve yeni belgesel kurgusu oluşturuldu.
            </p>
          </div>
          <div
            role="group"
            aria-label="Aktif kurgu sürümü"
            className="inline-flex rounded-md border border-[#D6CEBE] bg-[#EFEAE0] p-0.5 text-xs"
          >
            <button
              type="button"
              disabled={isAnyBusy}
              onClick={() => onSwitchPreset("unified")}
              className={`rounded px-3 py-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                scriptPreset === "unified"
                  ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs font-semibold"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              Yeni Birleştirilmiş Kurgu
            </button>
            <button
              type="button"
              disabled={isAnyBusy}
              onClick={() => onSwitchPreset("original")}
              className={`rounded px-3 py-1.5 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                scriptPreset === "original"
                  ? "bg-[#FCFBF8] text-[#1C1917] shadow-xs font-semibold"
                  : "text-[#57534E] hover:text-[#1C1917]"
              }`}
            >
              İlk Senaryo (7:25)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed">
          <div className="rounded-md border border-[#E6E0D4] bg-[#F6F3EC] p-4 space-y-2">
            <p className="font-semibold text-[#57534E]">
              Önceki Sessiz Video (ChatGPT Kurgusu) — Tespit Edilenler
            </p>
            <ul className="space-y-1.5 text-[#57534E] list-disc pl-4">
              <li>Video tamamen sessiz (seslendirme ve fon sesi yok) ve altyazısızdı; kareler hareketsiz slayt biçimindeydi.</li>
              <li>Kronoloji kaymaları vardı: Mısır fotoğrafı Sahne 2/3 içinde (01:30), Taceddin Dergâhı ise 27 Aralık 1936 vefat kartının sonrasında (06:09) geliyordu.</li>
              <li>Bazı karelerde yırtık beyaz kenarlık (03:49) ve sağ alt köşede büyük filigran (06:23) bulunuyordu.</li>
              <li>Olumlu yönü: Sade başlık kartları (Açılış, 27 Aralık 1936 ve Kapanış) etkinlik üslubuna uygundu.</li>
            </ul>
          </div>

          <div className="rounded-md border border-[#D8C5B8] bg-[#FAF6F2] p-4 space-y-2">
            <p className="font-semibold text-[#8C2D19]">
              Yeni Birleştirilmiş Kurgu — Yapılan İyileştirmeler
            </p>
            <ul className="space-y-1.5 text-[#1C1917] list-disc pl-4">
              <li>Konuşma metni PDF’indeki akıcı anlatım (Sarıgüzel, Halkalı birinciliği, Hamdullah Suphi Tanrıöver) birebir kurguya işlendi.</li>
              <li>Tarihî sıra düzeltildi: Taceddin Dergâhı Sahne 5’te, Mısır yılları Sahne 6’da ve vefat kartından önce konumlandırıldı.</li>
              <li>Filigransız 28 benzersiz tarihî/sinematik plaka (her sahne için 4 farklı görsel; 7 dakika boyunca aynı fotoğraf kesinlikle tekrar etmez), Sahne 5’te İstiklâl Marşı kıtası ve sade altın çizgili başlık kartları eklendi.</li>
              <li>Türkçe seslendirme, fon sesi ve sesle senkron altyazılar tek seferde H.264 MP4 dosyasına işlenir.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Main MP4 & WebM Video Render Studio */}
      <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg p-6 md:p-8 space-y-6">
        <div className="border-b border-[#E6E0D4] pb-5">
          <h1 className="font-serif text-2xl md:text-3xl font-semibold text-[#1C1917]">
            Yeni Belgesel Videosunu Oluştur ve İndir
          </h1>
          <p className="mt-1.5 text-sm text-[#57534E] max-w-2xl">
            Sunucu tarafında yüksek uyumluluklu <span className="font-mono text-xs text-[#1C1917]">.mp4</span> (H.264 + AAC) dosyası hızlı biçimde oluşturulur. Tüm sahneler seslendirme, fon atmosferi, başlık kartları ve altyazılarla birleştirilir.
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
              disabled={isAnyBusy}
              value={selectedScope}
              onChange={(e) => {
                const v = e.target.value;
                setSelectedScope(v === "all" ? "all" : Number(v));
              }}
              className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
            >
              <option value="all">
                Tüm Belgesel ({scenes.length} Sahne ·{" "}
                {Math.floor(
                  scenes.reduce((s, x) => s + Math.max(1, x.endSec - x.startSec), 0) / 60
                )}{" "}
                dk{" "}
                {scenes.reduce((s, x) => s + Math.max(1, x.endSec - x.startSec), 0) % 60}{" "}
                sn)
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
              disabled={isAnyBusy}
              value={resolution}
              onChange={(e) =>
                setResolution(e.target.value as "720p" | "1080p")
              }
              className="w-full rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C2D19] focus:outline-none"
            >
              <option value="720p">1280 × 720 HD (Hızlı Oluşturma)</option>
              <option value="1080p">1920 × 1080 Full HD (Salon Gösterimi)</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs text-[#1C1917] cursor-pointer select-none">
          <input
            type="checkbox"
            disabled={isAnyBusy}
            checked={autoVoiceMissing}
            onChange={(e) => setAutoVoiceMissing(e.target.checked)}
            className="h-4 w-4 rounded border-[#D6CEBE] accent-[#8C2D19]"
          />
          <span>
            Henüz seslendirilmemiş sahneleri MP4 oluşturma sırasında otomatik seslendir (Gemini Türkçe TTS)
          </span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-4 border border-[#E6E0D4] bg-[#F6F3EC] rounded-md px-5 py-4 text-xs text-[#57534E]">
          <div className="space-y-1">
            <p className="text-[#1C1917] font-medium tabular-nums">
              Seçili süre: {Math.floor(targetTotalSec / 60)} dk {targetTotalSec % 60} sn ·{" "}
              {voicedCount}/{targetScenes.length} sahne önceden seslendirildi
            </p>
            <p>
              MP4 dosyası gerçek zamanlı beklemeden sunucuda hazırlanır ve salon sistemlerinde doğrudan oynatılır.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!isMp4Rendering ? (
              <button
                type="button"
                disabled={isWebmExporting}
                onClick={handleStartMp4Render}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#8C2D19] px-5 text-xs font-semibold text-[#FCFBF8] hover:bg-[#732313] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Video className="h-4 w-4" aria-hidden="true" />
                <span>Hızlı MP4 Oluştur (Sunucu Render)</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => mp4AbortRef.current?.abort()}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[#991B1B] bg-[#FEF2F2] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>MP4 İşlemini Durdur</span>
              </button>
            )}

            {!isWebmExporting ? (
              <button
                type="button"
                disabled={isMp4Rendering}
                onClick={handleStartWebmExport}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[#D6CEBE] bg-[#FCFBF8] px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#EFEAE0] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Film className="h-4 w-4" aria-hidden="true" />
                <span>Tarayıcıdan WebM Kaydet</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => webmAbortRef.current?.abort()}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[#991B1B] bg-[#FEF2F2] px-4 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>WebM Kaydını Durdur</span>
              </button>
            )}
          </div>
        </div>

        {/* MP4 Progress */}
        {isMp4Rendering && mp4Progress && (
          <div className="space-y-2 border border-[#E6E0D4] rounded-md p-4 bg-[#FCFBF8]">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-[#1C1917]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8C2D19]" aria-hidden="true" />
                <span>{mp4Progress.message}</span>
              </span>
              <span className="font-mono tabular-nums text-[#57534E]">
                %{mp4Progress.percent}
              </span>
            </div>
            <div className="h-2 w-full rounded bg-[#EBE5D9] overflow-hidden">
              <div
                className="h-full bg-[#8C2D19] transition-all duration-200"
                style={{ width: `${mp4Progress.percent}%` }}
              />
            </div>
          </div>
        )}

        {mp4Error && (
          <p className="text-xs font-medium text-[#991B1B]" role="alert">
            {mp4Error}
          </p>
        )}

        {mp4Result && (
          <div className="border border-[#BBF7D0] bg-[#F0FDF4] rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#14532D] flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#15803D]" aria-hidden="true" />
                  <span>MP4 Video Hazır: {mp4Result.filename}</span>
                </h2>
                <p className="text-xs text-[#166534] mt-0.5 tabular-nums">
                  Süre: {Math.floor(mp4Result.durationSec / 60)} dk{" "}
                  {Math.round(mp4Result.durationSec % 60)} sn · Dosya boyutu:{" "}
                  {formatBytes(mp4Result.sizeBytes)}
                </p>
              </div>
              <a
                href={mp4Result.downloadUrl}
                download={mp4Result.filename}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#14532D] px-4 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>MP4 İndir</span>
              </a>
            </div>
            {mp4Result.warnings && mp4Result.warnings.length > 0 && (
              <div className="rounded border border-[#F59E0B]/50 bg-[#FFFBEB] px-3.5 py-2.5 text-xs text-[#92400E] space-y-1">
                {mp4Result.warnings.map((w, idx) => (
                  <p key={idx}>{w}</p>
                ))}
              </div>
            )}
            <video
              controls
              src={mp4Result.downloadUrl}
              className="w-full max-h-[420px] rounded bg-black"
            />
          </div>
        )}

        {/* WebM Progress */}
        {isWebmExporting && webmProgress && (
          <div className="space-y-2 border border-[#E6E0D4] rounded-md p-4 bg-[#FCFBF8]">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-[#1C1917]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#8C2D19]" aria-hidden="true" />
                <span>{webmProgress.currentSceneTitle}</span>
              </span>
              <span className="font-mono tabular-nums text-[#57534E]">
                %{webmProgress.percent}
              </span>
            </div>
            <div className="h-2 w-full rounded bg-[#EBE5D9] overflow-hidden">
              <div
                className="h-full bg-[#8C2D19] transition-all duration-200"
                style={{ width: `${webmProgress.percent}%` }}
              />
            </div>
          </div>
        )}

        {webmError && (
          <p className="text-xs font-medium text-[#991B1B]" role="alert">
            {webmError}
          </p>
        )}

        {webmUrl && (
          <div className="border border-[#BBF7D0] bg-[#F0FDF4] rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#14532D]">
                  WebM Video Hazır: {webmFilename}
                </h2>
                <p className="text-xs text-[#166534]">
                  Aşağıdan önizleyebilir ve doğrudan cihazınıza indirebilirsiniz.
                </p>
              </div>
              <a
                href={webmUrl}
                download={webmFilename}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#14532D] px-4 text-xs font-semibold text-white hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Videoyu Kaydet (.webm)</span>
              </a>
            </div>
            <video
              controls
              src={webmUrl}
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

      {/* Project Source Code ZIP Export */}
      <div className="border border-[#DDD6C8] bg-[#FCFBF8] rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#1C1917]">
            Proje Kaynak Kodları (.zip)
          </h2>
          <p className="mt-1 text-sm text-[#57534E] max-w-2xl">
            Projenin tüm kaynak dosyalarını (React, TypeScript, Express sunucusu ve senaryo verileri) gerçek boyutlu ZIP arşivi olarak indirip ChatGPT veya bilgisayarınızda doğrudan kullanabilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href="/api/export-project-zip?mode=code"
            download="mehmet-akif-belgesel-kodlar.zip"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[#8C2D19] bg-[#FCFBF8] px-4 text-xs font-semibold text-[#8C2D19] hover:bg-[#8C2D19] hover:text-[#FCFBF8] transition-colors whitespace-nowrap shrink-0"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kod Paketi (.zip)</span>
          </a>

          <a
            href="/api/export-project-zip?mode=full"
            download="mehmet-akif-belgesel-tam-proje.zip"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1C1917] px-4 text-xs font-semibold text-[#FCFBF8] hover:bg-[#292524] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tam Proje — Görseller Dâhil (.zip)</span>
          </a>
        </div>
      </div>
    </div>
  );
}
