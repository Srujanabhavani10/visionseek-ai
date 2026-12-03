import { useCallback, useEffect, useRef, useState } from "react";
import { deleteVideo, fetchHealth, fetchLibrary, fetchMoments, fetchSettings, fetchVideo, saveSettings, startIndex } from "./api";
import { LandingView } from "./components/LandingView";
import { StudioView } from "./components/StudioView";
import { TopNav, type StudioView as ViewName } from "./components/TopNav";
import { UploadView } from "./components/UploadView";
import type { Moment, Video, WorkflowStep } from "./types";

export function App() {
  const playerRef = useRef<HTMLVideoElement>(null);
  const [view, setView] = useState<ViewName>("landing");
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moments, setMoments] = useState<Moment[]>([]);
  const [workflow, setWorkflow] = useState<WorkflowStep[]>([]);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [interval, setIntervalSeconds] = useState(5);
  const [context, setContext] = useState("");
  const [aiMode, setAiMode] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [loadingMoments, setLoadingMoments] = useState(false);
  const [showSkeletons, setShowSkeletons] = useState(false);
  const [groqReady, setGroqReady] = useState(false);
  const [maskedKey, setMaskedKey] = useState("");
  const [keyOpen, setKeyOpen] = useState(false);
  const [keyInput, setKeyInput] = useState("");

  const selected = videos.find((video) => video.id === selectedId) ?? videos[0] ?? null;
  const indexed = videos.some((video) => video.status === "ready");

  const replaceVideo = useCallback((next: Video) => {
    setVideos((current) => current.map((video) => (video.id === next.id ? next : video)));
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchHealth(), fetchLibrary(), fetchSettings()])
      .then(([, library, settings]) => {
        if (cancelled) return;
        setVideos(library);
        setSelectedId((current) => current ?? library[0]?.id ?? null);
        setGroqReady(settings.groqConfigured);
        setMaskedKey(settings.groqKeyMasked);
        if (library[0]?.context) setContext(library[0].context);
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
    if (!selected || selected.status !== "ready" || !activeQuery) {
      setMoments([]);
      setWorkflow([]);
      setLoadingMoments(false);
      return;
    }
    let cancelled = false;
    setLoadingMoments(true);
    fetchMoments(selected.id, activeQuery, aiMode)
      .then((result) => {
        if (cancelled) return;
        setMoments(result.moments);
        setWorkflow(result.workflow);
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
  }, [selected, activeQuery, aiMode]);

  async function onUpload(file: File | null, url: string) {
    setUploading(true);
    setNotice(null);
    try {
      const created = await startIndex({ file, url, frameInterval: interval, context, aiMode });
      setVideos([created]);
      setSelectedId(created.id);
      setQuery("");
      setActiveQuery("");
      setMoments([]);
      setWorkflow([]);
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
    const next = query.trim();
    if (!next) return;
    setActiveQuery(next);
  }

  function onMode(next: boolean) {
    setAiMode(next);
  }

  async function remove(videoId: string) {
    const video = videos.find((item) => item.id === videoId);
    if (!video) return;
    if (!window.confirm(`Remove “${video.title}” and clear this studio?`)) return;
    try {
      await deleteVideo(videoId);
      setVideos([]);
      setSelectedId(null);
      setMoments([]);
      setWorkflow([]);
      setQuery("");
      setActiveQuery("");
      setView("upload");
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

  async function storeKey(value: string) {
    const saved = await saveSettings(value);
    setGroqReady(saved.groqConfigured);
    setMaskedKey(saved.groqKeyMasked);
    setKeyInput("");
    setKeyOpen(false);
    setNotice(saved.groqConfigured ? "Groq key saved on this machine." : "Groq key removed. Local models stay active.");
  }

  return (
    <div className="app">
      <TopNav
        view={view}
        aiMode={aiMode}
        groqReady={groqReady}
        indexed={indexed}
        onView={setView}
        onMode={onMode}
        onOpenKey={() => setKeyOpen(true)}
      />
      <main>
        {view === "landing" ? (
          <LandingView indexed={indexed} onStart={() => setView("upload")} onStudio={() => setView("studio")} />
        ) : null}
        {view === "upload" ? (
          <UploadView
            interval={interval}
            uploading={uploading}
            videos={videos}
            notice={notice}
            aiMode={aiMode}
            groqReady={groqReady}
            context={context}
            onInterval={setIntervalSeconds}
            onContext={setContext}
            onUpload={onUpload}
          />
        ) : null}
        {view === "studio" ? (
          <StudioView
            video={selected}
            moments={moments}
            workflow={workflow}
            query={query}
            playhead={playhead}
            selectedTime={selectedTime}
            loading={loadingMoments}
            showSkeletons={showSkeletons}
            aiMode={aiMode}
            playerRef={playerRef}
            onQuery={setQuery}
            onSearch={onSearch}
            onTime={setPlayhead}
            onSeek={onSeek}
            onMode={onMode}
            onToggleSkeletons={() => setShowSkeletons((current) => !current)}
          />
        ) : null}
      </main>
      <footer className="site-foot">
        <span>
          Engine: {aiMode ? "AI assisted (Groq)" : "Non-AI, running locally"} · Whisper · BLIP · Flat L2
        </span>
        {selected ? (
          <button type="button" className="text-button" onClick={() => remove(selected.id)}>
            Replace index
          </button>
        ) : (
          <span />
        )}
        <span>VisionSeek local studio</span>
      </footer>
      {keyOpen ? (
        <div className="modal-back" onClick={() => setKeyOpen(false)}>
          <form
            className="modal"
            onClick={(event) => event.stopPropagation()}
            onSubmit={(event) => {
              event.preventDefault();
              void storeKey(keyInput).catch((error: unknown) => {
                setNotice(error instanceof Error ? error.message : "Could not save the Groq key.");
              });
            }}
          >
            <header>
              <h3>Groq API key</h3>
              <button type="button" onClick={() => setKeyOpen(false)} aria-label="Close">
                ×
              </button>
            </header>
            <p>
              AI mode uses this key for vision captions while indexing and for picking a preferred moment during
              search. It is stored only in this studio’s local data folder.
            </p>
            <label>
              Groq API key
              <input
                type="password"
                value={keyInput}
                placeholder={maskedKey ? `Current: ${maskedKey}` : "gsk_..."}
                onChange={(event) => setKeyInput(event.target.value)}
                autoComplete="off"
              />
            </label>
            <div className="modal-actions">
              {groqReady ? (
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    void storeKey("").catch((error: unknown) => {
                      setNotice(error instanceof Error ? error.message : "Could not clear the Groq key.");
                    });
                  }}
                >
                  Clear key
                </button>
              ) : (
                <span />
              )}
              <button type="submit" className="primary">
                Save and activate
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
