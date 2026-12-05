import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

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

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string };
  const status = typeof anyErr?.status === "number" && anyErr.status >= 400 ? anyErr.status : 500;
  const rawMessage = anyErr?.message || "Beklenmeyen bir sunucu hatası oluştu.";
  return { status, message: rawMessage };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.post("/api/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "GEMINI_API_KEY yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar panelinden anahtarı kontrol edin.",
        });
      }

      const { text, voiceName = "Charon", style, mode = "narration" } = req.body ?? {};
      if (typeof text !== "string" || text.trim().length === 0) {
        return res.status(400).json({ error: "Seslendirilecek metin boş olamaz." });
      }
      if (text.length > 4500) {
        return res.status(400).json({ error: "Metin tek seferde seslendirme için çok uzun (en fazla 4500 karakter)." });
      }

      const chosenVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : "Charon";
      const chosenStyle =
        typeof style === "string" && style.trim().length > 0
          ? style.trim()
          : mode === "poem"
          ? "Reverent, deeply moving, stately Turkish poetry recitation with calm pauses and solemn dignity"
          : "Solemn, warm, dignified Turkish documentary narrator with measured cinematic pacing and clear Turkish pronunciation";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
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
        return res.status(502).json({ error: "Ses verisi üretilemedi. Lütfen tekrar deneyin." });
      }

      return res.json({
        audioBase64: base64Audio,
        mimeType,
        voiceName: chosenVoice,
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
          error: "GEMINI_API_KEY yapılandırılmamış. Lütfen Ayarlar > Gizli Anahtarlar panelinden anahtarı kontrol edin.",
        });
      }

      const { sceneTitle, sceneTimeRange, visualDirection, narration, task, customInstruction } = req.body ?? {};
      if (typeof sceneTitle !== "string" || typeof narration !== "string") {
        return res.status(400).json({ error: "Sahne başlığı ve seslendirme metni gereklidir." });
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
