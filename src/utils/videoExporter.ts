import type { DocumentaryScene } from "../types/documentary";
import { startAmbientSoundscape } from "./audioEngine";
import {
  buildSubtitleCues,
  getPoemStartOffset,
  getVoiceStartOffset,
  renderSceneFrame,
} from "./canvasRenderer";

export interface ExportProgress {
  phase: "loading" | "recording" | "finalizing";
  percent: number;
  currentSceneTitle: string;
  elapsedSec: number;
  totalSec: number;
}

async function preloadSceneImages(
  scenes: DocumentaryScene[]
): Promise<Map<string, HTMLImageElement>> {
  const uniqueSrcs = new Set<string>();
  scenes.forEach((s) => s.plates.forEach((p) => uniqueSrcs.add(p.src)));

  const loaded = new Map<string, HTMLImageElement>();
  await Promise.all(
    Array.from(uniqueSrcs).map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            loaded.set(src, img);
            resolve();
          };
          img.onerror = () => resolve();
          img.src = src;
        })
    )
  );
  return loaded;
}

async function decodeAudioBuffer(
  ctx: AudioContext,
  url?: string
): Promise<AudioBuffer | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    const buf = await res.arrayBuffer();
    return await ctx.decodeAudioData(buf);
  } catch {
    return null;
  }
}

export async function exportDocumentaryVideo(options: {
  scenes: DocumentaryScene[];
  resolution: "720p" | "1080p";
  playbackSpeed?: number;
  onProgress: (progress: ExportProgress) => void;
  signal?: AbortSignal;
}): Promise<Blob> {
  const { scenes, resolution, onProgress, signal } = options;
  const width = resolution === "1080p" ? 1920 : 1280;
  const height = resolution === "1080p" ? 1080 : 720;

  onProgress({
    phase: "loading",
    percent: 2,
    currentSceneTitle: "Görseller ve sesler hazırlanıyor...",
    elapsedSec: 0,
    totalSec: 1,
  });

  const images = await preloadSceneImages(scenes);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Video dışa aktarım tuvali başlatılamadı.");
  }

  const audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }
  const dest = audioCtx.createMediaStreamDestination();

  // Decode all available voiceovers
  const voiceBuffers = new Map<number, AudioBuffer>();
  const poemBuffers = new Map<number, AudioBuffer>();
  for (const sc of scenes) {
    const vb = await decodeAudioBuffer(audioCtx, sc.voiceAudioUrl);
    if (vb) voiceBuffers.set(sc.id, vb);
    const pb = await decodeAudioBuffer(audioCtx, sc.poemAudioUrl);
    if (pb) poemBuffers.set(sc.id, pb);
  }

  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
    ? "video/webm;codecs=vp9,opus"
    : MediaRecorder.isTypeSupported("video/webm;codecs=vp8,opus")
    ? "video/webm;codecs=vp8,opus"
    : "video/webm";

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: resolution === "1080p" ? 6_000_000 : 3_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const totalSec = scenes.reduce(
    (sum, s) => sum + Math.max(1, s.endSec - s.startSec),
    0
  );

  const recorderStopped = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      reject(new Error("Video kaydı sırasında bir hata oluştu."));
    };
  });

  recorder.start(500);

  let cumulativeStart = 0;

  try {
    for (const scene of scenes) {
      if (signal?.aborted) {
        throw new DOMException("Dışa aktarma iptal edildi.", "AbortError");
      }

      const voiceBuf = voiceBuffers.get(scene.id);
      const poemBuf = poemBuffers.get(scene.id);

      const syncedScene: DocumentaryScene = {
        ...scene,
        voiceAudioDurationSec: voiceBuf?.duration ?? scene.voiceAudioDurationSec,
        poemAudioDurationSec: poemBuf?.duration ?? scene.poemAudioDurationSec,
      };

      const sceneDuration = Math.max(1, syncedScene.endSec - syncedScene.startSec);
      const cues = buildSubtitleCues(syncedScene);
      const voiceOffset = getVoiceStartOffset(syncedScene);
      const poemOffset = getPoemStartOffset(syncedScene);

      const ambientVol = voiceBuf ? 0.08 : 0.22;
      const ambient = startAmbientSoundscape(
        audioCtx,
        dest,
        syncedScene.ambientMode,
        ambientVol
      );

      let voiceSrc: AudioBufferSourceNode | null = null;
      if (voiceBuf) {
        voiceSrc = audioCtx.createBufferSource();
        voiceSrc.buffer = voiceBuf;
        const vGain = audioCtx.createGain();
        vGain.gain.value = 1.0;
        voiceSrc.connect(vGain);
        vGain.connect(dest);
        voiceSrc.start(audioCtx.currentTime + voiceOffset);
      }

      let poemSrc: AudioBufferSourceNode | null = null;
      if (poemBuf) {
        poemSrc = audioCtx.createBufferSource();
        poemSrc.buffer = poemBuf;
        poemSrc.connect(dest);
        poemSrc.start(audioCtx.currentTime + poemOffset);
      }

      const sceneStartAudioTime = audioCtx.currentTime;
      await new Promise<void>((resolve, reject) => {
        const tick = () => {
          if (signal?.aborted) {
            ambient.stop();
            try {
              voiceSrc?.stop();
              poemSrc?.stop();
            } catch {
              // ignore
            }
            reject(new DOMException("Dışa aktarma iptal edildi.", "AbortError"));
            return;
          }

          // Use Web Audio hardware clock so exported audio & video frames match sample-accurately
          const localSec = audioCtx.currentTime - sceneStartAudioTime;
          if (localSec >= sceneDuration) {
            renderSceneFrame(
              ctx,
              width,
              height,
              syncedScene,
              sceneDuration,
              images,
              cues
            );
            ambient.stop();
            try {
              voiceSrc?.stop();
              poemSrc?.stop();
            } catch {
              // ignore
            }
            resolve();
            return;
          }

          renderSceneFrame(
            ctx,
            width,
            height,
            syncedScene,
            localSec,
            images,
            cues
          );
          const totalElapsed = cumulativeStart + localSec;
          onProgress({
            phase: "recording",
            percent: Math.min(98, Math.round((totalElapsed / totalSec) * 100)),
            currentSceneTitle: `${syncedScene.code} — ${syncedScene.title}`,
            elapsedSec: totalElapsed,
            totalSec,
          });

          setTimeout(tick, 33);
        };
        tick();
      });

      cumulativeStart += sceneDuration;
    }

    onProgress({
      phase: "finalizing",
      percent: 99,
      currentSceneTitle: "Video dosyası tamamlanıyor...",
      elapsedSec: totalSec,
      totalSec,
    });

    recorder.stop();
    const finalBlob = await recorderStopped;
    return finalBlob;
  } finally {
    if (recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    await audioCtx.close().catch(() => {});
  }
}

export function buildSrtSubtitles(scenes: DocumentaryScene[]): string {
  const formatTime = (sec: number): string => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.round((sec - Math.floor(sec)) * 1000);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(
      s
    ).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
  };

  let idx = 1;
  let sceneAbsOffset = 0;
  const blocks: string[] = [];
  for (const scene of scenes) {
    const cues = buildSubtitleCues(scene);
    for (const cue of cues) {
      const absStart = sceneAbsOffset + cue.startSec;
      const absEnd = sceneAbsOffset + cue.endSec;
      blocks.push(
        `${idx}\n${formatTime(absStart)} --> ${formatTime(absEnd)}\n${cue.text}\n`
      );
      idx++;
    }
    sceneAbsOffset += Math.max(1, scene.endSec - scene.startSec);
  }
  return blocks.join("\n");
}
