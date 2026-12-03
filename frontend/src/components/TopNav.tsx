export type StudioView = "landing" | "upload" | "studio";

type Props = {
  view: StudioView;
  aiMode: boolean;
  groqReady: boolean;
  indexed: boolean;
  onView: (view: StudioView) => void;
  onMode: (aiMode: boolean) => void;
  onOpenKey: () => void;
};

export function TopNav({ view, aiMode, groqReady, indexed, onView, onMode, onOpenKey }: Props) {
  return (
    <header className="nav">
      <button type="button" className="logo" onClick={() => onView("landing")}>
        <span className="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 9 4.2-1.8 7-4.8 7-9V6z" />
          </svg>
        </span>
        Vision <span>/ Seek</span>
      </button>
      <nav className="nav-links">
        {(
          [
            ["landing", "Landing"],
            ["upload", "Upload"],
            ["studio", "Studio"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={view === id ? "nav-link on" : "nav-link"} onClick={() => onView(id)}>
            {label}
          </button>
        ))}
        <div className="mode-toggle" role="group" aria-label="Engine mode">
          <button type="button" className={aiMode ? "" : "on-local"} onClick={() => onMode(false)}>
            Non-AI (Local)
          </button>
          <button type="button" className={aiMode ? "on-ai" : ""} onClick={() => onMode(true)}>
            AI Mode (Groq)
          </button>
        </div>
        {indexed ? (
          <button type="button" className="new-video" onClick={() => onView("upload")}>
            + New Video
          </button>
        ) : null}
        <button type="button" className={groqReady ? "groq-pill on" : "groq-pill"} onClick={onOpenKey}>
          {groqReady ? "Groq key set" : "Connect Groq"}
        </button>
      </nav>
    </header>
  );
}
