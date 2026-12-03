import { useEffect } from "react";
import { clock } from "../format";
import type { Moment, Video } from "../types";

type Props = {
  video: Video | null;
  moments: Moment[];
  query: string;
  playhead: number;
  loading: boolean;
  onSeek: (seconds: number) => void;
};

export function MomentPane({ video, moments, query, playhead, loading, onSeek }: Props) {
  const activeId = moments.find((moment) => playhead >= moment.start && playhead < moment.end + 0.35)?.id ?? null;

  useEffect(() => {
    if (!activeId) return;
    document.getElementById(`moment-${activeId}`)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  return (
    <aside className="moments">
      <div className="pane-head">
        <p className="eyebrow">{query ? "Matches" : "Moments"}</p>
        <h2>{query ? `“${query}”` : "Along the video"}</h2>
      </div>
      {loading ? <p className="muted">Looking through the index…</p> : null}
      {!loading && moments.length === 0 ? <p className="muted">{emptyCopy(video, query)}</p> : null}
      <ol className="moment-list">
        {moments.map((moment) => (
          <li key={moment.id}>
            <button
              id={`moment-${moment.id}`}
              type="button"
              className={moment.id === activeId ? "moment active" : "moment"}
              onClick={() => onSeek(moment.start)}
            >
              {moment.frameUrl ? <img src={moment.frameUrl} alt="" /> : <span className="frame-fallback" />}
              <span>
                <span className="moment-meta">
                  <time>{clock(moment.start)}</time>
                  {moment.score !== null ? <em>{moment.score.toFixed(2)}</em> : null}
                </span>
                {moment.transcript ? <strong>{moment.transcript}</strong> : null}
                {moment.caption ? <small>Seen: {moment.caption}</small> : null}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </aside>
  );
}

function emptyCopy(video: Video | null, query: string): string {
  if (!video) return "Choose a video to see its moments.";
  if (video.status === "failed") return "Indexing did not finish, so there is nothing to search.";
  if (video.status !== "ready") return "Moments appear here when the index is ready.";
  if (query) return "Nothing in this video matched that search.";
  if (video.momentCount === 0) return "No speech or scene captions were produced for this file.";
  return "No moments to show.";
}
