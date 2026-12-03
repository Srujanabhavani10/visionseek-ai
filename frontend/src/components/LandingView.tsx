type Props = {
  indexed: boolean;
  onStart: () => void;
  onStudio: () => void;
};

export function LandingView({ indexed, onStart, onStudio }: Props) {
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
            Pinpoint exact scenes or spoken lines, then jump the playhead there. Non-AI mode stays on
            this machine. AI mode uses a Groq key for vision captions and a reasoned pick.
          </p>
          <div className="cta-row">
            <button type="button" className="primary" onClick={onStart}>
              <Spark /> Build Video Index <span aria-hidden="true">›</span>
            </button>
            {indexed ? (
              <button type="button" className="ghost" onClick={onStudio}>
                Open Studio <span aria-hidden="true">›</span>
              </button>
            ) : null}
          </div>
        </div>
        <div className="orbit" aria-hidden="true">
          <span className="float-card one">00:04.2</span>
          <span className="float-card two">00:12.8</span>
          <span className="float-card three">00:27.5</span>
          <span className="float-card four">00:41.0</span>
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
        <h2>Engineered for dual search intelligence</h2>
        <p>Run locally by default, or turn on AI mode after saving a Groq key.</p>
        <div className="feature-row">
          <article>
            <span className="icon">CPU</span>
            <strong>Non-AI mode</strong>
            <small>Whisper, BLIP, and a flat L2 index run here. That search does not call Groq.</small>
          </article>
          <article>
            <span className="icon">AI</span>
            <strong>AI mode (Groq)</strong>
            <small>With a saved key, Groq vision captions frames and can choose the preferred moment.</small>
          </article>
          <article>
            <span className="icon">
              <svg viewBox="0 0 24 24">
                <path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6z" />
              </svg>
            </span>
            <strong>Local storage</strong>
            <small>The video, frames, and embeddings stay in this studio until you replace them.</small>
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
