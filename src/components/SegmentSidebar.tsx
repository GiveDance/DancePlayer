"use client";

import { memo, useEffect, useRef } from "react";
import { Repeat, Plus, BarChart3 } from "lucide-react";
import { SegmentThumbnail } from "./SegmentThumbnail";
import type { ThumbnailGenerator } from "@/lib/thumbnailGenerator";
import { MARKER_COLORS, type Marker, type Segment } from "@/lib/types";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

interface SegmentSidebarProps {
  segments: Segment[];
  markers: Marker[];
  activeIndex: number;
  loopSegment: number | null;
  generator: ThumbnailGenerator | null;
  onJump: (seg: Segment) => void;
  onToggleLoop: (index: number, seg: Segment) => void;
  onAddMarker: () => void;
}

function SegmentSidebarImpl({
  segments,
  markers,
  activeIndex,
  loopSegment,
  generator,
  onJump,
  onToggleLoop,
  onAddMarker,
}: SegmentSidebarProps) {
  const activeRef = useRef<HTMLButtonElement>(null);
  const lastActive = useRef(-1);

  // 自动定位到当前段
  useEffect(() => {
    if (activeIndex !== lastActive.current && activeRef.current) {
      lastActive.current = activeIndex;
      activeRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIndex]);

  return (
    <aside className="flex h-full w-[380px] shrink-0 flex-col border-l border-white/5 bg-neutral-950">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="text-base font-semibold text-white">
          舞蹈分段 <span className="text-sm font-normal text-neutral-500">（8拍/段）</span>
        </h2>
        <button
          type="button"
          onClick={onAddMarker}
          className="flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-neutral-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          添加标记
        </button>
      </div>

      <div data-seg-scroll className="scrollbar-thin flex-1 space-y-2 overflow-y-auto px-3 pb-3">
        {segments.map((seg, i) => {
          const isActive = i === activeIndex;
          const isLooping = loopSegment === i;
          const segMarkers = markers.filter((m) => m.time >= seg.start && m.time < seg.end);
          return (
            <button
              key={seg.num}
              ref={isActive ? activeRef : undefined}
              onClick={() => onJump(seg)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors",
                isActive
                  ? "border-blue-500 bg-blue-500/10"
                  : "border-transparent bg-neutral-900/60 hover:bg-neutral-900",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-semibold",
                  isActive ? "bg-blue-500 text-white" : "bg-neutral-800 text-neutral-400",
                )}
              >
                {seg.num}
              </span>

              <SegmentThumbnail generator={generator} time={seg.start} num={seg.num} />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white">8拍 {seg.num}</span>
                  {isActive && <BarChart3 className="h-3.5 w-3.5 text-blue-400" />}
                </div>
                <div className="text-xs tabular-nums text-neutral-500">
                  {formatTime(seg.start)} - {formatTime(seg.end)}
                </div>
                {segMarkers.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                    {segMarkers.map((m) => (
                      <span key={m.id} className="flex items-center gap-1 text-[11px] text-neutral-400">
                        <span className={cn("h-1.5 w-1.5 rounded-full", MARKER_COLORS[m.color].dot)} />
                        {m.label || m.text}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <span
                role="button"
                tabIndex={0}
                title={isLooping ? "关闭单段循环" : "循环当前 8 拍"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLoop(i, seg);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    onToggleLoop(i, seg);
                  }
                }}
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                  isLooping
                    ? "border-blue-500 bg-blue-500/20 text-blue-400"
                    : "border-white/10 text-neutral-400 hover:bg-white/10 hover:text-white",
                )}
              >
                <Repeat className="h-4 w-4" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 border-t border-white/5 px-5 py-3 text-xs text-neutral-500">
        <Repeat className="h-3.5 w-3.5" />
        点击循环图标可开启当前 8 拍的单段循环
      </div>
    </aside>
  );
}

// memo：避免播放时（currentTime 每帧变化导致 Player 重渲染）八拍长列表跟着每帧重渲染。
// 仅当 activeIndex / loopSegment / markers 等真正变化时才更新。
export const SegmentSidebar = memo(SegmentSidebarImpl);
