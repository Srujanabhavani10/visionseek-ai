import { useState } from "react";
import { clock, fileSize } from "../format";
import type { Video } from "../types";

type Props = {
  videos: Video[];
  selectedId: string | null;
  interval: number;
  uploading: boolean;
  onInterval: (value: number) => void;
  onUpload: (file: File) => void;
  onSelect: (videoId: string) => void;
};

export function LibraryPane({
  videos,
  selectedId,
  interval,
  uploading,
  onInterval,
  onUpload,
  onSelect,
}: Props) {
  const [hot, setHot] = useState(false);
  const [picked, setPicked] = useState<File | null>(null);

  function take(file: File | undefined) {
    if (!file) return;
    setPicked(file);
  }

  return (
    <aside className="library">
      <div className="pane-head">
        <p className="eyebrow">Library</p>
        <h2>Videos</h2>
      </div>
      <form
        className={hot ? "drop drop-hot" : "drop"}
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
        onSubmit={(event) => {
          event.preventDefault();
          if (picked) onUpload(picked);
        }}
      >
        <label className="file-label">
          <input
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.mov,.webm,.mkv,.m4v"
            onChange={(event) => take(event.target.files?.[0])}
          />
          <span>{picked ? picked.name : "Drop a video, or browse"}</span>
          <small>{picked ? fileSize(picked.size) : "mp4, mov, webm, mkv"}</small>
        </label>
        <label className="slider">
          <span>Sample a frame every {interval}s</span>
          <input
            type="range"
            min={2}
            max={8}
            step={1}
            value={interval}
            onChange={(event) => onInterval(Number(event.target.value))}
          />
        </label>
        <button type="submit" disabled={!picked || uploading}>
          {uploading ? "Uploading…" : "Index this video"}
        </button>
      </form>
      <ul className="video-list">
        {videos.length === 0 ? <li className="empty-list">Nothing indexed yet.</li> : null}
        {videos.map((video) => (
          <li key={video.id}>
            <button
              type="button"
              className={video.id === selectedId ? "video-row selected" : "video-row"}
              onClick={() => onSelect(video.id)}
            >
              <span>
                <strong>{video.title}</strong>
                <small>
                  {clock(video.duration)} · {labelFor(video)}
                </small>
              </span>
              <i className={`dot ${video.status}`} />
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function labelFor(video: Video): string {
  if (video.status === "ready") {
    return video.momentCount === 1 ? "1 moment" : `${video.momentCount} moments`;
  }
  if (video.status === "failed") return "Failed";
  return video.detail || "Indexing";
}
