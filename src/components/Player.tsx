"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Download } from "lucide-react";
import { VideoStage } from "./VideoStage";
import { Controls } from "./Controls";
import { SegmentSidebar } from "./SegmentSidebar";
import { MarkerDialog } from "./MarkerDialog";
import { CalibrationPanel } from "./CalibrationPanel";
import { ExportDialog } from "./ExportDialog";
import { usePlayer } from "@/hooks/usePlayer";
import { ThumbnailGenerator } from "@/lib/thumbnailGenerator";
import {
  activeBeatInSegment,
  deriveSegments,
  findSegmentIndex,
} from "@/lib/segments";
import type { BeatAnalysis, Marker, MarkerColor, Segment } from "@/lib/types";

interface PlayerProps {
  src: string;
  fileName: string;
  analysis: BeatAnalysis;
  initialMarkers?: Marker[];
  onReset: () => void;
  /** 校准 / 标记 / 时长变化时回调，用于自动保存到舞蹈库（防抖后触发）。 */
  onPersist?: (data: { bpm: number; offset: number; markers: Marker[]; duration: number }) => void;
}

export function Player({
  src,
  fileName,
  analysis,
  initialMarkers,
  onReset,
  onPersist,
}: PlayerProps) {
  const { videoRef, videoProps, state, actions } = usePlayer();
  const { currentTime, duration } = state;

  const [markers, setMarkers] = useState<Marker[]>(initialMarkers ?? []);
  const [danmakuOn, setDanmakuOn] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [calibOpen, setCalibOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [generator, setGenerator] = useState<ThumbnailGenerator | null>(null);

  // 可校准的节拍参数：初始为 AI 检测值，校准面板可手动修正。
  // 八拍分段由这两个参数推导，改一处全局自动重算。
  const [bpm, setBpm] = useState(analysis.bpm);
  const [offset, setOffset] = useState(analysis.offset);

  // 缩略图生成器：随视频源创建，卸载时销毁
  useEffect(() => {
    const gen = new ThumbnailGenerator(src);
    setGenerator(gen);
    return () => gen.destroy();
  }, [src]);

  // 参数驱动：八拍分段由 bpm + offset + duration 推导
  const segments = useMemo<Segment[]>(
    () => deriveSegments(bpm, offset, duration),
    [bpm, offset, duration],
  );

  const activeIndex = useMemo(
    () => findSegmentIndex(segments, currentTime),
    [segments, currentTime],
  );

  const activeBeat = useMemo(() => {
    if (activeIndex < 0 || !segments[activeIndex]) return -1;
    return activeBeatInSegment(segments[activeIndex], currentTime);
  }, [segments, activeIndex, currentTime]);

  const segmentMarks = useMemo(() => segments.map((s) => s.start), [segments]);

  const jumpToSegment = useCallback(
    (seg: Segment) => {
      if (state.loopSegment !== null && segments[state.loopSegment] !== seg) {
        actions.clearLoop();
      }
      actions.seek(seg.start);
    },
    [state.loopSegment, segments, actions],
  );

  const prevSegment = () => {
    const target = segments[Math.max(0, activeIndex - 1)];
    if (target) jumpToSegment(target);
  };
  const nextSegment = () => {
    const target = segments[Math.min(segments.length - 1, activeIndex + 1)];
    if (target) jumpToSegment(target);
  };

  const addMarker = (data: { label: string; text: string; color: MarkerColor }) => {
    setMarkers((prev) =>
      [
        ...prev,
        { id: crypto.randomUUID(), time: currentTime, ...data },
      ].sort((a, b) => a.time - b.time),
    );
    setDialogOpen(false);
  };

  const openMarkerDialog = useCallback(() => {
    actions.pause();
    setDialogOpen(true);
  }, [actions]);

  const removeMarker = useCallback((id: string) => {
    setMarkers((prev) => prev.filter((m) => m.id !== id));
  }, []);

  // 校准：直接修正 bpm / offset 参数，segments 自动重算
  const setBpmClamped = useCallback((b: number) => {
    setBpm(Math.max(40, Math.min(240, b)));
  }, []);
  const shiftOffset = useCallback((delta: number) => {
    setOffset((o) => o + delta);
  }, []);
  const setDownbeatToNow = useCallback(() => {
    setOffset(currentTime);
  }, [currentTime]);
  const resetCalibration = useCallback(() => {
    setBpm(analysis.bpm);
    setOffset(analysis.offset);
  }, [analysis]);

  // 自动保存：校准 / 标记 / 时长变化后防抖写入舞蹈库。
  // 跳过首次（打开已存舞蹈时无需立刻回写），仅在真正改动后持久化。
  const onPersistRef = useRef(onPersist);
  onPersistRef.current = onPersist;
  const firstPersist = useRef(true);
  useEffect(() => {
    if (firstPersist.current) {
      firstPersist.current = false;
      return;
    }
    const t = setTimeout(() => {
      onPersistRef.current?.({ bpm, offset, markers, duration });
    }, 600);
    return () => clearTimeout(t);
  }, [bpm, offset, markers, duration]);

  // 键盘快捷键：Space / ← / →，忽略输入框与弹窗
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialogOpen) return;
      const t = e.target as HTMLElement;
      const tag = t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        actions.togglePlay();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        actions.skip(-5);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        actions.skip(5);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [actions, dialogOpen]);

  return (
    <div className="flex h-full w-full bg-black">
      {/* 左：视频 + 控制条 */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
          <button
            type="button"
            onClick={onReset}
            title="返回首页"
            className="flex items-center gap-1.5 rounded-lg bg-black/50 px-3 py-1.5 text-xs text-neutral-300 backdrop-blur-sm transition-colors hover:bg-black/70 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回
          </button>
          <button
            type="button"
            onClick={() => {
              actions.pause();
              setExportOpen(true);
            }}
            title="导出视频"
            className="flex items-center gap-1.5 rounded-lg bg-black/50 px-3 py-1.5 text-xs text-neutral-300 backdrop-blur-sm transition-colors hover:bg-black/70 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            导出
          </button>
        </div>

        <VideoStage
          src={src}
          videoRef={videoRef}
          videoProps={videoProps}
          mirrored={state.mirrored}
          activeBeat={activeBeat}
          markers={markers}
          currentTime={currentTime}
          danmakuOn={danmakuOn}
          onTogglePlay={actions.togglePlay}
          onRemoveMarker={removeMarker}
        />

        <Controls
          isPlaying={state.isPlaying}
          currentTime={currentTime}
          duration={duration}
          volume={state.volume}
          muted={state.muted}
          playbackRate={state.playbackRate}
          mirrored={state.mirrored}
          danmakuOn={danmakuOn}
          segmentMarks={segmentMarks}
          onTogglePlay={actions.togglePlay}
          onSeek={actions.seek}
          onSkip={actions.skip}
          onPrevSegment={prevSegment}
          onNextSegment={nextSegment}
          onSetVolume={actions.setVolume}
          onToggleMute={actions.toggleMute}
          onSetRate={actions.setPlaybackRate}
          onToggleMirror={actions.toggleMirror}
          onToggleDanmaku={() => setDanmakuOn((v) => !v)}
          onAddMarker={openMarkerDialog}
          calibrating={calibOpen}
          onToggleCalibration={() => setCalibOpen((v) => !v)}
        />

        {/* 校准面板：浮在控制条上方，不遮挡视频中心 */}
        <div className="pointer-events-none absolute bottom-[92px] left-1/2 z-10 -translate-x-1/2">
          <AnimatePresence>
            {calibOpen && (
              <div className="pointer-events-auto">
                <CalibrationPanel
                  bpm={bpm}
                  offset={offset}
                  currentCount={activeBeat >= 0 ? activeBeat + 1 : 0}
                  onSetBpm={setBpmClamped}
                  onShiftOffset={shiftOffset}
                  onSetDownbeat={setDownbeatToNow}
                  onReset={resetCalibration}
                  onClose={() => setCalibOpen(false)}
                />
              </div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {dialogOpen && (
            <MarkerDialog
              time={currentTime}
              onClose={() => setDialogOpen(false)}
              onAdd={addMarker}
            />
          )}
        </AnimatePresence>

        {exportOpen && (
          <ExportDialog
            src={src}
            name={fileName}
            bpm={bpm}
            offset={offset}
            markers={markers}
            onClose={() => setExportOpen(false)}
          />
        )}
      </div>

      {/* 右：八拍侧栏 */}
      <SegmentSidebar
        segments={segments}
        markers={markers}
        activeIndex={activeIndex}
        loopSegment={state.loopSegment}
        generator={generator}
        onJump={jumpToSegment}
        onToggleLoop={actions.toggleLoop}
        onAddMarker={openMarkerDialog}
      />
    </div>
  );
}
