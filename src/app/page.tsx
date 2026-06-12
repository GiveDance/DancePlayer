"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Home } from "@/components/Home";
import { AnalyzingScreen } from "@/components/AnalyzingScreen";
import { Player } from "@/components/Player";
import { ExportDialog } from "@/components/ExportDialog";
import { analyzeAudio, type AnalyzeStage } from "@/lib/beatDetection";
import { ThumbnailGenerator } from "@/lib/thumbnailGenerator";
import {
  deleteDance,
  getDanceBlob,
  listDances,
  saveDance,
  updateDanceMeta,
} from "@/lib/danceStore";
import type { DanceSection, Marker, SavedDanceMeta } from "@/lib/types";

type Phase = "home" | "analyzing" | "player";

interface CurrentDance {
  id: string;
  url: string;
  meta: SavedDanceMeta;
}

export default function HomePage() {
  const [phase, setPhase] = useState<Phase>("home");
  const [dances, setDances] = useState<SavedDanceMeta[]>([]);
  const [libLoading, setLibLoading] = useState(true);
  const [stage, setStage] = useState<AnalyzeStage>("decode");
  const [pendingName, setPendingName] = useState("");
  const [current, setCurrent] = useState<CurrentDance | null>(null);
  const [exportTarget, setExportTarget] = useState<{ url: string; meta: SavedDanceMeta } | null>(null);

  // 首页导出用的独立 objectURL（与播放器的 url 分开管理）
  const exportUrlRef = useRef<string | null>(null);
  const closeExport = useCallback(() => {
    if (exportUrlRef.current) {
      URL.revokeObjectURL(exportUrlRef.current);
      exportUrlRef.current = null;
    }
    setExportTarget(null);
  }, []);

  // objectURL 生命周期集中管理
  const urlRef = useRef<string | null>(null);
  const revoke = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);
  useEffect(() => () => revoke(), [revoke]);

  // 启动时加载舞蹈库
  useEffect(() => {
    listDances()
      .then(setDances)
      .catch(() => {})
      .finally(() => setLibLoading(false));
  }, []);

  // 上传新视频：分析 → 默认保存进库 → 进入播放器
  const handleFile = useCallback(
    async (file: File) => {
      revoke();
      const url = URL.createObjectURL(file);
      urlRef.current = url;
      setPendingName(file.name);
      setStage("decode");
      setPhase("analyzing");

      let bpm = 120;
      let offset = 0;
      try {
        const res = await analyzeAudio(file, setStage);
        bpm = res.bpm;
        offset = res.offset;
      } catch {
        // 无音轨 / 编码不支持 → 回退默认值，流程不中断
      }

      // 抓取封面 + 读取时长
      let cover: string | null = null;
      let duration = 0;
      try {
        const gen = new ThumbnailGenerator(url, 320, 180);
        duration = await gen.getDuration();
        const coverTime = Math.min(Math.max(offset, 0.5), duration > 0 ? duration * 0.5 : 1);
        cover = await gen.request(coverTime);
        gen.destroy();
      } catch {
        // 封面失败不影响使用
      }

      const now = Date.now();
      const meta: SavedDanceMeta = {
        id: crypto.randomUUID(),
        name: file.name,
        createdAt: now,
        updatedAt: now,
        bpm,
        offset,
        duration,
        size: file.size,
        type: file.type,
        cover,
        markers: [],
      };

      // 默认保存到库（容量超限等失败时仍可继续播放，仅不入库）
      try {
        await saveDance(meta, file);
        setDances((prev) => [meta, ...prev.filter((d) => d.id !== meta.id)]);
      } catch {
        // 忽略保存失败
      }

      setCurrent({ id: meta.id, url, meta });
      setPhase("player");
    },
    [revoke],
  );

  // 打开已保存的舞蹈：直接读 Blob，跳过分析
  const handleOpen = useCallback(
    async (id: string) => {
      const meta = dances.find((d) => d.id === id);
      if (!meta) return;
      const blob = await getDanceBlob(id).catch(() => null);
      if (!blob) return;
      revoke();
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setCurrent({ id, url, meta });
      setPhase("player");
    },
    [dances, revoke],
  );

  const handleDelete = useCallback(async (id: string) => {
    await deleteDance(id).catch(() => {});
    setDances((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // 首页卡片导出：读取 Blob → 建临时 url → 打开导出弹窗
  const handleExport = useCallback(
    async (id: string) => {
      const meta = dances.find((d) => d.id === id);
      if (!meta) return;
      const blob = await getDanceBlob(id).catch(() => null);
      if (!blob) return;
      if (exportUrlRef.current) URL.revokeObjectURL(exportUrlRef.current);
      const url = URL.createObjectURL(blob);
      exportUrlRef.current = url;
      setExportTarget({ url, meta });
    },
    [dances],
  );

  // 播放器内校准 / 标记 / 段落 / 时长变化 → 自动持久化
  const handlePersist = useCallback(
    (data: { bpm: number; offset: number; markers: Marker[]; sections: DanceSection[]; duration: number }) => {
      setCurrent((cur) => {
        if (!cur) return cur;
        const patch = { ...data, updatedAt: Date.now() };
        void updateDanceMeta(cur.id, patch);
        const updated = { ...cur.meta, ...patch };
        setDances((prev) =>
          [updated, ...prev.filter((d) => d.id !== cur.id)].sort(
            (a, b) => b.updatedAt - a.updatedAt,
          ),
        );
        return { ...cur, meta: updated };
      });
    },
    [],
  );

  const backToHome = useCallback(() => {
    revoke();
    setCurrent(null);
    setPhase("home");
  }, [revoke]);

  if (phase === "analyzing") {
    return <AnalyzingScreen stage={stage} fileName={pendingName} />;
  }
  if (phase === "player" && current) {
    return (
      <Player
        key={current.id}
        src={current.url}
        fileName={current.meta.name}
        analysis={{ bpm: current.meta.bpm, offset: current.meta.offset }}
        initialMarkers={current.meta.markers}
        initialSections={current.meta.sections}
        onReset={backToHome}
        onPersist={handlePersist}
      />
    );
  }
  return (
    <>
      <Home
        dances={dances}
        loading={libLoading}
        onFile={handleFile}
        onOpen={handleOpen}
        onDelete={handleDelete}
        onExport={handleExport}
      />
      {exportTarget && (
        <ExportDialog
          src={exportTarget.url}
          name={exportTarget.meta.name}
          bpm={exportTarget.meta.bpm}
          offset={exportTarget.meta.offset}
          markers={exportTarget.meta.markers}
          vizModes={{ dots: true, pulse: false, breath: false }}
          onClose={closeExport}
        />
      )}
    </>
  );
}
