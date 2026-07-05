"use client";

import { type RefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BeatDots } from "./BeatDots";
import { BeatVisualizer } from "./BeatVisualizer";
import { DanmakuLayer } from "./DanmakuLayer";
import type { BeatVizMode, Marker } from "@/lib/types";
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
  countdown: number | null;
  vizModes: Record<BeatVizMode, boolean>;
  beatPhase: number;
  isDownbeat: boolean;
  beatActive: boolean;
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
  countdown,
  vizModes,
  beatPhase,
  isDownbeat,
  beatActive,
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

      {/* 边缘节拍可视化（脉冲 / 呼吸灯，可叠加）—— 不随镜像翻转 */}
      {vizModes.pulse && (
        <BeatVisualizer mode="pulse" phase={beatPhase} isDownbeat={isDownbeat} active={beatActive} />
      )}
      {vizModes.breath && (
        <BeatVisualizer mode="breath" phase={beatPhase} isDownbeat={isDownbeat} active={beatActive} />
      )}

      {/* Overlay 层：不参与镜像翻转，否则文字会反 */}
      <div className="pointer-events-none absolute inset-0">
        {/* 节拍可视化：顶部拍点 */}
        {vizModes.dots && (
          <div className="absolute left-1/2 top-5 -translate-x-1/2">
            <BeatDots activeBeat={activeBeat} />
          </div>
        )}
        <DanmakuLayer
          markers={markers}
          currentTime={currentTime}
          enabled={danmakuOn}
          onRemove={onRemoveMarker}
        />
      </div>

      {/* 循环前 5678 倒计时：画面变暗 + 大号数字 */}
      <AnimatePresence>
        {countdown != null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
          >
            {/* 半透明蓝色边缘脉冲：叠在视频上，每拍闪一下，余光也能感知节拍 */}
            <motion.div
              key={`edge-${countdown}`}
              initial={{ opacity: 0.85 }}
              animate={{ opacity: 0.15 }}
              transition={{ duration: 0.55, ease: "easeOut" }}
              className="absolute inset-0 shadow-[inset_0_0_90px_24px_rgba(59,130,246,0.55)]"
            />
            {/* 数字背后的柔和暗晕，仅为可读性，不压暗整屏 */}
            <div className="absolute h-56 w-56 rounded-full bg-black/30 blur-2xl" />
            <motion.span
              key={countdown}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="relative text-[140px] font-bold leading-none text-white tabular-nums [text-shadow:0_2px_24px_rgba(0,0,0,0.7)]"
            >
              {countdown}
            </motion.span>
            <span className="relative mt-4 text-lg text-white/90 [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]">
              准备开始…
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
