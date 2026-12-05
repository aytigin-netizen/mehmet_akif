import type {
  ColorGrade,
  DocumentaryScene,
  KenBurnsMotion,
  ScenePlate,
} from "../types/documentary";

export interface SubtitleCue {
  text: string;
  startSec: number;
  endSec: number;
  isPoem?: boolean;
}

export function getVoiceStartOffset(scene: DocumentaryScene): number {
  if (scene.fadeFromBlackSec) {
    return Math.min(2.2, scene.fadeFromBlackSec * 0.55);
  }
  return 0.5;
}

export function getPoemStartOffset(scene: DocumentaryScene): number {
  const voiceOffset = getVoiceStartOffset(scene);
  const duration = Math.max(5, scene.endSec - scene.startSec);
  const voiceDur =
    scene.voiceAudioDurationSec ??
    Math.max(4, duration - voiceOffset - (scene.poemBreak ? 16 : 2));
  return voiceOffset + voiceDur + 0.8;
}

function splitIntoSubtitleChunks(text: string): string[] {
  const paragraphs = text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const para of paragraphs) {
    // Split at sentence endings while keeping punctuation
    const sentences = para
      .split(/(?<=[.!?…])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);

    let buffer = "";
    for (const sentence of sentences) {
      if (!buffer) {
        buffer = sentence;
      } else if (buffer.length + sentence.length + 1 <= 115) {
        buffer = `${buffer} ${sentence}`;
      } else {
        chunks.push(buffer);
        buffer = sentence;
      }
    }
    if (buffer) chunks.push(buffer);
  }
  return chunks;
}

export function buildSubtitleCues(scene: DocumentaryScene): SubtitleCue[] {
  const duration = Math.max(5, scene.endSec - scene.startSec);
  const voiceOffset = getVoiceStartOffset(scene);
  const narrationChunks = splitIntoSubtitleChunks(scene.narration);

  const narrationChars = narrationChunks.reduce((sum, c) => sum + c.length, 0);
  const cues: SubtitleCue[] = [];

  if (narrationChars > 0) {
    // Use actual spoken WAV duration when available so subtitles lock 1:1 with voiceover
    const spokenWindow = scene.voiceAudioDurationSec
      ? scene.voiceAudioDurationSec
      : Math.max(
          4,
          duration - voiceOffset - (scene.poemBreak ? 16 : 1.5)
        );

    let cursor = voiceOffset;
    for (const chunk of narrationChunks) {
      const share = (chunk.length / narrationChars) * spokenWindow;
      cues.push({
        text: chunk,
        startSec: cursor,
        endSec: cursor + share,
      });
      cursor += share;
    }
  }

  if (scene.poemBreak) {
    const poemLines = scene.poemBreak
      .split(/\n+/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (poemLines.length > 0) {
      const poemStart = getPoemStartOffset(scene);
      const poemDur =
        scene.poemAudioDurationSec ??
        Math.max(8, duration - poemStart - 1.5);
      // Show 2-line stanzas if 4 lines, otherwise whole poem
      if (poemLines.length >= 4) {
        const half = Math.ceil(poemLines.length / 2);
        const firstHalf = poemLines.slice(0, half).join("\n");
        const secondHalf = poemLines.slice(half).join("\n");
        const mid = poemStart + poemDur * 0.5;
        cues.push({
          text: firstHalf,
          startSec: poemStart,
          endSec: mid,
          isPoem: true,
        });
        cues.push({
          text: secondHalf,
          startSec: mid,
          endSec: poemStart + poemDur,
          isPoem: true,
        });
      } else {
        cues.push({
          text: poemLines.join("\n"),
          startSec: poemStart,
          endSec: poemStart + poemDur,
          isPoem: true,
        });
      }
    }
  }

  return cues;
}

function getCssFilterForGrade(grade: ColorGrade): string {
  switch (grade) {
    case "sepia":
      return "sepia(0.68) contrast(1.08) brightness(0.92) saturate(0.82)";
    case "bw":
      return "grayscale(1) contrast(1.18) brightness(0.95)";
    case "warm-cinema":
      return "sepia(0.22) contrast(1.08) saturate(1.06) brightness(0.95)";
    case "natural":
    default:
      return "contrast(1.04) brightness(0.97)";
  }
}

function drawCoverWithKenBurns(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  progress: number,
  plate: ScenePlate,
  alpha: number
) {
  if (!img.complete || img.naturalWidth === 0) return;

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const canvasRatio = width / height;

  let baseW = width;
  let baseH = height;
  if (imgRatio > canvasRatio) {
    baseH = height;
    baseW = height * imgRatio;
  } else {
    baseW = width;
    baseH = width / imgRatio;
  }

  const focalZoom = plate.focal?.zoom ?? 1.0;
  const focalX = plate.focal?.x ?? 0.5;
  const focalY = plate.focal?.y ?? 0.5;

  let motionScale = 1.0;
  let panOffsetX = 0;
  let panOffsetY = 0;

  const eased = progress * progress * (3 - 2 * progress);
  const motion: KenBurnsMotion = plate.motion;

  switch (motion) {
    case "slow-zoom-in":
      motionScale = 1.0 + eased * 0.11;
      break;
    case "slow-zoom-out":
      motionScale = 1.11 - eased * 0.1;
      break;
    case "pan-left":
      motionScale = 1.09;
      panOffsetX = (0.5 - eased) * width * 0.055;
      break;
    case "pan-right":
      motionScale = 1.09;
      panOffsetX = (eased - 0.5) * width * 0.055;
      break;
  }

  const totalScale = focalZoom * motionScale;
  const drawW = baseW * totalScale;
  const drawH = baseH * totalScale;

  // Position image so focal point (focalX, focalY) stays centered, clamped to edges
  let x = width / 2 - focalX * drawW + panOffsetX;
  let y = height / 2 - focalY * drawH + panOffsetY;

  x = Math.min(0, Math.max(width - drawW, x));
  y = Math.min(0, Math.max(height - drawH, y));

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.drawImage(img, x, y, drawW, drawH);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

export function renderSceneFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: DocumentaryScene,
  localTimeSec: number,
  loadedImages: Map<string, HTMLImageElement>,
  cues: SubtitleCue[]
) {
  const duration = Math.max(1, scene.endSec - scene.startSec);
  const clampedTime = Math.max(0, Math.min(duration, localTimeSec));
  const sceneProgress = clampedTime / duration;

  // Base dark canvas
  ctx.save();
  ctx.fillStyle = "#0e0c0a";
  ctx.fillRect(0, 0, width, height);

  // Plates & crossfades
  const plates = scene.plates;
  if (plates.length > 0) {
    if (plates.length === 1) {
      const p = plates[0];
      const img = loadedImages.get(p.src);
      if (img) {
        ctx.save();
        ctx.filter = getCssFilterForGrade(p.grade ?? scene.colorGrade);
        drawCoverWithKenBurns(ctx, img, width, height, sceneProgress, p, 1);
        ctx.restore();
      }
    } else {
      const slotDuration = duration / plates.length;
      const crossfadeDuration = Math.min(1.6, slotDuration * 0.22);
      const activeIdx = Math.min(
        plates.length - 1,
        Math.floor(clampedTime / slotDuration)
      );
      const slotStart = activeIdx * slotDuration;
      const slotLocal = clampedTime - slotStart;
      const slotProgress = Math.min(1, slotLocal / slotDuration);

      const currentPlate = plates[activeIdx];
      const currentImg = loadedImages.get(currentPlate.src);

      if (activeIdx > 0 && slotLocal < crossfadeDuration) {
        const prevPlate = plates[activeIdx - 1];
        const prevImg = loadedImages.get(prevPlate.src);
        const fadeRatio = slotLocal / crossfadeDuration;
        if (prevImg) {
          ctx.save();
          ctx.filter = getCssFilterForGrade(
            prevPlate.grade ?? scene.colorGrade
          );
          drawCoverWithKenBurns(ctx, prevImg, width, height, 1, prevPlate, 1);
          ctx.restore();
        }
        if (currentImg) {
          ctx.save();
          ctx.filter = getCssFilterForGrade(
            currentPlate.grade ?? scene.colorGrade
          );
          drawCoverWithKenBurns(
            ctx,
            currentImg,
            width,
            height,
            slotProgress,
            currentPlate,
            fadeRatio
          );
          ctx.restore();
        }
      } else if (currentImg) {
        ctx.save();
        ctx.filter = getCssFilterForGrade(
          currentPlate.grade ?? scene.colorGrade
        );
        drawCoverWithKenBurns(
          ctx,
          currentImg,
          width,
          height,
          slotProgress,
          currentPlate,
          1
        );
        ctx.restore();
      }
    }
  }

  // Vignette
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    width * 0.28,
    width / 2,
    height / 2,
    width * 0.72
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(8,6,5,0.68)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Subtle archival film grain
  if (scene.filmGrain > 0.02) {
    ctx.save();
    const grainCount = Math.floor(scene.filmGrain * 180);
    const seed = Math.floor(clampedTime * 24);
    for (let i = 0; i < grainCount; i++) {
      const rx =
        (((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1) + 1) % 1;
      const ry =
        (((Math.sin(seed * 93.9898 + i * 19.133) * 24634.6345) % 1) + 1) % 1;
      ctx.fillStyle =
        i % 2 === 0 ? "rgba(255,248,235,0.08)" : "rgba(15,12,10,0.12)";
      ctx.fillRect(rx * width, ry * height, 2, 2);
    }
    ctx.restore();
  }

  // Fade from black (e.g., Sahne 1 opening)
  if (scene.fadeFromBlackSec && clampedTime < scene.fadeFromBlackSec) {
    const blackAlpha = 1 - clampedTime / scene.fadeFromBlackSec;
    ctx.fillStyle = `rgba(6,5,4,${Math.max(0, Math.min(1, blackAlpha))})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Ending fade-out on final seconds of Sahne 7
  if (scene.id === 7 && duration - clampedTime < 2.5) {
    const outAlpha = 1 - Math.max(0, duration - clampedTime) / 2.5;
    ctx.fillStyle = `rgba(6,5,4,${Math.min(0.85, outAlpha * 0.85)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Letterbox cinematic bars
  const barHeight = scene.letterbox ? Math.round(height * 0.085) : 0;
  if (barHeight > 0) {
    ctx.fillStyle = "#090807";
    ctx.fillRect(0, 0, width, barHeight);
    ctx.fillRect(0, height - barHeight, width, barHeight);
  }

  // Screen Text Overlay (Ekran yazısı)
  let centerTitleOverlayActive = false;
  if (scene.screenText) {
    const { showAtSec, durationSec, heading, subheading, footer, position } =
      scene.screenText;
    if (clampedTime >= showAtSec && clampedTime <= showAtSec + durationSec) {
      if (position === "center") centerTitleOverlayActive = true;
      const localOverlayTime = clampedTime - showAtSec;
      const fadeIn = Math.min(1, localOverlayTime / 1.1);
      const fadeOut = Math.min(
        1,
        (showAtSec + durationSec - clampedTime) / 1.1
      );
      const overlayAlpha = Math.max(0, Math.min(fadeIn, fadeOut));

      ctx.save();
      ctx.globalAlpha = overlayAlpha;

      if (position === "center") {
        ctx.fillStyle = "rgba(10,8,7,0.62)";
        ctx.fillRect(0, barHeight, width, height - barHeight * 2);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const headingSize = Math.round(width * 0.044);
        ctx.font = `600 ${headingSize}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillStyle = "#F7F3EA";
        ctx.fillText(heading, width / 2, height / 2 - (footer ? 36 : 16));

        ctx.strokeStyle = "rgba(214, 178, 114, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(width / 2 - width * 0.09, height / 2 + 8);
        ctx.lineTo(width / 2 + width * 0.09, height / 2 + 8);
        ctx.stroke();

        if (subheading) {
          const subSize = Math.round(width * 0.02);
          ctx.font = `500 ${subSize}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = "#E6DEC8";
          ctx.fillText(subheading, width / 2, height / 2 + 40);
        }
        if (footer) {
          const footSize = Math.round(width * 0.017);
          ctx.font = `italic 500 ${footSize}px "Cormorant Garamond", Georgia, serif`;
          ctx.fillStyle = "#D6B272";
          ctx.fillText(footer, width / 2, height / 2 + 78);
        }
      } else {
        const padX = Math.round(width * 0.06);
        const baseY = height - barHeight - Math.round(height * 0.16);
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(12,10,8,0.68)";
        ctx.fillRect(padX - 18, baseY - 38, Math.round(width * 0.34), 76);

        ctx.font = `600 ${Math.round(
          width * 0.024
        )}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillStyle = "#F7F3EA";
        ctx.fillText(heading, padX, baseY - 12);
        if (subheading) {
          ctx.font = `400 ${Math.round(
            width * 0.014
          )}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillStyle = "#D8CEBA";
          ctx.fillText(subheading, padX, baseY + 18);
        }
      }

      ctx.restore();
    }
  }

  // Subtitles
  if (scene.showSubtitles && !centerTitleOverlayActive) {
    const activeCue = cues.find(
      (c) => clampedTime >= c.startSec && clampedTime <= c.endSec
    );
    if (activeCue) {
      const cueFadeIn = Math.min(1, (clampedTime - activeCue.startSec) / 0.25);
      const cueFadeOut = Math.min(1, (activeCue.endSec - clampedTime) / 0.25);
      const cueAlpha = Math.max(0, Math.min(cueFadeIn, cueFadeOut));

      ctx.save();
      ctx.globalAlpha = cueAlpha;

      const scrimTop = height - barHeight - Math.round(height * 0.24);
      const scrimGrad = ctx.createLinearGradient(
        0,
        scrimTop,
        0,
        height - barHeight
      );
      scrimGrad.addColorStop(0, "rgba(8,7,6,0)");
      scrimGrad.addColorStop(1, "rgba(8,7,6,0.82)");
      ctx.fillStyle = scrimGrad;
      ctx.fillRect(0, scrimTop, width, height - barHeight - scrimTop);

      const fontSize = activeCue.isPoem
        ? Math.round(width * 0.019)
        : Math.round(width * 0.0185);
      ctx.font = activeCue.isPoem
        ? `italic 600 ${fontSize}px "Cormorant Garamond", Georgia, serif`
        : `500 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";

      const maxTextWidth = width * 0.78;
      const lines = wrapTextLines(ctx, activeCue.text, maxTextWidth);
      const lineHeight = Math.round(fontSize * 1.42);
      const bottomMargin = barHeight + Math.round(height * 0.042);

      ctx.shadowColor = "rgba(0,0,0,0.85)";
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = activeCue.isPoem ? "#F3E5C2" : "#F8F6F1";

      for (let i = 0; i < lines.length; i++) {
        const y = height - bottomMargin - (lines.length - 1 - i) * lineHeight;
        ctx.fillText(lines[i], width / 2, y);
      }
      ctx.restore();
    }
  }

  ctx.restore();
}
