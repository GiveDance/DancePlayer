"use client";

import { type RefObject } from "react";
import { BeatDots } from "./BeatDots";
import { DanmakuLayer } from "./DanmakuLayer";
import type { Marker } from "@/lib/types";
import { cn } from "@/lib/cn";

interface VideoStageProps {
  src: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  videoProps: React.VideoHTMLAttributes<HTMLVideoElement>;
  mirrored: boolean;
  activeBeat: number;
  markers: Marker[];
  currentTime: number;
  danmakuOn: boolean;
  onTogglePlay: () => void;
  onRemoveMarker: (id: string) => void;
}

export function VideoStage({
  src,
  videoRef,
  videoProps,
  mirrored,
  activeBeat,
  markers,
  currentTime,
  danmakuOn,
  onTogglePlay,
  onRemoveMarker,
}: VideoStageProps) {
  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
      {/* 视频层：镜像只翻转这里 */}
      <video
        ref={videoRef}
        src={src}
        {...videoProps}
        onClick={onTogglePlay}
        className={cn(
          "max-h-full max-w-full cursor-pointer object-contain",
          mirrored && "-scale-x-100",
        )}
      />

      {/* Overlay 层：不参与镜像翻转，否则文字会反 */}
      <div className="pointer-events-none absolute inset-0">
        {/* 节拍可视化：顶部居中 */}
        <div className="absolute left-1/2 top-5 -translate-x-1/2">
          <BeatDots activeBeat={activeBeat} />
        </div>
        <DanmakuLayer
          markers={markers}
          currentTime={currentTime}
          enabled={danmakuOn}
          onRemove={onRemoveMarker}
        />
      </div>
    </div>
  );
}
