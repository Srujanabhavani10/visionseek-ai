import type { RefObject } from "react";
import { clock } from "../format";
import type { Video, VideoStatus } from "../types";

const STEPS: { id: VideoStatus; label: string }[] = [
  { id: "preparing", label: "Prepare" },
  { id: "transcribing", label: "Transcribe" },
  { id: "captioning", label: "Caption" },
  { id: "indexing", label: "Index" },
];

type Props = {
  video: Video | null;
  query: string;
  playhead: number;
  playerRef: RefObject<HTMLVideoElement | null>;
  onQuery: (value: string) => void;
  onSearch: () => void;
  onTime: (seconds: number) => void;
  onDelete: (videoId: string) => void;
};

export function StagePane({
  video,
  query,
  playhead,
  playerRef,
  onQuery,
  onSearch,
  onTime,
  onDelete,
}: Props) {
  if (!video) {
    return (
      <section className="stage">
        <div className="hero">
          <p className="eyebrow">VisionSeek AI</p>
          <h1>
            Search the moment,
            <br />
            not the timeline.
          </h1>
          <p className="lede">
            Add a video. Speech is transcribed, sampled frames are captioned, and both become a
            searchable index. Pick a result and the playhead moves there.
          </p>
          <ol className="capabilities">
            <li>
              <span>01</span>
              Timestamped speech
            </li>
            <li>
              <span>02</span>
              Captions for sampled frames
            </li>
            <li>
              <span>03</span>
              Meaning search, then seek
            </li>
          </ol>
        </div>
      </section>
    );
  }

  const busy = video.status !== "ready" && video.status !== "failed";
  const stepIndex = STEPS.findIndex((step) => step.id === video.status);

  return (
    <section className="stage">
      <header className="stage-head">
        <div>
          <p className="eyebrow">{busy ? "Indexing" : video.status === "failed" ? "Needs attention" : "Studio"}</p>
          <h2>{video.title}</h2>
        </div>
        <div className="stage-actions">
          <span className="clock">
            {clock(playhead)} / {clock(video.duration)}
          </span>
          <button type="button" className="text-button" onClick={() => onDelete(video.id)} disabled={busy}>
            Remove
          </button>
        </div>
      </header>
      <div className="player-shell">
        <video
          ref={playerRef}
          key={video.id}
          src={`/api/library/${video.id}/stream`}
          controls
          playsInline
          onTimeUpdate={(event) => onTime(event.currentTarget.currentTime)}
        />
      </div>
      {busy ? (
        <div className="steps" aria-live="polite">
          <ol>
            {STEPS.map((step, index) => {
              const state = stepIndex < 0 ? "wait" : index < stepIndex ? "done" : index === stepIndex ? "now" : "wait";
              return (
                <li key={step.id} className={state}>
                  {step.label}
                </li>
              );
            })}
          </ol>
          <p>{video.detail || "Working through the file."} The first video also downloads the speech, vision, and embedding models.</p>
        </div>
      ) : null}
      {video.status === "failed" && video.error ? <p className="fail">{video.error}</p> : null}
      <form
        className="search"
        onSubmit={(event) => {
          event.preventDefault();
          onSearch();
        }}
      >
        <label htmlFor="moment-query">Search this video</label>
        <div>
          <input
            id="moment-query"
            value={query}
            placeholder="A phrase you remember, or something on screen"
            disabled={video.status !== "ready"}
            onChange={(event) => onQuery(event.target.value)}
          />
          <button type="submit" disabled={video.status !== "ready"}>
            Search
          </button>
        </div>
      </form>
    </section>
  );
}
