import { useCallback, useEffect, useRef, useState } from "react";
import { deleteVideo, fetchHealth, fetchLibrary, fetchMoments, fetchVideo, uploadVideo } from "./api";
import { LibraryPane } from "./components/LibraryPane";
import { MomentPane } from "./components/MomentPane";
import { StagePane } from "./components/StagePane";
import type { Moment, Video } from "./types";

export function App() {
  const playerRef = useRef<HTMLVideoElement>(null);
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [interval, setIntervalSeconds] = useState(4);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [ffmpeg, setFfmpeg] = useState(true);
  const [playhead, setPlayhead] = useState(0);
  const [loadingMoments, setLoadingMoments] = useState(false);

  const selected = videos.find((video) => video.id === selectedId) ?? null;

  const replaceVideo = useCallback((next: Video) => {
    setVideos((current) => current.map((video) => (video.id === next.id ? next : video)));
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchHealth(), fetchLibrary()])
      .then(([health, library]) => {
        if (cancelled) return;
        setFfmpeg(health.ffmpeg);
        setVideos(library);
      })
      .catch((error: unknown) => {
        if (!cancelled) setNotice(error instanceof Error ? error.message : "Could not reach the API.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selected || selected.status === "ready" || selected.status === "failed") return;
    const timer = window.setInterval(() => {
      fetchVideo(selected.id)
        .then(replaceVideo)
        .catch(() => undefined);
    }, 1200);
    return () => window.clearInterval(timer);
  }, [selected, replaceVideo]);

  useEffect(() => {
    if (!selected || selected.status !== "ready") {
      setMoments([]);
      return;
    }
    let cancelled = false;
    setLoadingMoments(true);
    fetchMoments(selected.id, activeQuery)
      .then((rows) => {
        if (!cancelled) setMoments(rows);
      })
      .catch((error: unknown) => {
        if (!cancelled) setNotice(error instanceof Error ? error.message : "Search failed.");
      })
      .finally(() => {
        if (!cancelled) setLoadingMoments(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selected, activeQuery]);

  function choose(videoId: string) {
    setSelectedId(videoId);
    setQuery("");
    setActiveQuery("");
    setPlayhead(0);
    setNotice(null);
  }

  async function onUpload(file: File) {
    setUploading(true);
    setNotice(null);
    try {
      const created = await uploadVideo(file, interval);
      setVideos((current) => [created, ...current.filter((video) => video.id !== created.id)]);
      setSelectedId(created.id);
      setQuery("");
      setActiveQuery("");
      setPlayhead(0);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function onDelete(videoId: string) {
    const video = videos.find((item) => item.id === videoId);
    if (!video) return;
    if (!window.confirm(`Remove “${video.title}” from this library?`)) return;
    try {
      await deleteVideo(videoId);
      setVideos((current) => current.filter((item) => item.id !== videoId));
      if (selectedId === videoId) {
        setSelectedId(null);
        setMoments([]);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete that video.");
    }
  }

  function onSearch() {
    setActiveQuery(query.trim());
  }

  function onSeek(seconds: number) {
    const player = playerRef.current;
    if (!player) return;
    player.currentTime = seconds;
    void player.play().catch(() => undefined);
    setPlayhead(seconds);
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="mark" aria-hidden="true" />
          <div>
            <strong>VisionSeek</strong>
            <em>AI</em>
          </div>
        </div>
        <p className="topbar-note">Local moment search for speech and scenes</p>
        <span className={ffmpeg ? "pill ok" : "pill bad"}>{ffmpeg ? "FFmpeg ready" : "FFmpeg missing"}</span>
      </header>
      {notice ? (
        <p className="banner" role="status">
          {notice}
        </p>
      ) : null}
      <main className="workspace">
        <LibraryPane
          videos={videos}
          selectedId={selectedId}
          interval={interval}
          uploading={uploading}
          onInterval={setIntervalSeconds}
          onUpload={onUpload}
          onSelect={choose}
        />
        <StagePane
          video={selected}
          query={query}
          playhead={playhead}
          playerRef={playerRef}
          onQuery={setQuery}
          onSearch={onSearch}
          onTime={setPlayhead}
          onDelete={onDelete}
        />
        <MomentPane
          video={selected}
          moments={moments}
          query={activeQuery}
          playhead={playhead}
          loading={loadingMoments}
          onSeek={onSeek}
        />
      </main>
    </div>
  );
}
