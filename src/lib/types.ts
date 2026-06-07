// Parameter-driven data model.
// AI 检测只产出 bpm + offset 两个参数；八拍分段、节拍点、循环区间全部由这两个参数推导。
// 未来「八拍起点手动校准」只需开放 beatOffset 参数，UI 自动重算，底层逻辑不变。
export interface BeatAnalysis {
  bpm: number;
  offset: number; // 第 1 拍的时间（秒）
}

export interface Segment {
  num: number; // 1-based 显示序号
  start: number; // 钳制到 [0, duration] 的起点
  end: number; // 钳制到 [0, duration] 的终点
  origin: number; // 未钳制的八拍起点（downbeat 时间），用于推导节拍点
  spb: number; // seconds per beat
  beats: number[]; // 该段内 8 个节拍点时间
}

export type MarkerColor = "yellow" | "white" | "pink" | "blue" | "green";

export interface Marker {
  id: string;
  time: number;
  label: string; // 简短标签，如 "Turn"
  text: string; // 说明文字
  color: MarkerColor;
}

/** 保存在 IndexedDB 中的一支舞蹈的元数据（视频 Blob 单独存储）。 */
export interface SavedDanceMeta {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  bpm: number; // 校准后的节奏，自动保存
  offset: number; // 校准后的第 1 拍位置
  duration: number;
  size: number;
  type: string;
  cover: string | null; // 封面缩略图 dataURL
  markers: Marker[];
}

export const MARKER_COLORS: Record<MarkerColor, { dot: string; text: string; pill: string }> = {
  yellow: { dot: "bg-yellow-400", text: "text-yellow-300", pill: "border-yellow-400/40" },
  white: { dot: "bg-white", text: "text-white", pill: "border-white/40" },
  pink: { dot: "bg-pink-400", text: "text-pink-300", pill: "border-pink-400/40" },
  blue: { dot: "bg-blue-400", text: "text-blue-300", pill: "border-blue-400/40" },
  green: { dot: "bg-emerald-400", text: "text-emerald-300", pill: "border-emerald-400/40" },
};
