import { useCallback, useEffect, useRef, useState } from "react";
import { deleteVideo, fetchHealth, fetchLibrary, fetchMoments, fetchVideo, uploadVideo } from "./api";
import { LandingView } from "./components/LandingView";
import { StudioView } from "./components/StudioView";
import { TopNav, type StudioView as ViewName } from "./components/TopNav";
import { UploadView } from "./components/UploadView";
import type { Moment, Video } from "./types";

export function App() {
  const playerRef = useRef<HTMLVideoElement>(null);
  const [view, setView] = useState<ViewName>("landing");
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [interval, setIntervalSeconds] = useState(5);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [loadingMoments, setLoadingMoments] = useState(false);

  const selected = videos.find((video) => video.id === selectedId) ?? videos[0] ?? null;

  const replaceVideo = useCallback((next: Video) => {
    setVideos((current) => current.map((video) => (video.id === next.id ? next : video)));
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchHealth(), fetchLibrary()])
      .then(([, library]) => {
        if (cancelled) return;
        setVideos(library);
        setSelectedId((current) => current ?? library[0]?.id ?? null);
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
      setSelectedTime(null);
      setView("studio");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  function onSearch() {
    setActiveQuery(query.trim());
  }

  async function remove(videoId: string) {
    const video = videos.find((item) => item.id === videoId);
    if (!video) return;
    if (!window.confirm(`Remove “${video.title}” from this library?`)) return;
    try {
      await deleteVideo(videoId);
      const remaining = videos.filter((item) => item.id !== videoId);
      setVideos(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      setMoments([]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not delete that video.");
    }
  }

  function onSeek(seconds: number) {
    const player = playerRef.current;
    setSelectedTime(seconds);
    if (!player) return;
    player.currentTime = seconds;
    void player.play().catch(() => undefined);
    setPlayhead(seconds);
  }

  return (
    <div className="app">
      <TopNav view={view} onView={setView} />
      <main>
        {view === "landing" ? <LandingView onStart={() => setView("upload")} /> : null}
        {view === "upload" ? (
          <UploadView
            interval={interval}
            uploading={uploading}
            videos={videos}
            notice={notice}
            onInterval={setIntervalSeconds}
            onUpload={onUpload}
          />
        ) : null}
        {view === "studio" ? (
          <StudioView
            video={selected}
            videos={videos}
            moments={moments}
            query={query}
            playhead={playhead}
            selectedTime={selectedTime}
            loading={loadingMoments}
            playerRef={playerRef}
            onPick={(videoId) => {
              setSelectedId(videoId);
              setQuery("");
              setActiveQuery("");
              setPlayhead(0);
              setSelectedTime(null);
            }}
            onQuery={setQuery}
            onSearch={onSearch}
            onTime={setPlayhead}
            onSeek={onSeek}
          />
        ) : null}
      </main>
      <footer className="site-foot">
        <span>Powered by Whisper, BLIP, and MiniLM</span>
        {selected ? (
          <button type="button" className="text-button" onClick={() => remove(selected.id)}>
            Remove current video
          </button>
        ) : (
          <span />
        )}
        <span>VisionSeek local studio</span>
      </footer>
    </div>
  );
}
