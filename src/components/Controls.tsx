"use client";

import { useEffect, useRef, useState } from "react";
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
  Crosshair,
  Sparkles,
  CircleDot,
  Radio,
  Waves,
  Check,
} from "lucide-react";
import { ProgressBar } from "./ProgressBar";
import { formatTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { BeatVizMode } from "@/lib/types";

const RATES = [0.5, 0.75, 0.8, 1, 1.25, 1.5, 2];

const VIZ_MODES: { key: BeatVizMode; label: string; desc: string; icon: React.ReactNode }[] = [
  { key: "dots", label: "顶部拍点", desc: "顶部 1–8 圆点", icon: <CircleDot className="h-4 w-4" /> },
  { key: "pulse", label: "边缘脉冲", desc: "四边闪光，第1拍紫色更强", icon: <Radio className="h-4 w-4" /> },
  { key: "breath", label: "呼吸灯", desc: "边缘呼吸扩散，第1拍更重", icon: <Waves className="h-4 w-4" /> },
];

function VizModeButton({
  modes,
  onToggle,
}: {
  modes: Record<BeatVizMode, boolean>;
  onToggle: (m: BeatVizMode) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const anyOn = modes.dots || modes.pulse || modes.breath;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        title="节拍视觉形式（可多选）"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex h-9 items-center justify-center rounded-lg px-2.5 text-neutral-300 transition-colors hover:bg-white/10 hover:text-white",
          (open || anyOn) && "text-white",
          open && "bg-white/10",
        )}
      >
        <Sparkles className="h-5 w-5" />
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-2 w-56 rounded-xl border border-white/10 bg-neutral-900 p-1.5 shadow-2xl">
          <div className="px-2 py-1 text-[11px] text-neutral-500">节拍视觉形式（可多选叠加）</div>
          {VIZ_MODES.map((m) => {
            const on = modes[m.key];
            return (
              <button
                key={m.key}
                onClick={() => onToggle(m.key)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors",
                  on ? "bg-blue-500/15 text-blue-300" : "text-neutral-300 hover:bg-white/10",
                )}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-white/5">
                  {m.icon}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-medium">{m.label}</span>
                  <span className="block text-[11px] text-neutral-500">{m.desc}</span>
                </span>
                <span
                  className={cn(
                    "flex h-5 w-5 items-center justify-center rounded-md border",
                    on ? "border-blue-500 bg-blue-500 text-white" : "border-white/20",
                  )}
                >
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ControlsProps {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  playbackRate: number;
  mirrored: boolean;
  danmakuOn: boolean;
  showProgress: boolean;
  vizModes: Record<BeatVizMode, boolean>;
  onToggleViz: (m: BeatVizMode) => void;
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

/** B 站风格弹幕图标：电视形外框 +「弹」字，关闭时右下角带禁止圈。 */
function DanmakuIcon({ off }: { off: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* 天线 */}
      <path d="M9.5 6 L7.5 3 M14.5 6 L16.5 3" />
      {/* 屏幕 */}
      <rect x="3.5" y="6" width="17" height="12" rx="3" />
      {/* 弹 */}
      <text x="12" y="13.7" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor" stroke="none">
        弹
      </text>
      {off && (
        <>
          <circle cx="18.5" cy="17.5" r="4.2" fill="#0a0a0a" />
          <circle cx="18.5" cy="17.5" r="3.1" />
          <path d="M16.3 15.3 L20.7 19.7" />
        </>
      )}
    </svg>
  );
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
  } = props;

  return (
    <div className="border-t border-white/5 bg-black">
      {/* 全宽进度条（置顶；段落 tab 时由底部段落时间轴替代，这里隐藏） */}
      {props.showProgress && (
        <div className="px-4 pt-2.5">
          <ProgressBar currentTime={currentTime} duration={duration} onSeek={props.onSeek} />
        </div>
      )}

      {/* 按钮行 */}
      <div className="flex items-center gap-1 px-5 py-2.5">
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

        <span className="ml-2 text-xs tabular-nums text-neutral-400">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <div className="flex-1" />

        {/* 节拍视觉形式（可多选叠加） */}
        <VizModeButton modes={props.vizModes} onToggle={props.onToggleViz} />

        {/* 节拍校准 */}
        <IconBtn title="节拍校准（八拍对不上时用）" onClick={props.onToggleCalibration} active={props.calibrating}>
          <Crosshair className="h-5 w-5" />
        </IconBtn>

        {/* 镜像 */}
        <IconBtn title="镜像跟练" onClick={props.onToggleMirror} active={mirrored}>
          <FlipHorizontal2 className="h-5 w-5" />
        </IconBtn>

        {/* 弹幕开关（B 站风格单图标，点击开启 / 禁止） */}
        <IconBtn
          title={danmakuOn ? "关闭弹幕 (D)" : "开启弹幕 (D)"}
          onClick={props.onToggleDanmaku}
          active={danmakuOn}
        >
          <DanmakuIcon off={!danmakuOn} />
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
