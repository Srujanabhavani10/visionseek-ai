import { useState } from "react";
import type { Video } from "../types";

type Props = {
  interval: number;
  uploading: boolean;
  videos: Video[];
  notice: string | null;
  aiMode: boolean;
  groqReady: boolean;
  context: string;
  onInterval: (value: number) => void;
  onContext: (value: string) => void;
  onUpload: (file: File | null, url: string) => void;
};

export function UploadView({
  interval,
  uploading,
  videos,
  notice,
  aiMode,
  groqReady,
  context,
  onInterval,
  onContext,
  onUpload,
}: Props) {
  const [hot, setHot] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [localNote, setLocalNote] = useState<string | null>(null);
  const active = videos.find((video) => video.status !== "ready" && video.status !== "failed");
  const tip = ((interval - 2) / 18) * 100;

  function take(next: File | undefined) {
    if (!next) return;
    setFile(next);
    setLocalNote(null);
  }

  return (
    <section className="upload-wrap">
      <form
        className="upload-card"
        onSubmit={(event) => {
          event.preventDefault();
          if (!file && !url.trim()) {
            setLocalNote("Drop a video file or paste a public video link.");
            return;
          }
          setLocalNote(null);
          onUpload(file, url);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setHot(true);
        }}
        onDragLeave={() => setHot(false)}
        onDrop={(event) => {
          event.preventDefault();
          setHot(false);
          take(event.dataTransfer.files[0]);
        }}
      >
        <div className="card-title">
          <span>01</span>
          <div>
            <h2>Build your index</h2>
            <p>Provide a local video file or a public link to index frames and speech.</p>
          </div>
        </div>
        <label className={hot ? "dropzone hot" : "dropzone"}>
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm,.mkv,.m4v"
            onChange={(event) => take(event.target.files?.[0])}
          />
          <span className="up-arrow" aria-hidden="true">
            ↑
          </span>
          <strong>{file ? file.name : "Drop a video file here"}</strong>
          <small>{file ? "Video file selected" : "MP4, WebM, or MOV formats supported"}</small>
        </label>
        <p className="or-line">or provide a url</p>
        <input
          className="url-field"
          value={url}
          placeholder="https://youtube.com/watch?..."
          onChange={(event) => setUrl(event.target.value)}
        />
        <div className="context-card">
          <div className="context-head">
            <strong>Video context / description</strong>
            <span className="optional">Optional</span>
            <em className={aiMode ? "ai-pill" : "local-pill-tag"}>{aiMode ? (groqReady ? "Groq vision enabled" : "AI mode active") : "Local non-AI mode"}</em>
          </div>
          <p>
            {aiMode
              ? "AI mode sends sampled frames to Groq vision while the index is built, then can rerank a search with that context."
              : "Non-AI mode captions frames locally and ranks them by vector distance. The context is kept for when you switch to AI mode."}
          </p>
          <textarea
            rows={3}
            value={context}
            placeholder="e.g. The actress was photobombing her fans who were taking a photo together..."
            onChange={(event) => onContext(event.target.value)}
          />
        </div>
        <label className="interval">
          <span>
            Frame Sampling Interval <b>{interval}s</b>
          </span>
          <div className="range-wrap">
            <span className="range-tip" style={{ left: `${tip}%` }}>
              {interval}s
            </span>
            <input
              type="range"
              min={2}
              max={20}
              step={1}
              value={interval}
              onChange={(event) => onInterval(Number(event.target.value))}
            />
          </div>
        </label>
        <button type="submit" className="primary wide" disabled={uploading}>
          <Spark /> {uploading ? "Uploading…" : `Build Index (${aiMode ? "AI Assisted (Groq)" : "Non-AI (Local System)"})`}{" "}
          <span aria-hidden="true">›</span>
        </button>
        <p className="status-line">
          <i />
          {localNote || notice || (active ? active.detail || "Indexing the video." : "No index yet. Add a video to begin.")}
        </p>
      </form>
    </section>
  );
}

function Spark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
    </svg>
  );
}
