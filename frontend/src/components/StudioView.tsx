import type { RefObject } from "react";
import { stamp } from "../format";
import type { Moment, Video, WorkflowStep } from "../types";

type Props = {
  video: Video | null;
  moments: Moment[];
  workflow: WorkflowStep[];
  query: string;
  playhead: number;
  selectedTime: number | null;
  loading: boolean;
  showSkeletons: boolean;
  aiMode: boolean;
  playerRef: RefObject<HTMLVideoElement | null>;
  onQuery: (value: string) => void;
  onSearch: () => void;
  onTime: (seconds: number) => void;
  onSeek: (seconds: number) => void;
  onMode: (aiMode: boolean) => void;
  onToggleSkeletons: () => void;
};

export function StudioView({
  video,
  moments,
  workflow,
  query,
  playhead,
  selectedTime,
  loading,
  showSkeletons,
  aiMode,
  playerRef,
  onQuery,
  onSearch,
  onTime,
  onSeek,
  onMode,
  onToggleSkeletons,
}: Props) {
  const ready = video?.status === "ready";
  const countLabel = loading
    ? aiMode
      ? "Running Groq reasoning…"
      : "Running local L2 search…"
    : moments.length
      ? `${moments.length} relevant moment${moments.length === 1 ? "" : "s"} (${aiMode ? "AI mode" : "local mode"})`
      : "Moments timeline";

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
          <span>
            {stamp(playhead)} <em>playhead</em>
          </span>
          <span>{selectedTime === null ? "Player ready" : `Selected ${stamp(selectedTime)}`}</span>
        </footer>
        {video && video.status !== "ready" && video.status !== "failed" ? <p className="indexing">{video.detail || "Indexing…"}</p> : null}
        {video?.status === "failed" && video.error ? <p className="fail">{video.error}</p> : null}
        {ready && (video.frameCount > 0 || video.segmentCount > 0) ? (
          <p className="stats">
            <span>
              <b>{video.frameCount}</b> frames indexed
            </span>
            <span>
              <b>{video.segmentCount}</b> audio moments
            </span>
            <span>
              <b>{video.device}</b> device
            </span>
          </p>
        ) : null}
      </article>
      <article className="panel">
        <header className="panel-head">
          <span>02</span>
          <div className="head-spread">
            <div className="head-line">
              <h2>Search Moments</h2>
              <em className={aiMode ? "ai-pill" : "local-pill-tag"}>{aiMode ? "AI Mode (Groq)" : "Non-AI (Local System)"}</em>
            </div>
            <p>Query what was shown or spoken in this video.</p>
          </div>
        </header>
        <div className={aiMode ? "engine-banner ai" : "engine-banner local"}>
          <div>
            <strong>{aiMode ? "AI mode active" : "Non-AI mode active"}</strong>
            <p>
              {aiMode
                ? "Search can ask Groq to pick the closest moment. Frame captions use Groq vision only when the index was built in AI mode with a key."
                : "Search stays on this machine with MiniLM and flat L2 distance. This query is not sent to Groq."}
            </p>
          </div>
          <div className="mode-toggle slim">
            <button type="button" className={aiMode ? "" : "on-local"} onClick={() => onMode(false)}>
              Local Non-AI
            </button>
            <button type="button" className={aiMode ? "on-ai" : ""} onClick={() => onMode(true)}>
              Groq AI Mode
            </button>
          </div>
        </div>
        {video?.context ? (
          <div className="context-banner">
            <b>Context enabled</b>
            <span>“{video.context}”</span>
          </div>
        ) : null}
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
              placeholder={
                aiMode
                  ? "Search dialogue, actions, or scenes (Groq key active)..."
                  : "Search dialogue or visual keywords (running locally)..."
              }
              disabled={!ready}
              onChange={(event) => onQuery(event.target.value)}
            />
          </label>
          <button type="submit" className="primary" disabled={!ready || loading}>
            Search
          </button>
        </form>
        {workflow.length > 0 ? (
          <div className={aiMode ? "workflow ai" : "workflow"}>
            <div className="workflow-head">
              <strong>{aiMode ? "AI-assisted workflow" : "Local workflow"}</strong>
              <span>{aiMode ? "Groq reasoning" : "Flat L2 on this machine"}</span>
            </div>
            <ol>
              {workflow.map((step) => (
                <li key={step.id}>
                  <b>
                    {step.title}
                    {step.engine ? <small>{step.engine}</small> : null}
                  </b>
                  <span>{step.detail}</span>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
        <div className="result-meta">
          <span>{countLabel}</span>
          <button type="button" className="text-button" onClick={onToggleSkeletons}>
            {showSkeletons ? "Hide skeleton preview" : "Preview loading skeletons"}
          </button>
        </div>
        <div className="result-list">
          {loading || showSkeletons
            ? [0, 1, 2, 3].map((item) => (
                <div key={item} className="skeleton-card">
                  <div className="skeleton thumb" />
                  <div className="skeleton-lines">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              ))
            : moments.map((moment, index) => {
                const text = moment.transcript || (moment.caption ? `Visual: ${moment.caption}` : "Untitled moment");
                const audio = Boolean(moment.transcript);
                const match = moment.score === null ? null : Math.round(moment.score * 100);
                const on = selectedTime !== null && Math.abs(selectedTime - moment.start) < 0.05;
                return (
                  <button
                    key={moment.id}
                    type="button"
                    className={on ? "result on" : "result"}
                    onClick={() => onSeek(moment.start)}
                  >
                    {moment.preferred ? (
                      <span className={aiMode ? "preferred ai" : "preferred"}>
                        <b>{aiMode ? "AI selected preferred moment" : "Top ranked local vector match"}</b>
                        <em>
                          {aiMode
                            ? `${match ?? 0}% relevance`
                            : moment.distance === null
                              ? ""
                              : `dist: ${moment.distance.toFixed(3)}`}
                        </em>
                      </span>
                    ) : null}
                    {aiMode && moment.reasoning ? (
                      <span className="insight">
                        <b>AI moment insight:</b> {moment.reasoning}
                      </span>
                    ) : null}
                    <span className="result-main">
                      <span className="thumb">
                        {moment.frameUrl ? <img src={moment.frameUrl} alt="" /> : null}
                        <i>{audio ? "Audio" : "Frame"}</i>
                      </span>
                      <span className="result-copy">
                        <span className="result-top">
                          <b>#{index + 1}</b>
                          <em>{stamp(moment.start)}</em>
                          <small className={audio ? "kind audio" : "kind visual"}>{audio ? "Audio" : "Visual"}</small>
                          {match !== null ? (
                            <small>
                              {aiMode ? `match ${match}%` : `similarity ${match}%${moment.distance === null ? "" : ` (L2 ${moment.distance.toFixed(2)})`}`}
                            </small>
                          ) : null}
                        </span>
                        <strong>{text}</strong>
                        {moment.transcript && moment.caption ? <small>Visual: {moment.caption}</small> : null}
                        {on ? (
                          <span className="seek-line">
                            <span>Seeking playhead to {stamp(moment.start)}</span>
                            <em>Active Moment</em>
                          </span>
                        ) : null}
                      </span>
                    </span>
                  </button>
                );
              })}
          {!loading && !showSkeletons && moments.length === 0 ? (
            <p className="empty-results">Your moments will appear here. Search to jump to a scene or a spoken line.</p>
          ) : null}
        </div>
      </article>
    </section>
  );
}
