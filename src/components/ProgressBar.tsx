"use client";

import { useCallback, useRef, useState } from "react";

interface ProgressBarProps {
  currentTime: number;
  duration: number;
  /** 段边界时间点，渲染为刻度 */
  segmentMarks?: number[];
  onSeek: (t: number) => void;
}

export function ProgressBar({ currentTime, duration, segmentMarks = [], onSeek }: ProgressBarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [hoverT, setHoverT] = useState<number | null>(null);

  const timeFromEvent = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el || !duration) return 0;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      return ratio * duration;
    },
    [duration],
  );

  const pct = duration ? (currentTime / duration) * 100 : 0;
  const displayT = dragging && hoverT != null ? hoverT : currentTime;
  const displayPct = duration ? (displayT / duration) * 100 : 0;

  return (
    <div
      ref={trackRef}
      className="group relative h-5 flex-1 cursor-pointer select-none"
      onPointerDown={(e) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        setDragging(true);
        const t = timeFromEvent(e.clientX);
        setHoverT(t);
        onSeek(t);
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        const t = timeFromEvent(e.clientX);
        setHoverT(t);
        onSeek(t);
      }}
      onPointerUp={(e) => {
        if (dragging) {
          (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
          setDragging(false);
          setHoverT(null);
        }
      }}
    >
      {/* 轨道 */}
      <div className="absolute left-0 top-1/2 h-1 w-full -translate-y-1/2 rounded-full bg-white/15">
        {/* 段刻度 */}
        {segmentMarks.map((t, i) =>
          duration ? (
            <span
              key={i}
              className="absolute top-1/2 h-2 w-px -translate-y-1/2 bg-white/25"
              style={{ left: `${(t / duration) * 100}%` }}
            />
          ) : null,
        )}
        {/* 已播放填充 */}
        <div
          className="absolute left-0 top-0 h-full rounded-full bg-blue-500"
          style={{ width: `${dragging ? displayPct : pct}%` }}
        />
      </div>
      {/* 拖拽手柄 */}
      <div
        className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow transition-opacity group-hover:opacity-100"
        style={{ left: `${dragging ? displayPct : pct}%`, opacity: dragging ? 1 : undefined }}
      />
    </div>
  );
}
