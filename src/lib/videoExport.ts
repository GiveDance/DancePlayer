import type { Marker, MarkerColor } from "./types";
import { formatTime } from "./format";

export interface ExportOverlayOptions {
  mirror: boolean;
  beatDots: boolean;
  markers: boolean;
}

export interface ExportParams {
  src: string; // objectURL
  bpm: number;
  offset: number;
  markers: Marker[];
  options: ExportOverlayOptions;
  onProgress?: (ratio: number) => void;
  signal?: AbortSignal;
}

export interface ExportResult {
  blob: Blob;
  ext: "mp4" | "webm";
}

const MARKER_HEX: Record<MarkerColor, string> = {
  yellow: "#fde047",
  white: "#ffffff",
  pink: "#f9a8d4",
  blue: "#60a5fa",
  green: "#6ee7b7",
};

const DISPLAY = 4.5;
const MAX_W = 1920;

export class ExportUnsupportedError extends Error {
  constructor() {
    super("EXPORT_UNSUPPORTED");
    this.name = "ExportUnsupportedError";
  }
}
export class ExportAbortedError extends Error {
  constructor() {
    super("EXPORT_ABORTED");
    this.name = "ExportAbortedError";
  }
}

/** 选择导出容器，优先 MP4(H.264)，否则回退 WebM。 */
function pickMime(): { mime: string; ext: "mp4" | "webm" } | null {
  const candidates: { mime: string; ext: "mp4" | "webm" }[] = [
    { mime: 'video/mp4;codecs="avc1.640029,mp4a.40.2"', ext: "mp4" },
    { mime: "video/mp4;codecs=avc1.640029", ext: "mp4" },
    { mime: "video/mp4", ext: "mp4" },
    { mime: "video/webm;codecs=vp9,opus", ext: "webm" },
    { mime: "video/webm;codecs=vp8,opus", ext: "webm" },
    { mime: "video/webm", ext: "webm" },
  ];
  for (const c of candidates) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(c.mime)) {
      return c;
    }
  }
  return null;
}

export function canExport(): boolean {
  return (
    typeof MediaRecorder !== "undefined" &&
    typeof HTMLCanvasElement.prototype.captureStream === "function" &&
    pickMime() !== null
  );
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBeatDots(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  bpm: number,
  offset: number,
) {
  const spb = 60 / bpm;
  const gi = Math.floor((t - offset) / spb);
  const local = ((gi % 8) + 8) % 8;

  const r = Math.max(5, h * 0.013);
  const gap = r * 3.4;
  const totalW = gap * 7;
  const padX = r * 2.2;
  const padY = r * 1.6;
  const labelH = r * 1.8;
  const boxW = totalW + r * 2 + padX * 2;
  const boxH = r * 2 + labelH + padY * 2;
  const boxX = w / 2 - boxW / 2;
  const boxY = h * 0.04;
  const cx0 = w / 2 - totalW / 2;
  const cy = boxY + padY + r;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, boxX, boxY, boxW, boxH, r * 1.4);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${r * 1.25}px sans-serif`;
  for (let i = 0; i < 8; i++) {
    const x = cx0 + i * gap;
    const active = i === local;
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    if (active) {
      ctx.fillStyle = "#3b82f6";
      ctx.shadowColor = "rgba(59,130,246,0.8)";
      ctx.shadowBlur = r * 1.5;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.lineWidth = Math.max(1, r * 0.16);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.stroke();
    }
    ctx.fillStyle = active ? "#93c5fd" : "rgba(255,255,255,0.45)";
    ctx.fillText(String(i + 1), x, cy + r + labelH * 0.6);
  }
  ctx.restore();
}

function drawMarkers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  markers: Marker[],
) {
  const active = markers.filter((m) => t >= m.time && t < m.time + DISPLAY);
  if (!active.length) return;

  const fontSize = Math.max(13, h * 0.026);
  const padX = fontSize * 0.8;
  const padY = fontSize * 0.5;
  const gapY = fontSize * 0.6;
  const rowH = fontSize + padY * 2;
  let y = h * 0.18;

  ctx.save();
  ctx.textBaseline = "middle";
  for (const m of active) {
    const ts = formatTime(m.time);
    const seg: { text: string; color: string; bold: boolean }[] = [
      { text: ts, color: MARKER_HEX[m.color], bold: false },
    ];
    if (m.label) seg.push({ text: m.label, color: "#ffffff", bold: true });
    if (m.text) seg.push({ text: m.text, color: "rgba(255,255,255,0.92)", bold: false });

    // 量取总宽
    let contentW = 0;
    const gapBetween = fontSize * 0.45;
    for (let i = 0; i < seg.length; i++) {
      ctx.font = `${seg[i].bold ? "700" : "500"} ${fontSize}px sans-serif`;
      contentW += ctx.measureText(seg[i].text).width;
      if (i < seg.length - 1) contentW += gapBetween;
    }
    const boxW = contentW + padX * 2;
    const boxX = w / 2 - boxW / 2;

    ctx.fillStyle = "rgba(0,0,0,0.62)";
    roundRect(ctx, boxX, y, boxW, rowH, rowH / 2);
    ctx.fill();

    let x = boxX + padX;
    ctx.textAlign = "left";
    for (let i = 0; i < seg.length; i++) {
      ctx.font = `${seg[i].bold ? "700" : "500"} ${fontSize}px sans-serif`;
      ctx.fillStyle = seg[i].color;
      ctx.fillText(seg[i].text, x, y + rowH / 2);
      x += ctx.measureText(seg[i].text).width + gapBetween;
    }
    y += rowH + gapY;
  }
  ctx.restore();
}

/**
 * 在浏览器本地把叠加图层「烧录」进视频并导出。实时录制，耗时约等于视频时长。
 */
export async function exportVideoWithOverlays(params: ExportParams): Promise<ExportResult> {
  const picked = pickMime();
  if (!picked || typeof HTMLCanvasElement.prototype.captureStream !== "function") {
    throw new ExportUnsupportedError();
  }
  const { src, bpm, offset, markers, options, onProgress, signal } = params;

  const video = document.createElement("video");
  video.src = src;
  video.muted = false;
  video.playsInline = true;
  video.preload = "auto";

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("LOAD_FAILED"));
  });

  const vw = video.videoWidth || 1280;
  const vh = video.videoHeight || 720;
  const scale = Math.min(1, MAX_W / vw);
  const w = Math.round(vw * scale);
  const h = Math.round(vh * scale);
  const duration = video.duration || 0;

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // 音频：经 Web Audio 捕获，但不连扬声器（导出时静音）
  let audioCtx: AudioContext | null = null;
  let audioTrack: MediaStreamTrack | null = null;
  try {
    audioCtx = new AudioContext();
    await audioCtx.resume().catch(() => {});
    const srcNode = audioCtx.createMediaElementSource(video);
    const dest = audioCtx.createMediaStreamDestination();
    srcNode.connect(dest);
    audioTrack = dest.stream.getAudioTracks()[0] ?? null;
  } catch {
    audioTrack = null;
  }

  const canvasStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
  if (audioTrack) tracks.push(audioTrack);
  const stream = new MediaStream(tracks);

  const recorder = new MediaRecorder(stream, {
    mimeType: picked.mime,
    videoBitsPerSecond: 8_000_000,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };

  let raf = 0;
  let aborted = false;

  const draw = () => {
    const t = video.currentTime;
    ctx.save();
    if (options.mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, w, h);
    ctx.restore();
    if (options.beatDots) drawBeatDots(ctx, w, h, t, bpm, offset);
    if (options.markers) drawMarkers(ctx, w, h, t, markers);
    if (duration) onProgress?.(Math.min(1, t / duration));
    raf = requestAnimationFrame(draw);
  };

  const cleanup = () => {
    cancelAnimationFrame(raf);
    video.pause();
    video.removeAttribute("src");
    video.load();
    audioCtx?.close().catch(() => {});
  };

  const result = new Promise<ExportResult>((resolve, reject) => {
    recorder.onstop = () => {
      cleanup();
      if (aborted) {
        reject(new ExportAbortedError());
        return;
      }
      resolve({ blob: new Blob(chunks, { type: picked.mime.split(";")[0] }), ext: picked.ext });
    };
    recorder.onerror = () => {
      cleanup();
      reject(new Error("RECORD_FAILED"));
    };
  });

  const stop = () => {
    if (recorder.state !== "inactive") recorder.stop();
  };

  signal?.addEventListener("abort", () => {
    aborted = true;
    stop();
  });
  video.onended = () => {
    onProgress?.(1);
    stop();
  };

  recorder.start();
  draw();
  await video.play();

  return result;
}
