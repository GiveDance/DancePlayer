"use client";

import { cn } from "@/lib/cn";
import { BEATS_PER_SEGMENT } from "@/lib/segments";

interface BeatDotsProps {
  /** 当前正在响的拍（0-7），无当前段时传 -1 */
  activeBeat: number;
}

/** 节拍可视化：8 个拍点跟随当前拍逐一点亮。听障用户无需声音即可读出节拍。 */
export function BeatDots({ activeBeat }: BeatDotsProps) {
  return (
    <div className="pointer-events-none flex items-center gap-2 rounded-xl border border-white/10 bg-black/55 px-4 py-2.5 backdrop-blur-sm">
      {Array.from({ length: BEATS_PER_SEGMENT }).map((_, i) => {
        const isActive = i === activeBeat;
        return (
          <div key={i} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-100",
                isActive
                  ? "scale-110 border-blue-400 bg-blue-500 shadow-[0_0_12px_2px_rgba(59,130,246,0.7)]"
                  : "border-white/30 bg-transparent",
              )}
            />
            <span
              className={cn(
                "text-[11px] font-medium tabular-nums transition-colors",
                isActive ? "text-blue-300" : "text-white/40",
              )}
            >
              {i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
}
