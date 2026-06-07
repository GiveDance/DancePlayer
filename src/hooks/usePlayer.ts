"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface LoopRange {
  start: number;
  end: number;
}

export function usePlayer() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [mirrored, setMirrored] = useState(false);

  // 循环区间用 ref，保证 rAF 回调读到最新值；同时用 state 触发 UI。
  const loopRef = useRef<LoopRange | null>(null);
  const [loopSegment, setLoopSegment] = useState<number | null>(null);

  const rafRef = useRef<number | null>(null);

  // rAF 循环：仅在播放时运行，负责平滑更新时间 + 精确单段回跳。
  useEffect(() => {
    if (!isPlaying) return;
    const tick = () => {
      const v = videoRef.current;
      if (v) {
        const lp = loopRef.current;
        if (lp) {
          // 接近段尾或越界则精确回跳到段首（不依赖 timeupdate，避免过冲）
          if (v.currentTime >= lp.end - 0.03 || v.currentTime < lp.start - 0.25) {
            v.currentTime = lp.start;
          }
        }
        setCurrentTime(v.currentTime);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const play = useCallback(() => {
    videoRef.current?.play().catch(() => {});
  }, []);
  const pause = useCallback(() => {
    videoRef.current?.pause();
  }, []);
  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }, []);

  const seek = useCallback((t: number) => {
    const v = videoRef.current;
    if (!v) return;
    const clamped = Math.max(0, Math.min(t, v.duration || t));
    v.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const skip = useCallback(
    (delta: number) => {
      const v = videoRef.current;
      if (!v) return;
      seek(v.currentTime + delta);
    },
    [seek],
  );

  const setVolume = useCallback((val: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = Math.max(0, Math.min(1, val));
    if (val > 0) v.muted = false;
  }, []);

  const toggleMute = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
  }, []);

  const setPlaybackRate = useCallback((r: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = r;
  }, []);

  const toggleMirror = useCallback(() => setMirrored((m) => !m), []);

  /** 开启/关闭某段的单段循环。开启时若当前不在段内则跳到段首。 */
  const toggleLoop = useCallback(
    (index: number, range: LoopRange) => {
      setLoopSegment((prev) => {
        if (prev === index) {
          loopRef.current = null;
          return null;
        }
        loopRef.current = range;
        const v = videoRef.current;
        if (v && (v.currentTime < range.start || v.currentTime >= range.end)) {
          v.currentTime = range.start;
        }
        return index;
      });
    },
    [],
  );

  const clearLoop = useCallback(() => {
    loopRef.current = null;
    setLoopSegment(null);
  }, []);

  // 绑定到 <video> 的事件，保持 state 与原生状态同步。
  const videoProps = {
    onLoadedMetadata: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      setDuration(e.currentTarget.duration || 0);
    },
    onPlay: () => setIsPlaying(true),
    onPause: () => setIsPlaying(false),
    onVolumeChange: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      setVolumeState(e.currentTarget.volume);
      setMuted(e.currentTarget.muted);
    },
    onRateChange: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      setPlaybackRateState(e.currentTarget.playbackRate);
    },
    onSeeked: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      setCurrentTime(e.currentTarget.currentTime);
    },
    onTimeUpdate: (e: React.SyntheticEvent<HTMLVideoElement>) => {
      // 暂停时拖动/事件驱动的兜底更新（播放时由 rAF 主导）
      if (!isPlaying) setCurrentTime(e.currentTarget.currentTime);
    },
    onEnded: () => setIsPlaying(false),
  };

  return {
    videoRef,
    videoProps,
    state: { isPlaying, currentTime, duration, volume, muted, playbackRate, mirrored, loopSegment },
    actions: {
      play,
      pause,
      togglePlay,
      seek,
      skip,
      setVolume,
      toggleMute,
      setPlaybackRate,
      toggleMirror,
      toggleLoop,
      clearLoop,
    },
  };
}

export type PlayerApi = ReturnType<typeof usePlayer>;
