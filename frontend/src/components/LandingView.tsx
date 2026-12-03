type Props = {
  onStart: () => void;
};

export function LandingView({ onStart }: Props) {
  return (
    <section className="landing">
      <div className="hero-grid">
        <div>
          <p className="chip">Multimodal video intelligence</p>
          <h1>
            Find the moment.
            <span>Not the whole video.</span>
          </h1>
          <p className="lede">
            Pinpoint exact scenes or spoken lines, then jump the playhead there. Speech is transcribed
            and frames are captioned on this machine.
          </p>
          <button type="button" className="primary" onClick={onStart}>
            <Spark /> Build Video Index <span aria-hidden="true">›</span>
          </button>
        </div>
        <div className="orbit" aria-hidden="true">
          <span className="float-card one">00:04.2</span>
          <span className="float-card two">00:12.8</span>
          <span className="float-card three">00:41.0</span>
          <div className="source-card">
            <span className="play-orb">
              <svg viewBox="0 0 24 24">
                <path d="M9 7.5v9l8-4.5z" />
              </svg>
            </span>
            Source video
          </div>
        </div>
      </div>
      <div className="feature-block">
        <h2>Engineered for instant video search</h2>
        <p>Speech, pictures, and timestamps stay on your computer.</p>
        <div className="feature-row">
          <article>
            <span className="icon">
              <svg viewBox="0 0 24 24">
                <path d="M5 10a7 7 0 0 1 14 0M8 13a4 4 0 0 1 8 0M12 16v3" />
              </svg>
            </span>
            <strong>Speech with timestamps</strong>
            <small>Every spoken line keeps the time it was said.</small>
          </article>
          <article>
            <span className="icon">
              <svg viewBox="0 0 24 24">
                <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" />
                <circle cx="12" cy="12" r="2.4" />
              </svg>
            </span>
            <strong>Captions for frames</strong>
            <small>Sampled pictures are described so a scene can be found.</small>
          </article>
          <article>
            <span className="icon">
              <svg viewBox="0 0 24 24">
                <path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6z" />
              </svg>
            </span>
            <strong>Local by default</strong>
            <small>The index is built here. The video is not sent to a hosted model.</small>
          </article>
        </div>
      </div>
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
