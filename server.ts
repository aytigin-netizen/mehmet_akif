import "dotenv/config";
import { execFile } from "child_process";
import crypto from "crypto";
import express from "express";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { promisify } from "util";
import JSZip from "jszip";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ALLOWED_VOICES = new Set(["Puck", "Charon", "Kore", "Fenrir", "Zephyr"]);

interface RenderedVideoEntry {
  filePath: string;
  filename: string;
  expiresAt: number;
}

const renderedVideos = new Map<string, RenderedVideoEntry>();

interface UploadedAssetEntry {
  buffer: Buffer;
  ext: string;
  expiresAt: number;
}
const uploadedAssets = new Map<string, UploadedAssetEntry>();

// Periodically clean up rendered temp files and uploaded assets after 25 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, entry] of renderedVideos.entries()) {
    if (entry.expiresAt <= now) {
      renderedVideos.delete(id);
      fs.rmSync(path.dirname(entry.filePath), { recursive: true, force: true });
    }
  }
  for (const [id, asset] of uploadedAssets.entries()) {
    if (asset.expiresAt <= now) {
      uploadedAssets.delete(id);
    }
  }
}, 5 * 60 * 1000);

const ttsCache = new Map<
  string,
  { buffer: Buffer; mimeType: string; voiceName: string }
>();

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string };
  let status =
    typeof anyErr?.status === "number" && anyErr.status >= 400
      ? anyErr.status
      : 500;
  let rawMessage = anyErr?.message || "Beklenmeyen bir sunucu hatası oluştu.";

  // Parse nested GoogleGenAI JSON error payloads if present
  if (rawMessage.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed?.error?.code && Number.isFinite(Number(parsed.error.code))) {
        status = Number(parsed.error.code);
      }
      if (typeof parsed?.error?.message === "string") {
        rawMessage = parsed.error.message;
      }
    } catch {
      // keep rawMessage
    }
  }

  if (
    status === 429 ||
    /quota|RESOURCE_EXHAUSTED|rate[- ]limit/i.test(rawMessage)
  ) {
    return {
      status: 429,
      message:
        "Günlük yapay zekâ seslendirme kotası doldu. Mevcut seslerle veya fon müziği + altyazı ile devam edebilir ya da Sahne Stüdyosu'ndan kendi ses dosyanızı yükleyebilirsiniz.",
    };
  }

  return { status, message: rawMessage };
}

async function callGeminiTtsModel(
  model: string,
  text: string,
  chosenVoice: string,
  chosenStyle: string
): Promise<{ buffer: Buffer; mimeType: string; voiceName: string }> {
  const response = await ttsAi.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [
          {
            text: text.trim(),
            speechMetadata: {
              style: chosenStyle,
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: chosenVoice,
          },
        },
      },
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  let base64Audio: string | undefined;
  let mimeType = "audio/wav";
  for (const part of parts) {
    if (part.inlineData?.data) {
      base64Audio = part.inlineData.data;
      if (part.inlineData.mimeType) {
        mimeType = part.inlineData.mimeType;
      }
      break;
    }
  }

  if (!base64Audio) {
    throw new Error("Ses verisi üretilemedi. Lütfen tekrar deneyin.");
  }

  return {
    buffer: Buffer.from(base64Audio, "base64"),
    mimeType,
    voiceName: chosenVoice,
  };
}

async function generateTtsWavBuffer(
  text: string,
  voiceName: string,
  mode: "narration" | "poem",
  style?: string
): Promise<{ buffer: Buffer; mimeType: string; voiceName: string }> {
  const chosenVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : "Charon";
  const chosenStyle =
    typeof style === "string" && style.trim().length > 0
      ? style.trim()
      : mode === "poem"
      ? "Reverent, deeply moving, stately Turkish poetry recitation with calm pauses and solemn dignity"
      : "Solemn, warm, dignified Turkish documentary narrator with measured cinematic pacing and clear Turkish pronunciation";

  const cacheKey = `${chosenVoice}|${mode}|${chosenStyle}|${text.trim()}`;
  const cached = ttsCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let result: { buffer: Buffer; mimeType: string; voiceName: string };
  try {
    result = await callGeminiTtsModel(
      "gemini-3.8-flash-lite-tts",
      text,
      chosenVoice,
      chosenStyle
    );
  } catch (err) {
    const details = extractErrorDetails(err);
    if (details.status === 429) {
      // Try secondary TTS model quota before failing
      result = await callGeminiTtsModel(
        "gemini-3.8-flash-tts",
        text,
        chosenVoice,
        chosenStyle
      );
    } else {
      throw err;
    }
  }

  if (ttsCache.size >= 50) {
    const firstKey = ttsCache.keys().next().value;
    if (firstKey) ttsCache.delete(firstKey);
  }
  ttsCache.set(cacheKey, result);
  return result;
}

async function probeDurationSec(filePath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      filePath,
    ]);
    const parsed = parseFloat(stdout.trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function splitSubtitleChunks(text: string): string[] {
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const para of paragraphs) {
    const sentences = para
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    let buf = "";
    for (const sentence of sentences) {
      if (!buf) {
        buf = sentence;
      } else if (buf.length + sentence.length + 1 <= 105) {
        buf = `${buf} ${sentence}`;
      } else {
        chunks.push(buf);
        buf = sentence;
      }
    }
    if (buf) chunks.push(buf);
  }
  return chunks;
}

function formatAssTime(sec: number): string {
  const safe = Math.max(0, sec);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const cs = Math.min(99, Math.round((safe - Math.floor(safe)) * 100));
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(
    2,
    "0"
  )}.${String(cs).padStart(2, "0")}`;
}

function buildAssSubtitles(
  scene: any,
  width: number,
  height: number,
  voiceOffset: number,
  voiceDur: number,
  poemOffset: number,
  poemDur: number
): string {
  const fontSize = Math.round(height * 0.037);
  const poemFontSize = Math.round(height * 0.04);
  const marginV = scene.letterbox
    ? Math.round(height * 0.115)
    : Math.round(height * 0.06);

  const lines: string[] = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,DejaVu Sans,${fontSize},&H00F8F6F1,&H000000FF,&H00080706,&H96000000,0,0,0,0,100,100,0,0,1,2.2,1.5,2,90,90,${marginV},1`,
    `Style: Poem,DejaVu Serif,${poemFontSize},&H00C2E5F3,&H000000FF,&H00080706,&H96000000,0,1,0,0,100,100,0,0,1,2.2,1.5,2,90,90,${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const overlay = scene.screenText;
  const centerBlocked =
    overlay && overlay.position === "center"
      ? { start: Number(overlay.showAtSec || 0), end: Number(overlay.showAtSec || 0) + Number(overlay.durationSec || 0) }
      : null;

  const chunks = splitSubtitleChunks(scene.narration || "");
  const totalChars = chunks.reduce((s, c) => s + c.length, 0);
  if (totalChars > 0) {
    let cursor = voiceOffset;
    for (const chunk of chunks) {
      const dur = (chunk.length / totalChars) * voiceDur;
      const start = cursor;
      const end = cursor + dur;
      cursor = end;
      if (centerBlocked && start >= centerBlocked.start && end <= centerBlocked.end) {
        continue;
      }
      const clean = chunk.replace(/\r?\n/g, "\\N");
      lines.push(
        `Dialogue: 0,${formatAssTime(start)},${formatAssTime(
          end
        )},Default,,0,0,0,,${clean}`
      );
    }
  }

  if (scene.poemBreak) {
    const poemLines = String(scene.poemBreak)
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (poemLines.length >= 4) {
      const half = Math.ceil(poemLines.length / 2);
      const mid = poemOffset + poemDur * 0.5;
      lines.push(
        `Dialogue: 0,${formatAssTime(poemOffset)},${formatAssTime(
          mid
        )},Poem,,0,0,0,,${poemLines.slice(0, half).join("\\N")}`
      );
      lines.push(
        `Dialogue: 0,${formatAssTime(mid)},${formatAssTime(
          poemOffset + poemDur
        )},Poem,,0,0,0,,${poemLines.slice(half).join("\\N")}`
      );
    } else if (poemLines.length > 0) {
      lines.push(
        `Dialogue: 0,${formatAssTime(poemOffset)},${formatAssTime(
          poemOffset + poemDur
        )},Poem,,0,0,0,,${poemLines.join("\\N")}`
      );
    }
  }

  return lines.join("\n");
}

function getFfmpegGradeFilter(grade: string): string {
  switch (grade) {
    case "sepia":
      return "colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131,eq=contrast=1.06:brightness=-0.03";
    case "bw":
      return "hue=s=0,eq=contrast=1.16:brightness=-0.02";
    case "warm-cinema":
      return "eq=contrast=1.06:saturation=0.92:brightness=-0.02,colorbalance=rs=0.05:gs=0.02:bs=-0.04";
    case "natural":
    default:
      return "eq=contrast=1.03";
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "150mb" }));

  app.post("/api/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar panelinden anahtarı kontrol edin.",
        });
      }

      const {
        text,
        voiceName = "Charon",
        style,
        mode = "narration",
      } = req.body ?? {};
      if (typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Seslendirilecek metin boş olamaz." });
      }
      if (text.length > 4500) {
        return res.status(400).json({
          error:
            "Metin tek seferde seslendirme için çok uzun (en fazla 4500 karakter).",
        });
      }

      const result = await generateTtsWavBuffer(
        text,
        voiceName,
        mode === "poem" ? "poem" : "narration",
        style
      );

      return res.json({
        audioBase64: result.buffer.toString("base64"),
        mimeType: result.mimeType,
        voiceName: result.voiceName,
      });
    } catch (err) {
      console.error("TTS generation error:", err);
      const { status, message } = extractErrorDetails(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post("/api/director", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error:
            "GEMINI_API_KEY yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar panelinden anahtarı kontrol edin.",
        });
      }

      const {
        sceneTitle,
        sceneTimeRange,
        visualDirection,
        narration,
        task,
        customInstruction,
      } = req.body ?? {};
      if (typeof sceneTitle !== "string" || typeof narration !== "string") {
        return res
          .status(400)
          .json({ error: "Sahne başlığı ve seslendirme metni gereklidir." });
      }

      let userPrompt = "";
      if (task === "shot_list") {
        userPrompt = `Aşağıdaki belgesel sahnesi için saniye saniye görsel çekim planı, arşiv fotoğrafı önerileri, kamera hareketi (zoom/pan) ve ses tasarımı notları oluştur.\n\nSahne: ${sceneTitle} (${sceneTimeRange || ""})\nGörsel Yönerge: ${visualDirection || ""}\nSeslendirme Metni:\n${narration}`;
      } else if (task === "pacing_notes") {
        userPrompt = `Aşağıdaki belgesel sahnesi için seslendirme vurguları, nefes/es durakları ([ES]) ve arka plan müzik geçiş notları hazırla.\n\nSahne: ${sceneTitle} (${sceneTimeRange || ""})\nSeslendirme Metni:\n${narration}`;
      } else {
        userPrompt = `Aşağıdaki belgesel sahnesinin seslendirme metnini, verilen yönetmen notuna göre anlamını ve vakur belgesel üslubunu bozmadan yeniden düzenle. Yalnızca düzenlenmiş Türkçe seslendirme metnini döndür.\n\nSahne: ${sceneTitle} (${sceneTimeRange || ""})\nYönetmen Notu: ${customInstruction || "Daha akıcı ve vurgulu okunabilecek şekilde cümle ritmini iyileştir."}\nMevcut Metin:\n${narration}`;
      }

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userPrompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            "Sen Mehmet Âkif Ersoy anma etkinliği için hazırlanan sinematik kısa belgeselin baş yönetmeni ve metin editörüsün. Türkçe dil bilgisine, tarihî doğruluğa ve ağırbaşlı belgesel üslubuna azami özen göster. Yanıtlarını sade, net ve doğrudan uygulanabilir biçimde ver.",
        },
      });

      return res.json({ result: (response.text ?? "").trim() });
    } catch (err) {
      console.error("Director assistant error:", err);
      const { status, message } = extractErrorDetails(err);
      return res.status(status).json({ error: message });
    }
  });

  interface RenderJobState {
    id: string;
    status: "running" | "done" | "error" | "cancelled";
    percent: number;
    message: string;
    cancelled: boolean;
    result?: {
      downloadUrl: string;
      filename: string;
      sizeBytes: number;
      durationSec: number;
      warnings: string[];
    };
    error?: string;
    createdAt: number;
  }

  const renderJobs = new Map<string, RenderJobState>();

  async function runMp4RenderJob(
    scenes: any[],
    resolution: "720p" | "1080p",
    autoVoiceMissing: boolean,
    onProgress: (percent: number, message: string) => void,
    isCancelled: () => boolean
  ) {
    const renderId = crypto.randomUUID();
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "akif-mp4-"));
    const width = resolution === "1080p" ? 1920 : 1280;
    const height = resolution === "1080p" ? 1080 : 720;
    const fps = 24;

    try {
      const sceneClipFiles: string[] = [];
      const warnings: string[] = [];
      let ttsSkippedDueToError = false;
      let totalDurationSec = 0;
      const sceneSpan = 94 / scenes.length;

      for (let sIdx = 0; sIdx < scenes.length; sIdx++) {
        if (isCancelled()) break;
        const scene = scenes[sIdx];
        const basePct = sIdx * sceneSpan;

        onProgress(
          Math.max(2, Math.round(basePct)),
          `${scene.code} — ${scene.title} hazırlanıyor...`
        );

        let voiceFile: string | null = null;
        let voiceDur = 0;
        const voiceOffset = scene.fadeFromBlackSec
          ? Math.min(2.2, scene.fadeFromBlackSec * 0.55)
          : 0.5;

        const resolveAssetOrDataBuffer = (
          val: unknown
        ): { buffer: Buffer; ext: string } | null => {
          if (typeof val !== "string" || !val) return null;
          if (val.startsWith("asset:")) {
            const entry = uploadedAssets.get(val.slice(6));
            return entry ? { buffer: entry.buffer, ext: entry.ext } : null;
          }
          if (val.startsWith("data:")) {
            const [header, b64] = val.split(",");
            if (!b64) return null;
            const ext = header.includes("png")
              ? "png"
              : header.includes("jpeg") || header.includes("jpg")
              ? "jpg"
              : "wav";
            return { buffer: Buffer.from(b64, "base64"), ext };
          }
          return null;
        };

        const resolvedVoice = resolveAssetOrDataBuffer(scene.voiceAudioUrl);
        if (resolvedVoice) {
          voiceFile = path.join(workDir, `voice_${sIdx}.${resolvedVoice.ext}`);
          fs.writeFileSync(voiceFile, resolvedVoice.buffer);
          voiceDur = await probeDurationSec(voiceFile);
        } else if (
          autoVoiceMissing &&
          !ttsSkippedDueToError &&
          process.env.GEMINI_API_KEY &&
          typeof scene.narration === "string" &&
          scene.narration.trim()
        ) {
          onProgress(
            Math.round(basePct + sceneSpan * 0.1),
            `${scene.code} seslendiriliyor...`
          );
          try {
            const tts = await generateTtsWavBuffer(
              scene.narration,
              scene.voiceName || "Charon",
              "narration"
            );
            voiceFile = path.join(workDir, `voice_${sIdx}.wav`);
            fs.writeFileSync(voiceFile, tts.buffer);
            voiceDur = await probeDurationSec(voiceFile);
          } catch (ttsErr) {
            const details = extractErrorDetails(ttsErr);
            ttsSkippedDueToError = true;
            warnings.push(
              details.status === 429
                ? "Günlük otomatik seslendirme kotası dolduğu için seslendirilmemiş sahneler arka plan sesi ve Türkçe altyazıyla oluşturuldu."
                : `Bazı sahnelerde otomatik seslendirme yapılamadı (${details.message}); video fon sesi ve altyazıyla tamamlandı.`
            );
            onProgress(
              Math.round(basePct + sceneSpan * 0.12),
              `${scene.code}: fon müziği ve altyazı ile devam ediliyor...`
            );
          }
        }

        let poemFile: string | null = null;
        let poemDur = 0;
        const resolvedPoem = resolveAssetOrDataBuffer(scene.poemAudioUrl);
        if (resolvedPoem) {
          poemFile = path.join(workDir, `poem_${sIdx}.${resolvedPoem.ext}`);
          fs.writeFileSync(poemFile, resolvedPoem.buffer);
          poemDur = await probeDurationSec(poemFile);
        } else if (
          autoVoiceMissing &&
          !ttsSkippedDueToError &&
          process.env.GEMINI_API_KEY &&
          typeof scene.poemBreak === "string" &&
          scene.poemBreak.trim()
        ) {
          try {
            const ttsPoem = await generateTtsWavBuffer(
              scene.poemBreak,
              scene.voiceName || "Charon",
              "poem"
            );
            poemFile = path.join(workDir, `poem_${sIdx}.wav`);
            fs.writeFileSync(poemFile, ttsPoem.buffer);
            poemDur = await probeDurationSec(poemFile);
          } catch (poemErr) {
            const details = extractErrorDetails(poemErr);
            ttsSkippedDueToError = true;
            if (warnings.length === 0) {
              warnings.push(
                details.status === 429
                  ? "Günlük otomatik seslendirme kotası dolduğu için eksik seslendirmeler yerine fon sesi ve altyazı kullanıldı."
                  : `Şiir bölümü seslendirilemedi; altyazılı olarak eklendi.`
              );
            }
          }
        }

        const plannedDur = Math.max(
          10,
          Number(scene.endSec || 40) - Number(scene.startSec || 0)
        );
        const tailPad = scene.poemBreak
          ? (poemDur || 14) + 2.5
          : scene.screenText
          ? 4
          : 2;
        const effectiveVoiceDur =
          voiceDur > 0 ? voiceDur : Math.max(8, plannedDur - voiceOffset - tailPad);
        const poemOffset = voiceOffset + effectiveVoiceDur + 0.8;
        const neededDur = Math.ceil(
          voiceOffset + effectiveVoiceDur + (scene.poemBreak ? (poemDur || 14) + 2.5 : 2)
        );
        const sceneDuration = Math.max(plannedDur, neededDur);
        totalDurationSec += sceneDuration;

        const plates =
          Array.isArray(scene.plates) && scene.plates.length > 0
            ? scene.plates
            : [
                {
                  src: "/src/assets/images/sahne1_anadolu_bayrak_1796417823459.jpg",
                  motion: "slow-zoom-in",
                },
              ];
        const slotDur = sceneDuration / plates.length;
        const plateClipNames: string[] = new Array(plates.length);
        let platesDone = 0;

        const renderPlateTask = async (pIdx: number) => {
          if (isCancelled()) return;
          const plate = plates[pIdx];
          let imgPath: string;
          const resolvedPlate = resolveAssetOrDataBuffer(plate.src);
          if (resolvedPlate) {
            imgPath = path.join(
              workDir,
              `plate_${sIdx}_${pIdx}.${resolvedPlate.ext}`
            );
            fs.writeFileSync(imgPath, resolvedPlate.buffer);
          } else {
            const rel = String(plate.src || "").replace(/^\/+/, "");
            const candidate = path.join(__dirname, rel);
            imgPath = fs.existsSync(candidate)
              ? candidate
              : path.join(
                  __dirname,
                  "src/assets/images/sahne1_anadolu_bayrak_1796417823459.jpg"
                );
          }

          const plateFrames = Math.max(24, Math.round(slotDur * fps));
          const plateOut = `plateclip_${sIdx}_${pIdx}.mp4`;
          const gradeFilter = getFfmpegGradeFilter(
            plate.grade || scene.colorGrade || "sepia"
          );

          const fx = plate.focal?.x ?? 0.5;
          const fy = plate.focal?.y ?? 0.5;
          const fz = Math.max(1, Math.min(2.2, plate.focal?.zoom ?? 1));

          const preW = Math.round(width * 1.14 * fz);
          const preH = Math.round(height * 1.14 * fz);
          const cropW = Math.round(width * 1.14);
          const cropH = Math.round(height * 1.14);
          const cropX = Math.max(
            0,
            Math.min(preW - cropW, Math.round(fx * preW - cropW / 2))
          );
          const cropY = Math.max(
            0,
            Math.min(preH - cropH, Math.round(fy * preH - cropH / 2))
          );

          let zpExpr = `z='min(zoom+0.0005,1.12)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
          if (plate.motion === "slow-zoom-out") {
            zpExpr = `z='if(lte(on,1),1.12,max(1.0,zoom-0.0005))':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'`;
          } else if (plate.motion === "pan-left") {
            zpExpr = `z='1.10':x='max(0,(iw-iw/zoom)*(1-on/${plateFrames}))':y='ih/2-(ih/zoom/2)'`;
          } else if (plate.motion === "pan-right") {
            zpExpr = `z='1.10':x='min(iw-iw/zoom,(iw-iw/zoom)*(on/${plateFrames}))':y='ih/2-(ih/zoom/2)'`;
          }

          const fadeFilter =
            plates.length > 1
              ? `,fade=t=in:st=0:d=0.45,fade=t=out:st=${Math.max(
                  0.1,
                  slotDur - 0.45
                ).toFixed(2)}:d=0.45`
              : "";

          const vf = `scale=${preW}:${preH}:force_original_aspect_ratio=increase,crop=${cropW}:${cropH}:${cropX}:${cropY},zoompan=${zpExpr}:d=${plateFrames}:s=${width}x${height}:fps=${fps},${gradeFilter}${fadeFilter},format=yuv420p`;

          await execFileAsync(
            "ffmpeg",
            [
              "-y",
              "-i",
              imgPath,
              "-t",
              slotDur.toFixed(2),
              "-vf",
              vf,
              "-c:v",
              "libx264",
              "-preset",
              "ultrafast",
              "-crf",
              "21",
              "-threads",
              "1",
              plateOut,
            ],
            { cwd: workDir, maxBuffer: 20 * 1024 * 1024 }
          );

          plateClipNames[pIdx] = plateOut;
          platesDone++;
          onProgress(
            Math.min(
              93,
              Math.round(
                basePct + sceneSpan * (0.15 + 0.55 * (platesDone / plates.length))
              )
            ),
            `${scene.code} · Kare ${platesDone}/${plates.length} hazır...`
          );
        };

        // Run 2 plates in parallel to utilize both vCPUs
        for (let i = 0; i < plates.length; i += 2) {
          if (isCancelled()) break;
          const batch = [renderPlateTask(i)];
          if (i + 1 < plates.length) batch.push(renderPlateTask(i + 1));
          await Promise.all(batch);
        }

        if (isCancelled()) break;

        const concatFile = `concat_${sIdx}.txt`;
        fs.writeFileSync(
          path.join(workDir, concatFile),
          plateClipNames.map((n) => `file '${n}'`).join("\n")
        );
        const rawSceneVideo = `raw_scene_${sIdx}.mp4`;
        await execFileAsync(
          "ffmpeg",
          [
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            concatFile,
            "-c:v",
            "copy",
            rawSceneVideo,
          ],
          { cwd: workDir, maxBuffer: 20 * 1024 * 1024 }
        );

        onProgress(
          Math.min(94, Math.round(basePct + sceneSpan * 0.78)),
          `${scene.code} altyazı ve ses miksajı tamamlanıyor...`
        );

        const vFilters: string[] = [];
        if (scene.fadeFromBlackSec) {
          vFilters.push(`fade=t=in:st=0:d=${Number(scene.fadeFromBlackSec)}`);
        }
        if (scene.id === 7) {
          vFilters.push(
            `fade=t=out:st=${Math.max(0, sceneDuration - 2.2).toFixed(2)}:d=2.2`
          );
        }

        if (scene.showSubtitles !== false) {
          const assContent = buildAssSubtitles(
            scene,
            width,
            height,
            voiceOffset,
            effectiveVoiceDur,
            poemOffset,
            poemDur || 14
          );
          const assName = `subs_${sIdx}.ass`;
          fs.writeFileSync(path.join(workDir, assName), assContent, "utf-8");
          vFilters.push(`ass=${assName}`);
        }

        if (scene.letterbox !== false) {
          const barH = Math.round(height * 0.08);
          vFilters.push(
            `drawbox=x=0:y=0:w=iw:h=${barH}:color=0x090807:t=fill`,
            `drawbox=x=0:y=ih-${barH}:w=iw:h=${barH}:color=0x090807:t=fill`
          );
        }

        if (scene.screenText && scene.screenText.heading) {
          const stStart = Number(scene.screenText.showAtSec || 0);
          const stDur = Number(scene.screenText.durationSec || 8);
          const stEnd = stStart + stDur;
          const headingTxt = `title_h_${sIdx}.txt`;
          fs.writeFileSync(
            path.join(workDir, headingTxt),
            String(scene.screenText.heading),
            "utf-8"
          );

          if (scene.screenText.position === "center") {
            const barH = scene.letterbox !== false ? Math.round(height * 0.08) : 0;
            vFilters.push(
              `drawbox=x=0:y=${barH}:w=iw:h=ih-${barH * 2}:color=0x110f0d@0.82:t=fill:enable='between(t,${stStart},${stEnd})'`,
              `drawbox=x=iw*0.18:y=ih*0.36:w=iw*0.64:h=2:color=0xd6b272@0.65:t=fill:enable='between(t,${stStart},${stEnd})'`,
              `drawbox=x=iw*0.18:y=ih*0.64:w=iw*0.64:h=2:color=0xd6b272@0.65:t=fill:enable='between(t,${stStart},${stEnd})'`,
              `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf:textfile=${headingTxt}:fontsize=${Math.round(
                height * 0.056
              )}:fontcolor=0xf7f3ea:x=(w-text_w)/2:y=(h/2)-${Math.round(
                height * 0.055
              )}:enable='between(t,${stStart},${stEnd})'`
            );
            if (scene.screenText.subheading) {
              const subTxt = `title_s_${sIdx}.txt`;
              fs.writeFileSync(
                path.join(workDir, subTxt),
                String(scene.screenText.subheading),
                "utf-8"
              );
              vFilters.push(
                `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:textfile=${subTxt}:fontsize=${Math.round(
                  height * 0.028
                )}:fontcolor=0xe6dec8:x=(w-text_w)/2:y=(h/2)+${Math.round(
                  height * 0.025
                )}:enable='between(t,${stStart},${stEnd})'`
              );
            }
            if (scene.screenText.footer) {
              const footTxt = `title_f_${sIdx}.txt`;
              fs.writeFileSync(
                path.join(workDir, footTxt),
                String(scene.screenText.footer),
                "utf-8"
              );
              vFilters.push(
                `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf:textfile=${footTxt}:fontsize=${Math.round(
                  height * 0.023
                )}:fontcolor=0xd6b272:x=(w-text_w)/2:y=(h/2)+${Math.round(
                  height * 0.08
                )}:enable='between(t,${stStart},${stEnd})'`
              );
            }
          } else {
            const boxY = Math.round(height * 0.72);
            const boxX = Math.round(width * 0.06);
            vFilters.push(
              `drawbox=x=${boxX - 18}:y=${boxY - 18}:w=${Math.round(
                width * 0.36
              )}:h=${Math.round(
                height * 0.12
              )}:color=0x0c0a08@0.72:t=fill:enable='between(t,${stStart},${stEnd})'`,
              `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf:textfile=${headingTxt}:fontsize=${Math.round(
                height * 0.036
              )}:fontcolor=0xf7f3ea:x=${boxX}:y=${boxY}:enable='between(t,${stStart},${stEnd})'`
            );
            if (scene.screenText.subheading) {
              const subTxt = `title_s_${sIdx}.txt`;
              fs.writeFileSync(
                path.join(workDir, subTxt),
                String(scene.screenText.subheading),
                "utf-8"
              );
              vFilters.push(
                `drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:textfile=${subTxt}:fontsize=${Math.round(
                  height * 0.022
                )}:fontcolor=0xd8ceba:x=${boxX}:y=${
                  boxY + Math.round(height * 0.045)
                }:enable='between(t,${stStart},${stEnd})'`
              );
            }
          }
        }

        const audioInputs: string[] = [];
        const audioFilterParts: string[] = [];
        const ambientVol = voiceFile ? 0.055 : 0.14;
        const ambientFilter =
          scene.ambientMode === "silent"
            ? `anullsrc=channel_layout=stereo:sample_rate=44100,atrim=0:${sceneDuration}[amb]`
            : scene.ambientMode === "wind-horizon"
            ? `anoisesrc=color=pink:amplitude=0.14:sample_rate=44100:duration=${sceneDuration},bandpass=f=320:w=220,volume=${ambientVol},aformat=channel_layouts=stereo[amb]`
            : `sine=frequency=110:sample_rate=44100:duration=${sceneDuration},lowpass=f=420,volume=${
                ambientVol * 0.55
              },aformat=channel_layouts=stereo[amb]`;

        audioFilterParts.push(ambientFilter);
        const mixLabels = ["[amb]"];

        if (voiceFile) {
          audioInputs.push("-i", voiceFile);
          const vInputIdx = audioInputs.length / 2;
          const delayMs = Math.round(voiceOffset * 1000);
          audioFilterParts.push(
            `[${vInputIdx}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=1.15[v1]`
          );
          mixLabels.push("[v1]");
        }

        if (poemFile) {
          audioInputs.push("-i", poemFile);
          const pInputIdx = audioInputs.length / 2;
          const delayMs = Math.round(poemOffset * 1000);
          audioFilterParts.push(
            `[${pInputIdx}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},volume=1.15[v2]`
          );
          mixLabels.push("[v2]");
        }

        audioFilterParts.push(
          `${mixLabels.join("")}amix=inputs=${mixLabels.length}:duration=first:normalize=0,apad,atrim=0:${sceneDuration}[aout]`
        );

        const finalSceneFile = `final_scene_${sIdx}.mp4`;
        const videoChain = vFilters.length > 0 ? vFilters.join(",") : "null";
        const filterComplex = `[0:v]${videoChain}[vout];${audioFilterParts.join(";")}`;

        await execFileAsync(
          "ffmpeg",
          [
            "-y",
            "-i",
            rawSceneVideo,
            ...audioInputs,
            "-filter_complex",
            filterComplex,
            "-map",
            "[vout]",
            "-map",
            "[aout]",
            "-t",
            String(sceneDuration),
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "24",
            "-maxrate",
            resolution === "1080p" ? "4000k" : "2400k",
            "-bufsize",
            resolution === "1080p" ? "8000k" : "4800k",
            "-threads",
            "0",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "160k",
            finalSceneFile,
          ],
          { cwd: workDir, maxBuffer: 20 * 1024 * 1024 }
        );

        sceneClipFiles.push(finalSceneFile);
      }

      if (isCancelled()) {
        fs.rmSync(workDir, { recursive: true, force: true });
        return null;
      }

      onProgress(96, "Tüm sahneler tek MP4 dosyasında birleştiriliyor...");

      const finalConcatList = path.join(workDir, "final_list.txt");
      fs.writeFileSync(
        finalConcatList,
        sceneClipFiles.map((f) => `file '${f}'`).join("\n")
      );

      const finalFilename = `mehmet-akif-yeni-kurgu-${resolution}.mp4`;
      const finalMp4Path = path.join(workDir, finalFilename);

      await execFileAsync(
        "ffmpeg",
        [
          "-y",
          "-f",
          "concat",
          "-safe",
          "0",
          "-i",
          "final_list.txt",
          "-c",
          "copy",
          "-movflags",
          "+faststart",
          finalFilename,
        ],
        { cwd: workDir, maxBuffer: 20 * 1024 * 1024 }
      );

      const stats = fs.statSync(finalMp4Path);
      renderedVideos.set(renderId, {
        filePath: finalMp4Path,
        filename: finalFilename,
        expiresAt: Date.now() + 25 * 60 * 1000,
      });

      return {
        downloadUrl: `/api/rendered/${renderId}`,
        filename: finalFilename,
        sizeBytes: stats.size,
        durationSec: totalDurationSec,
        warnings,
      };
    } catch (err) {
      fs.rmSync(workDir, { recursive: true, force: true });
      throw err;
    }
  }

  app.post("/api/render-mp4/upload-asset", (req, res) => {
    try {
      const { dataUrl } = req.body ?? {};
      if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) {
        return res.status(400).json({ error: "Geçersiz veri." });
      }
      const [header, b64] = dataUrl.split(",");
      if (!b64) {
        return res.status(400).json({ error: "Boş dosya verisi." });
      }
      const ext = header.includes("png")
        ? "png"
        : header.includes("jpeg") || header.includes("jpg")
        ? "jpg"
        : "wav";
      const assetId = crypto.randomUUID();
      uploadedAssets.set(assetId, {
        buffer: Buffer.from(b64, "base64"),
        ext,
        expiresAt: Date.now() + 25 * 60 * 1000,
      });
      return res.json({ assetRef: `asset:${assetId}` });
    } catch {
      return res.status(500).json({ error: "Dosya yüklenemedi." });
    }
  });

  app.post("/api/render-mp4/start", (req, res) => {
    const {
      scenes = [],
      resolution = "720p",
      autoVoiceMissing = true,
    } = req.body ?? {};

    if (!Array.isArray(scenes) || scenes.length === 0) {
      return res.status(400).json({ error: "Dışa aktarılacak sahne bulunamadı." });
    }

    const jobId = crypto.randomUUID();
    const job: RenderJobState = {
      id: jobId,
      status: "running",
      percent: 1,
      message: "Sunucu video oluşturma kuyruğu başlatılıyor...",
      cancelled: false,
      createdAt: Date.now(),
    };
    renderJobs.set(jobId, job);

    // Clean up stale jobs > 30 mins
    const cutoff = Date.now() - 30 * 60 * 1000;
    for (const [k, v] of renderJobs.entries()) {
      if (v.createdAt < cutoff) renderJobs.delete(k);
    }

    const safeRes = resolution === "1080p" ? "1080p" : "720p";
    void runMp4RenderJob(
      scenes,
      safeRes,
      Boolean(autoVoiceMissing),
      (percent, message) => {
        job.percent = percent;
        job.message = message;
      },
      () => job.cancelled
    )
      .then((result) => {
        if (!result || job.cancelled) {
          job.status = "cancelled";
          job.message = "MP4 oluşturma iptal edildi.";
          return;
        }
        job.status = "done";
        job.percent = 100;
        job.message = "MP4 video tamamlandı.";
        job.result = result;
      })
      .catch((err) => {
        console.error("MP4 background job error:", err);
        const details = extractErrorDetails(err);
        job.status = "error";
        job.error = details.message;
      });

    return res.json({ jobId });
  });

  app.get("/api/render-mp4/status/:jobId", (req, res) => {
    const job = renderJobs.get(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: "Video oluşturma görevi bulunamadı." });
    }
    return res.json({
      status: job.status,
      percent: job.percent,
      message: job.message,
      result: job.result,
      error: job.error,
    });
  });

  app.post("/api/render-mp4/cancel/:jobId", (req, res) => {
    const job = renderJobs.get(req.params.jobId);
    if (job && job.status === "running") {
      job.cancelled = true;
      job.status = "cancelled";
    }
    return res.json({ ok: true });
  });

  app.post("/api/render-mp4", async (req, res) => {
    const {
      scenes = [],
      resolution = "720p",
      autoVoiceMissing = true,
    } = req.body ?? {};

    if (!Array.isArray(scenes) || scenes.length === 0) {
      return res.status(400).json({ error: "Dışa aktarılacak sahne bulunamadı." });
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    const sendEvent = (event: string, data: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      }
    };

    let closed = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    try {
      const safeRes = resolution === "1080p" ? "1080p" : "720p";
      const result = await runMp4RenderJob(
        scenes,
        safeRes,
        Boolean(autoVoiceMissing),
        (percent, message) => sendEvent("progress", { percent, message }),
        () => closed
      );
      if (!result || closed) {
        return res.end();
      }
      sendEvent("done", result);
      return res.end();
    } catch (err) {
      console.error("MP4 render error:", err);
      const details = extractErrorDetails(err);
      sendEvent("error", { error: details.message });
      return res.end();
    }
  });

  app.get("/api/rendered/:id", (req, res) => {
    const entry = renderedVideos.get(req.params.id);
    if (!entry || !fs.existsSync(entry.filePath)) {
      return res.status(404).json({ error: "Video dosyası bulunamadı veya süresi doldu." });
    }
    res.setHeader("Content-Type", "video/mp4");
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${entry.filename}"`
    );
    return res.sendFile(entry.filePath);
  });

  app.get("/api/export-project-zip", async (req, res) => {
    try {
      const includeImages = req.query.mode !== "code";
      const zip = new JSZip();

      const rootFiles = [
        "package.json",
        "index.html",
        "metadata.json",
        "tsconfig.json",
        "vite.config.ts",
        "server.ts",
        ".env.example",
        ".gitignore",
      ];

      for (const file of rootFiles) {
        const fullPath = path.join(__dirname, file);
        if (fs.existsSync(fullPath)) {
          zip.file(file, fs.readFileSync(fullPath));
        }
      }

      const addDirToZip = (dirPath: string, zipFolderPrefix: string) => {
        if (!fs.existsSync(dirPath)) return;
        const entries = fs.readdirSync(dirPath, { withFileTypes: true });
        for (const entry of entries) {
          const full = path.join(dirPath, entry.name);
          const rel = `${zipFolderPrefix}/${entry.name}`;
          if (entry.isDirectory()) {
            if (!includeImages && rel === "src/assets/images") continue;
            addDirToZip(full, rel);
          } else if (entry.isFile()) {
            zip.file(rel, fs.readFileSync(full));
          }
        }
      };

      addDirToZip(path.join(__dirname, "src"), "src");

      const buffer = await zip.generateAsync({
        type: "nodebuffer",
        compression: "DEFLATE",
        compressionOptions: { level: 6 },
      });

      const filename = includeImages
        ? "mehmet-akif-belgesel-tam-proje.zip"
        : "mehmet-akif-belgesel-kodlar.zip";

      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Length", String(buffer.length));
      return res.send(buffer);
    } catch (err) {
      console.error("Project ZIP export error:", err);
      return res.status(500).json({ error: "Proje ZIP paketi oluşturulamadı." });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
