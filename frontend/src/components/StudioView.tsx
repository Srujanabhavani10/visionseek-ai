import type { RefObject } from "react";
import { stamp } from "../format";
import type { Moment, Video } from "../types";

type Props = {
  video: Video | null;
  videos: Video[];
  moments: Moment[];
  query: string;
  playhead: number;
  selectedTime: number | null;
  loading: boolean;
  playerRef: RefObject<HTMLVideoElement | null>;
  onPick: (videoId: string) => void;
  onQuery: (value: string) => void;
  onSearch: () => void;
  onTime: (seconds: number) => void;
  onSeek: (seconds: number) => void;
};

export function StudioView({
  video,
  videos,
  moments,
  query,
  playhead,
  selectedTime,
  loading,
  playerRef,
  onPick,
  onQuery,
  onSearch,
  onTime,
  onSeek,
}: Props) {
  const active = moments.find((moment) => playhead >= moment.start && playhead < moment.end + 0.35);

  return (
    <section className="studio">
      <article className="panel">
        <header className="panel-head">
          <span>▶</span>
          <div>
            <h2>Timeline Player</h2>
            <p>Click any moment in search results to jump immediately to that playhead.</p>
          </div>
        </header>
        {videos.length > 1 ? (
          <label className="picker">
            Video
            <select value={video?.id ?? ""} onChange={(event) => onPick(event.target.value)}>
              {videos.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="player-shell">
          {video ? (
            <video
              ref={playerRef}
              key={video.id}
              src={`/api/library/${video.id}/stream`}
              controls
              playsInline
              onTimeUpdate={(event) => onTime(event.currentTarget.currentTime)}
            />
          ) : (
            <div className="player-empty">Index a video to open the player.</div>
          )}
        </div>
        <footer className="player-meta">
          <span>{stamp(playhead)} playhead</span>
          <span>Selected {stamp(selectedTime ?? 0)}</span>
        </footer>
        {video && video.status !== "ready" && video.status !== "failed" ? <p className="indexing">{video.detail || "Indexing…"}</p> : null}
        {video?.status === "failed" && video.error ? <p className="fail">{video.error}</p> : null}
      </article>
      <article className="panel">
        <header className="panel-head">
          <span>02</span>
          <div>
            <h2>Search Moments</h2>
            <p>Query what was shown or spoken in this video.</p>
          </div>
        </header>
        <form
          className="search-row"
          onSubmit={(event) => {
            event.preventDefault();
            onSearch();
          }}
        >
          <label className="search-field">
            <span className="sr">Search this video</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="6" />
              <path d="m16 16 4 4" />
            </svg>
            <input
              value={query}
              placeholder="a red boat at dawn"
              disabled={!video || video.status !== "ready"}
              onChange={(event) => onQuery(event.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={!video || video.status !== "ready"}>
            Search
          </button>
        </form>
        <div className="result-meta">
          <span>
            {loading ? "Searching…" : `${moments.length} relevant moment${moments.length === 1 ? "" : "s"}`}
          </span>
          {loading ? <span>Preview loading skeletons</span> : null}
        </div>
        <div className="result-list">
          {loading
            ? [0, 1].map((item) => <div key={item} className="skeleton" />)
            : moments.map((moment, index) => {
                const text = moment.transcript || (moment.caption ? `Visual: ${moment.caption}` : "Untitled moment");
                const on = active?.id === moment.id;
                return (
                  <button
                    key={moment.id}
                    type="button"
                    className={on ? "result on" : "result"}
                    onClick={() => onSeek(moment.start)}
                  >
                    <span className="thumb">
                      {moment.frameUrl ? <img src={moment.frameUrl} alt="" /> : null}
                      <i>Frame preview</i>
                    </span>
                    <span className="result-copy">
                      <span className="result-top">
                        <b>#{index + 1}</b>
                        <em>{stamp(moment.start)}</em>
                        {moment.score !== null ? <small>match {moment.score.toFixed(2)}</small> : null}
                      </span>
                      <strong>{text}</strong>
                      {moment.transcript && moment.caption ? <small>Visual: {moment.caption}</small> : null}
                      <span className="seek-line">
                        <span>Seeking playhead to {stamp(moment.start)}</span>
                        {on ? <em>Active Moment</em> : null}
                      </span>
                    </span>
                  </button>
                );
              })}
          {!loading && moments.length === 0 ? <p className="empty-results">No moments yet. Index a video, then search.</p> : null}
        </div>
      </article>
    </section>
  );
}
