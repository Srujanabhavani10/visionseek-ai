export type StudioView = "landing" | "upload" | "studio";

type Props = {
  view: StudioView;
  onView: (view: StudioView) => void;
};

export function TopNav({ view, onView }: Props) {
  return (
    <header className="nav">
      <button type="button" className="logo" onClick={() => onView("landing")}>
        <span className="logo-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M8 4.5h3.2v6.2H8zM12.8 8.2H16V15h-3.2zM8 13.2h3.2V19H8z" />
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
      </nav>
      <div className="nav-actions">
        <button type="button" className="new-video" onClick={() => onView("upload")}>
          + New Video
        </button>
        <span className="local-pill">
          <i />
          Local AI studio
        </span>
      </div>
    </header>
  );
}
