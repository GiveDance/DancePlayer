import { guess } from "web-audio-beat-detector";
import type { BeatAnalysis } from "./types";

export type AnalyzeStage = "decode" | "detect" | "segment";

export class AudioDecodeError extends Error {
  constructor() {
    super("AUDIO_DECODE_FAILED");
    this.name = "AudioDecodeError";
  }
}

/**
 * 本地音频节拍检测。完全在浏览器内运行，音频不外传。
 * 解码使用 22050Hz 单声道目标采样率以控制内存（15 分钟视频仍可能占用上百 MB）。
 * web-audio-beat-detector 的 guess() 基于 OfflineAudioContext 渲染，异步执行，不会硬卡死主线程。
 */
export async function analyzeAudio(
  file: File,
  onStage?: (stage: AnalyzeStage) => void,
): Promise<BeatAnalysis> {
  onStage?.("decode");
  const arrayBuffer = await file.arrayBuffer();

  const AudioCtx: typeof AudioContext =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  let ctx: AudioContext;
  try {
    ctx = new AudioCtx({ sampleRate: 22050 });
  } catch {
    ctx = new AudioCtx();
  }

  let audioBuffer: AudioBuffer;
  try {
    // decodeAudioData 解码失败 => 该视频音轨编码浏览器不支持
    audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  } catch {
    await ctx.close().catch(() => {});
    throw new AudioDecodeError();
  }

  onStage?.("detect");
  let bpm = 120;
  let offset = 0;
  try {
    const res = await guess(audioBuffer);
    bpm = res.bpm;
    offset = res.offset;
  } catch {
    // 检测失败时回退到 120 BPM / 0 偏移，保证流程不中断
    bpm = 120;
    offset = 0;
  }

  await ctx.close().catch(() => {});
  onStage?.("segment");

  return { bpm, offset };
}
