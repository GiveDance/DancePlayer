"use client";

import { memo, useEffect, useRef } from "react";
import { Repeat, Plus, BarChart3, Pencil, Loader2 } from "lucide-react";
import { SegmentThumbnail } from "./SegmentThumbnail";
import type { ThumbnailGenerator } from "@/lib/thumbnailGenerator";
import { MARKER_COLORS, type DanceSection, type Marker, type Segment } from "@/lib/types";
import { sectionTimeRange } from "@/lib/segments";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

export type SidebarTab = "beat" | "section";

interface SegmentSidebarProps {
  tab: SidebarTab;
  onTabChange: (t: SidebarTab) => void;

  segments: Segment[];
  markers: Marker[];
  generator: ThumbnailGenerator | null;

  // 八拍
  activeIndex: number;
  beatLoopKey: number | null;
  onJump: (seg: Segment) => void;
  onToggleBeatLoop: (index: number, seg: Segment) => void;

  // 段落
  sections: DanceSection[];
  activeSectionIndex: number;
  sectionLoopKey: number | null;
  detectingSections: boolean;
  onJumpSection: (index: number) => void;
  onToggleSectionLoop: (index: number) => void;
  onEditSection: (index: number) => void;
  onAddSection: () => void;
}

function SegmentSidebarImpl(props: SegmentSidebarProps) {
  const {
    tab,
    onTabChange,
    segments,
    markers,
    generator,
    activeIndex,
    beatLoopKey,
    onJump,
    onToggleBeatLoop,
    sections,
    activeSectionIndex,
    sectionLoopKey,
    detectingSections,
    onJumpSection,
    onToggleSectionLoop,
    onEditSection,
    onAddSection,
  } = props;

  const activeRef = useRef<HTMLButtonElement>(null);
  const lastActive = useRef(-1);

  // 八拍 tab：自动定位到当前段
  useEffect(() => {
    if (tab !== "beat") return;
    if (activeIndex !== lastActive.current && activeRef.current) {
      lastActive.current = activeIndex;
      activeRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [activeIndex, tab]);

  return (
    <aside className="flex h-full w-[380px] shrink-0 flex-col border-l border-white/5 bg-neutral-950">
      <div className="flex items-center justify-between px-5 py-4">
        <h2 className="text-base font-semibold text-white">舞蹈分段</h2>
        <div className="flex rounded-lg bg-neutral-900 p-0.5 text-sm">
          {(
            [
              ["beat", "八拍"],
              ["section", "段落"],
            ] as [SidebarTab, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => onTabChange(key)}
              className={cn(
                "rounded-md px-3 py-1 transition-colors",
                tab === key ? "bg-blue-500 text-white" : "text-neutral-400 hover:text-white",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "beat" ? (
        <>
          <div data-seg-scroll className="scrollbar-thin flex-1 space-y-2 overflow-y-auto px-3 pb-3 pt-1">
            {segments.map((seg, i) => {
              const isActive = i === activeIndex;
              const isLooping = beatLoopKey === i;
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
                      onToggleBeatLoop(i, seg);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        onToggleBeatLoop(i, seg);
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
        </>
      ) : (
        <>
          <div className="scrollbar-thin flex-1 space-y-2 overflow-y-auto px-3 py-1">
            {detectingSections ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-neutral-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                正在识别段落…
              </div>
            ) : sections.length === 0 ? (
              <p className="px-2 py-8 text-center text-sm text-neutral-600">
                还没有段落。点下方「手动添加段落」自己划分。
              </p>
            ) : (
              sections.map((sec, i) => {
                const r = sectionTimeRange(sec, segments);
                const isActive = i === activeSectionIndex;
                const isLooping = sectionLoopKey === i;
                const beats = sec.endSeg - sec.startSeg + 1;
                return (
                  <button
                    key={sec.id}
                    onClick={() => onJumpSection(i)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors",
                      isActive
                        ? "border-blue-500 bg-blue-500/10"
                        : "border-transparent bg-neutral-900/60 hover:bg-neutral-900",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-base font-semibold text-white">{sec.name}</div>
                      <div className="text-xs tabular-nums text-neutral-500">
                        {r ? `${formatTime(r.start)} - ${formatTime(r.end)}` : "—"}
                        <span className="ml-2 text-neutral-600">· {beats} 个八拍</span>
                      </div>
                    </div>
                    <span
                      role="button"
                      tabIndex={0}
                      title="编辑段落"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditSection(i);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          onEditSection(i);
                        }
                      }}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-neutral-400 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" />
                    </span>
                    <span
                      role="button"
                      tabIndex={0}
                      title={isLooping ? "关闭段落循环" : "循环该段落"}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSectionLoop(i);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          e.stopPropagation();
                          onToggleSectionLoop(i);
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
              })
            )}
          </div>
          <div className="border-t border-white/5 p-3">
            <button
              onClick={onAddSection}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm font-medium text-neutral-200 transition-colors hover:bg-white/10 hover:text-white"
            >
              <Plus className="h-4 w-4" />
              手动添加段落
            </button>
          </div>
        </>
      )}
    </aside>
  );
}

// memo：避免播放时（currentTime 每帧变化导致 Player 重渲染）八拍长列表跟着每帧重渲染。
export const SegmentSidebar = memo(SegmentSidebarImpl);
