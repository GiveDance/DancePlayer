"use client";

import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Rewind,
  FastForward,
  FlipHorizontal2,
  Volume2,
  VolumeX,
  Plus,
  MessageSquareText,
  Crosshair,
} from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";

const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

interface ControlsProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  mirrored: boolean;
  danmakuOn: boolean;
  segmentMarks: number[];
  onTogglePlay: () => void;
  onSeek: (t: number) => void;
  onSkip: (d: number) => void;
  onPrevSegment: () => void;
  onNextSegment: () => void;
  onSetVolume: (v: number) => void;
  onToggleMute: () => void;
  onSetRate: (r: number) => void;
  onToggleMirror: () => void;
  onToggleDanmaku: () => void;
  onAddMarker: () => void;
  calibrating: boolean;
  onToggleCalibration: () => void;
}

function IconBtn({
  children,
  onClick,
  title,
  active,
  className,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "flex h-9 items-center justify-center rounded-lg px-2.5 text-neutral-300 transition-colors hover:bg-white/10 hover:text-white",
        active && "bg-blue-500/20 text-blue-400 hover:bg-blue-500/25 hover:text-blue-300",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Controls(props: ControlsProps) {
  const {
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    playbackRate,
    mirrored,
    danmakuOn,
    segmentMarks,
  } = props;

  return (
    <div className="border-t border-white/5 bg-black px-5 py-3">
      {/* 进度条行 */}
      <div className="mb-2 flex items-center gap-3">
        <span className="w-[92px] shrink-0 text-xs tabular-nums text-neutral-400">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>
        <ProgressBar
          currentTime={currentTime}
          duration={duration}
          segmentMarks={segmentMarks}
          onSeek={props.onSeek}
        />
      </div>

      {/* 按钮行 */}
      <div className="flex items-center gap-1">
        <IconBtn title="播放 / 暂停 (Space)" onClick={props.onTogglePlay}>
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </IconBtn>
        <IconBtn title="上一个八拍" onClick={props.onPrevSegment}>
          <SkipBack className="h-4 w-4" />
        </IconBtn>
        <IconBtn title="下一个八拍" onClick={props.onNextSegment}>
          <SkipForward className="h-4 w-4" />
        </IconBtn>

        <div className="mx-1 h-5 w-px bg-white/10" />

        <IconBtn title="快退 5 秒 (←)" onClick={() => props.onSkip(-5)}>
          <span className="flex items-center gap-0.5 text-xs">
            <Rewind className="h-4 w-4" />5s
          </span>
        </IconBtn>
        <IconBtn title="快进 5 秒 (→)" onClick={() => props.onSkip(5)}>
          <span className="flex items-center gap-0.5 text-xs">
            <FastForward className="h-4 w-4" />5s
          </span>
        </IconBtn>

        <div className="flex-1" />

        {/* 节拍校准 */}
        <IconBtn title="节拍校准（八拍对不上时用）" onClick={props.onToggleCalibration} active={props.calibrating}>
          <Crosshair className="h-5 w-5" />
        </IconBtn>

        {/* 镜像 */}
        <IconBtn title="镜像跟练" onClick={props.onToggleMirror} active={mirrored}>
          <FlipHorizontal2 className="h-5 w-5" />
        </IconBtn>

        {/* 弹幕开关 */}
        <IconBtn title="动作标记弹幕" onClick={props.onToggleDanmaku} active={danmakuOn}>
          <MessageSquareText className="h-5 w-5" />
        </IconBtn>

        {/* 添加标记 */}
        <IconBtn title="在当前时间添加动作标记" onClick={props.onAddMarker}>
          <span className="flex items-center gap-1 text-xs">
            <Plus className="h-4 w-4" />标记
          </span>
        </IconBtn>

        <div className="mx-1 h-5 w-px bg-white/10" />

        {/* 倍速 */}
        <div className="relative">
          <select
            title="播放速度"
            value={playbackRate}
            onChange={(e) => props.onSetRate(parseFloat(e.target.value))}
            className="h-9 cursor-pointer rounded-lg bg-white/5 px-2 text-xs text-neutral-200 outline-none transition-colors hover:bg-white/10 focus:ring-1 focus:ring-blue-500"
          >
            {RATES.map((r) => (
              <option key={r} value={r} className="bg-neutral-900">
                {r}×
              </option>
            ))}
          </select>
        </div>

        {/* 音量 */}
        <div className="ml-1 flex items-center gap-2">
          <IconBtn title="静音" onClick={props.onToggleMute}>
            {muted || volume === 0 ? (
              <VolumeX className="h-5 w-5" />
            ) : (
              <Volume2 className="h-5 w-5" />
            )}
          </IconBtn>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => props.onSetVolume(parseFloat(e.target.value))}
            title="音量"
            className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-white/15 accent-blue-500"
          />
        </div>
      </div>
    </div>
  );
}
