import { useState } from "react";
import type { Video } from "../types";

type Props = {
  interval: number;
  uploading: boolean;
  videos: Video[];
  notice: string | null;
  onInterval: (value: number) => void;
  onUpload: (file: File) => void;
};

export function UploadView({ interval, uploading, videos, notice, onInterval, onUpload }: Props) {
  const [hot, setHot] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [localNote, setLocalNote] = useState<string | null>(null);
  const ready = videos.some((video) => video.status === "ready");
  const active = videos.find((video) => video.status !== "ready" && video.status !== "failed");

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
          if (!file) {
            setLocalNote(url.trim() ? "Add a video file. A link cannot be indexed in this studio." : "Drop a video file first.");
            return;
          }
          onUpload(file);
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
            <p>Provide a local video file to index visual frames and transcript audio.</p>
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
          <small>MP4, WebM, or MOV formats supported</small>
        </label>
        <p className="or-line">or provide a url</p>
        <input
          className="url-field"
          value={url}
          placeholder="https://youtube.com/watch?..."
          onChange={(event) => setUrl(event.target.value)}
        />
        <label className="interval">
          <span>
            Frame Sample Interval <b>{interval}s</b>
          </span>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={interval}
            onChange={(event) => onInterval(Number(event.target.value))}
          />
        </label>
        <button type="submit" className="primary wide" disabled={uploading}>
          <Spark /> {uploading ? "Uploading…" : "Build Searchable Index"} <span aria-hidden="true">›</span>
        </button>
        <p className="status-line">
          <i />
          {localNote ||
            notice ||
            (active ? active.detail || "Indexing the video." : ready ? "Existing index loaded and ready to search." : "No index yet. Add a video to begin.")}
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
