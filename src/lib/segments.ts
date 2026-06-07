import type { Segment } from "./types";

export const BEATS_PER_SEGMENT = 8;

/**
 * 参数驱动地推导整首歌的八拍分段。
 * @param beatOffset 以「拍」为单位的相位平移，为未来手动校准预留。MVP 固定为 0。
 */
export function deriveSegments(
  bpm: number,
  offset: number,
  duration: number,
  beatOffset = 0,
): Segment[] {
  if (!bpm || bpm <= 0 || !duration || duration <= 0) return [];
  const spb = 60 / bpm;
  const segLen = spb * BEATS_PER_SEGMENT;
  // 第 1 拍（count "1"）的参考时间，可被 beatOffset 平移
  const phase = offset + beatOffset * spb;
  // 让分段从 t=0 开始覆盖整首歌：找到第一个 <=0 附近的八拍起点
  const firstN = Math.floor((0 - phase) / segLen);

  const segments: Segment[] = [];
  let num = 1;
  for (
    let origin = phase + firstN * segLen;
    origin < duration - spb * 0.25;
    origin += segLen
  ) {
    const start = Math.max(0, origin);
    const end = Math.min(duration, origin + segLen);
    if (end - start < spb * 0.5) continue; // 丢弃过短的碎片段
    const beats: number[] = [];
    for (let b = 0; b < BEATS_PER_SEGMENT; b++) {
      beats.push(origin + b * spb);
    }
    segments.push({ num, start, end, origin, spb, beats });
    num++;
  }
  return segments;
}

export function findSegmentIndex(segments: Segment[], t: number): number {
  for (let i = 0; i < segments.length; i++) {
    if (t >= segments[i].start && t < segments[i].end) return i;
  }
  if (segments.length && t >= segments[segments.length - 1].end) {
    return segments.length - 1;
  }
  return segments.length ? 0 : -1;
}

/** 当前时间落在某段内时，返回正在响的拍（0-7）。 */
export function activeBeatInSegment(seg: Segment, t: number): number {
  const idx = Math.floor((t - seg.origin) / seg.spb);
  return Math.max(0, Math.min(BEATS_PER_SEGMENT - 1, idx));
}
