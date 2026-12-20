import { Component, useState, type ErrorInfo, type FormEvent, type ReactNode } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import type { Doc, Id } from "../convex/_generated/dataModel";
import "./App.css";

type IconName =
  | "arrow"
  | "check"
  | "clock"
  | "globe"
  | "inbox"
  | "plus"
  | "radar"
  | "refresh"
  | "spark"
  | "trash";

const iconShapes: Record<IconName, ReactNode> = {
  arrow: <path d="M7 17 17 7M8 7h9v9" />,
  check: <path d="m5 12 4 4L19 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
    </>
  ),
  inbox: (
    <>
      <path d="M4 5h16l2 11v3H2v-3L4 5Z" />
      <path d="M2 14h5l2 3h6l2-3h5" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  radar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="4" />
      <path d="m12 12 6-6" />
      <path d="M12 3v2M21 12h-2M12 21v-2M3 12h2" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 7v5h-5M4 17v-5h5" />
      <path d="M5.5 9A7 7 0 0 1 18 6l2 2M4 16l2 2a7 7 0 0 0 12.5-3" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z" />
      <path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3" />
    </>
  ),
};

function Icon({
  name,
  size = 18,
}: {
  name: IconName;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.7"
      viewBox="0 0 24 24"
      width={size}
    >
      {iconShapes[name]}
    </svg>
  );
}

function formatTimestamp(timestamp?: number) {
  if (timestamp === undefined) {
    return "Never";
  }
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function getHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Try again.";
}

function splitDiff(diffSnippet: string) {
  const before: string[] = [];
  const after: string[] = [];
  let activeSide: "before" | "after" | null = null;

  for (const line of diffSnippet.split(/\r?\n/)) {
    if (line.startsWith("- ")) {
      activeSide = "before";
      before.push(line.slice(2));
    } else if (line.startsWith("+ ")) {
      activeSide = "after";
      after.push(line.slice(2));
    } else if (activeSide === "before") {
      before.push(line);
    } else if (activeSide === "after") {
      after.push(line);
    }
  }

  return {
    before: before.join("\n"),
    after: after.join("\n"),
  };
}

type Notice = {
  kind: "success" | "error";
  message: string;
};

export function SetupNotice() {
  return (
    <main className="setup-screen">
      <section className="setup-card">
        <div className="brand-mark brand-mark-large">
          <Icon name="radar" size={25} />
        </div>
        <p className="eyebrow">ONE LAST CONNECTION</p>
        <h1>Connect your Convex deployment.</h1>
        <p className="setup-copy">
          The dashboard needs your public Convex URL to load watchers and
          change alerts. Add it locally, then refresh this page.
        </p>
        <pre className="setup-code">
          <code>VITE_CONVEX_URL=https://your-deployment.convex.cloud</code>
        </pre>
        <p className="setup-footnote">
          Put this in <code>.env.local</code>. Never put API keys in frontend
          environment variables.
        </p>
      </section>
    </main>
  );
}

type ErrorBoundaryState = {
  error: Error | null;
};

export class DashboardErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Dashboard failed to render", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="setup-screen">
          <section className="setup-card">
            <div className="brand-mark brand-mark-large error-mark">
              <Icon name="inbox" size={25} />
            </div>
            <p className="eyebrow">CONNECTION ISSUE</p>
            <h1>We couldn't load your dashboard.</h1>
            <p className="setup-copy">{this.state.error.message}</p>
            <button
              className="button button-dark"
              onClick={() => this.setState({ error: null })}
              type="button"
            >
              <Icon name="refresh" />
              Try again
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

function LoadingCards() {
  return (
    <div className="watcher-list" aria-label="Loading watchers">
      {[0, 1].map((item) => (
        <div className="skeleton-card" key={item}>
          <div className="skeleton skeleton-heading" />
          <div className="skeleton skeleton-line" />
          <div className="skeleton skeleton-line skeleton-short" />
        </div>
      ))}
    </div>
  );
}

function DiffPreview({ diffSnippet }: { diffSnippet: string }) {
  const { before, after } = splitDiff(diffSnippet);
  return (
    <div className="diff-grid">
      <div className="diff-column diff-before">
        <span className="diff-label">
          <span className="diff-dot" />
          Before
        </span>
        <pre>{before || "No earlier snapshot"}</pre>
      </div>
      <div className="diff-column diff-after">
        <span className="diff-label">
          <span className="diff-dot" />
          After
        </span>
        <pre>{after || "No new excerpt"}</pre>
      </div>
    </div>
  );
}

function WatcherCard({
  watcher,
  isChecking,
  isDeleting,
  onCheck,
  onDelete,
}: {
  watcher: Doc<"watchers">;
  isChecking: boolean;
  isDeleting: boolean;
  onCheck: (watcherId: Id<"watchers">) => void;
  onDelete: (watcherId: Id<"watchers">, label: string) => void;
}) {
  const statusLabel = {
    idle: "Watching",
    checking: "Checking",
    error: "Needs attention",
  }[watcher.status];

  return (
    <article className="watcher-card">
      <div className="watcher-card-head">
        <div className="watcher-site-icon">
          <Icon name="globe" size={20} />
        </div>
        <div className="watcher-identity">
          <div className="watcher-title-row">
            <h3>{watcher.label}</h3>
            <span className={`status-pill status-${watcher.status}`}>
              <span className="status-dot" />
              {statusLabel}
            </span>
          </div>
          <a
            className="watcher-url"
            href={watcher.url}
            rel="noreferrer"
            target="_blank"
          >
            {getHostname(watcher.url)}
            <Icon name="arrow" size={13} />
          </a>
        </div>
        <button
          aria-label={`Delete ${watcher.label} and its history`}
          className="icon-button delete-button"
          disabled={isDeleting}
          onClick={() => onDelete(watcher._id, watcher.label)}
          title="Delete watcher and history"
          type="button"
        >
          <Icon name="trash" size={17} />
        </button>
      </div>

      <p className="watch-prompt">{watcher.watchPrompt}</p>

      {watcher.status === "error" && watcher.lastError && (
        <div className="watcher-error" role="status">
          <span className="error-indicator" />
          {watcher.lastError}
        </div>
      )}

      <div className="watcher-card-footer">
        <div className="watcher-times">
          <div>
            <span className="meta-label">Last checked</span>
            <strong>{formatTimestamp(watcher.lastCheckedAt)}</strong>
          </div>
          <div>
            <span className="meta-label">Last changed</span>
            <strong>{formatTimestamp(watcher.lastChangedAt)}</strong>
          </div>
        </div>
        <button
          className="button button-check"
          disabled={isChecking || isDeleting}
          onClick={() => onCheck(watcher._id)}
          type="button"
        >
          <Icon name={isChecking ? "clock" : "refresh"} size={16} />
          {isChecking ? "Checking…" : "Check now"}
        </button>
      </div>
    </article>
  );
}

export default function App() {
  const watchers = useQuery(api.watchers.listWatchers, {});
  const changes = useQuery(api.watchers.listRecentChangeAlerts, {});
  const addWatcher = useMutation(api.watchers.addWatcher);
  const deleteWatcher = useMutation(api.watchers.deleteWatcher);
  const markChangeRead = useMutation(api.watchers.markChangeRead);
  const checkWatcher = useAction(api.scraper.checkWatcher);

  const [form, setForm] = useState({ url: "", label: "", watchPrompt: "" });
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [checkingIds, setCheckingIds] = useState<Set<Id<"watchers">>>(
    () => new Set(),
  );
  const [deletingIds, setDeletingIds] = useState<Set<Id<"watchers">>>(
    () => new Set(),
  );
  const [markingReadIds, setMarkingReadIds] = useState<Set<Id<"changes">>>(
    () => new Set(),
  );

  const isLoading = watchers === undefined || changes === undefined;
  const unreadCount = changes?.filter((change) => !change.isRead).length ?? 0;
  const checkingCount =
    watchers?.filter((watcher) => watcher.status === "checking").length ?? 0;
  const latestCheck =
    watchers?.reduce(
      (latest, watcher) => Math.max(latest, watcher.lastCheckedAt ?? 0),
      0,
    ) ?? 0;

  async function handleAddWatcher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setNotice(null);

    const url = form.url.trim();
    const label = form.label.trim();
    const watchPrompt = form.watchPrompt.trim();
    try {
      new URL(url);
    } catch {
      setFormError("Enter a valid URL, including https://.");
      return;
    }
    if (!label || !watchPrompt) {
      setFormError("Add a label and a description of what to watch.");
      return;
    }

    setIsAdding(true);
    try {
      await addWatcher({ url, label, watchPrompt });
      setForm({ url: "", label: "", watchPrompt: "" });
      setNotice({ kind: "success", message: `${label} is now on your watchlist.` });
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setIsAdding(false);
    }
  }

  async function handleCheck(watcherId: Id<"watchers">) {
    setNotice(null);
    setCheckingIds((current) => new Set(current).add(watcherId));
    try {
      const result = await checkWatcher({ watcherId });
      const message =
        result.status === "unchanged"
          ? "Check complete — no changes found."
          : result.status === "initial"
            ? "First snapshot captured and added to your digest."
            : "Change found and added to your digest.";
      setNotice({ kind: "success", message });
    } catch (error) {
      setNotice({ kind: "error", message: errorMessage(error) });
    } finally {
      setCheckingIds((current) => {
        const next = new Set(current);
        next.delete(watcherId);
        return next;
      });
    }
  }

  async function handleDelete(watcherId: Id<"watchers">, label: string) {
    if (!window.confirm(`Delete "${label}" and its snapshots and alerts?`)) {
      return;
    }
    setNotice(null);
    setDeletingIds((current) => new Set(current).add(watcherId));
    try {
      await deleteWatcher({ watcherId });
      setNotice({ kind: "success", message: `${label} and its history were deleted.` });
    } catch (error) {
      setNotice({ kind: "error", message: errorMessage(error) });
    } finally {
      setDeletingIds((current) => {
        const next = new Set(current);
        next.delete(watcherId);
        return next;
      });
    }
  }

  async function handleMarkRead(changeId: Id<"changes">) {
    setNotice(null);
    setMarkingReadIds((current) => new Set(current).add(changeId));
    try {
      await markChangeRead({ changeId });
    } catch (error) {
      setNotice({ kind: "error", message: errorMessage(error) });
    } finally {
      setMarkingReadIds((current) => {
        const next = new Set(current);
        next.delete(changeId);
        return next;
      });
    }
  }

  return (
    <div className="app-shell" id="overview">
      <aside className="sidebar">
        <a aria-label="Smart Web Watcher home" className="brand" href="#overview">
          <span className="brand-mark">
            <Icon name="radar" size={21} />
          </span>
          <span className="brand-name">
            <strong>watchtower</strong>
            <small>SMART WEB WATCHER</small>
          </span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <div className="workspace-switch">
          <span className="workspace-avatar">S</span>
          <span>
            <strong>My watchlist</strong>
            <small>Personal space</small>
          </span>
          <span className="switch-chevron">⌄</span>
        </div>

        <nav aria-label="Main navigation" className="main-nav">
          <a className="nav-link nav-link-active" href="#overview">
            <Icon name="radar" size={18} />
            Overview
          </a>
          <a className="nav-link" href="#watchers">
            <Icon name="globe" size={18} />
            My watchers
            <span className="nav-count">{watchers?.length ?? "—"}</span>
          </a>
          <a className="nav-link" href="#digest">
            <Icon name="inbox" size={18} />
            Change digest
            {unreadCount > 0 && <span className="nav-unread">{unreadCount}</span>}
          </a>
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-help">
          <div className="help-orbit">
            <Icon name="spark" size={19} />
          </div>
          <strong>Stay one step ahead.</strong>
          <p>Small changes can make a big difference. Keep an eye on what matters.</p>
          <a href="#add-watcher">
            Add a watcher <Icon name="arrow" size={14} />
          </a>
        </div>
        <div className="sidebar-footer">
          <span className="connection-indicator" />
          <span>Live sync with Convex</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="mobile-header">
          <a aria-label="Smart Web Watcher home" className="brand" href="#overview">
            <span className="brand-mark">
              <Icon name="radar" size={20} />
            </span>
            <span className="brand-name">
              <strong>watchtower</strong>
              <small>SMART WEB WATCHER</small>
            </span>
          </a>
          <span className="mobile-live"><span className="connection-indicator" /> LIVE</span>
        </header>

        <div className="content-wrap">
          <div className="topline">
            <div className="breadcrumb">
              <span>Workspace</span>
              <span className="breadcrumb-separator">/</span>
              <strong>Overview</strong>
            </div>
            <div className="live-status">
              <span className="connection-indicator" />
              Convex connected
            </div>
          </div>

          <section className="page-heading">
            <div>
              <p className="eyebrow">YOUR CORNER OF THE WEB, COVERED</p>
              <h1>
                Notice the <span>little things.</span>
              </h1>
              <p className="page-subtitle">
                Keep tabs on the pages you care about. We’ll let you know when
                something worth noticing changes.
              </p>
            </div>
            <div className="heading-stamp">
              <div className="stamp-icon"><Icon name="spark" size={22} /></div>
              <span>QUIETLY<br />ON WATCH</span>
            </div>
          </section>

          <section aria-label="Watchlist summary" className="stats-grid">
            <article className="stat-card stat-card-primary">
              <div className="stat-icon"><Icon name="globe" size={18} /></div>
              <span className="stat-label">Pages watched</span>
              <strong className="stat-value">{watchers ? watchers.length : "—"}</strong>
              <span className="stat-footnote">Across your watchlist</span>
            </article>
            <article className="stat-card">
              <div className="stat-icon stat-icon-peach"><Icon name="inbox" size={18} /></div>
              <span className="stat-label">Unread changes</span>
              <strong className="stat-value">{changes ? unreadCount : "—"}</strong>
              <span className="stat-footnote">Ready for your review</span>
            </article>
            <article className="stat-card">
              <div className="stat-icon stat-icon-blue"><Icon name="clock" size={18} /></div>
              <span className="stat-label">Checks running</span>
              <strong className="stat-value">{watchers ? checkingCount : "—"}</strong>
              <span className="stat-footnote">
                Last check {latestCheck ? formatTimestamp(latestCheck) : "not yet"}
              </span>
            </article>
          </section>

          {notice && (
            <div className={`notice notice-${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
              <span className="notice-mark">
                <Icon name={notice.kind === "error" ? "inbox" : "check"} size={16} />
              </span>
              <span>{notice.message}</span>
              <button
                aria-label="Dismiss message"
                className="notice-dismiss"
                onClick={() => setNotice(null)}
                type="button"
              >
                ×
              </button>
            </div>
          )}

          <div className="dashboard-grid">
            <div className="dashboard-column">
              <section className="panel add-panel" id="add-watcher">
                <div className="panel-heading">
                  <div className="panel-heading-icon"><Icon name="plus" size={18} /></div>
                  <div>
                    <p className="eyebrow">START WATCHING</p>
                    <h2>Add a page</h2>
                  </div>
                </div>
                <form className="watcher-form" onSubmit={handleAddWatcher}>
                  <label>
                    <span>Page URL</span>
                    <input
                      autoComplete="url"
                      onChange={(event) =>
                        setForm({ ...form, url: event.target.value })
                      }
                      placeholder="https://example.com/pricing"
                      required
                      type="url"
                      value={form.url}
                    />
                  </label>
                  <label>
                    <span>Name this watcher</span>
                    <input
                      onChange={(event) =>
                        setForm({ ...form, label: event.target.value })
                      }
                      placeholder="Pricing page"
                      required
                      value={form.label}
                    />
                  </label>
                  <label>
                    <span>What should we watch for?</span>
                    <textarea
                      onChange={(event) =>
                        setForm({ ...form, watchPrompt: event.target.value })
                      }
                      placeholder="Pricing updates, new plans, or changes to the free trial…"
                      required
                      rows={3}
                      value={form.watchPrompt}
                    />
                    <small className="field-hint">
                      A note for your future self. You can refine it anytime.
                    </small>
                  </label>
                  {formError && <p className="form-error" role="alert">{formError}</p>}
                  <button className="button button-primary form-submit" disabled={isAdding} type="submit">
                    {isAdding ? (
                      <span className="button-spinner" />
                    ) : (
                      <Icon name="plus" size={17} />
                    )}
                    {isAdding ? "Adding page…" : "Add to watchlist"}
                  </button>
                </form>
              </section>

              <section className="panel watchers-panel" id="watchers">
                <div className="section-heading">
                  <div>
                    <p className="eyebrow">YOUR SHORTLIST</p>
                    <h2>Pages you’re watching</h2>
                  </div>
                  <span className="section-count">
                    {watchers ? `${watchers.length} ${watchers.length === 1 ? "page" : "pages"}` : "Loading"}
                  </span>
                </div>

                {isLoading ? (
                  <LoadingCards />
                ) : watchers.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-icon"><Icon name="globe" size={22} /></div>
                    <h3>Your watchlist is a blank page.</h3>
                    <p>Add a URL above and we’ll keep an eye on it for you.</p>
                    <a className="text-link" href="#add-watcher">Add your first watcher <Icon name="arrow" size={14} /></a>
                  </div>
                ) : (
                  <div className="watcher-list">
                    {watchers.map((watcher) => (
                      <WatcherCard
                        isChecking={
                          watcher.status === "checking" ||
                          checkingIds.has(watcher._id)
                        }
                        isDeleting={deletingIds.has(watcher._id)}
                        key={watcher._id}
                        onCheck={handleCheck}
                        onDelete={handleDelete}
                        watcher={watcher}
                      />
                    ))}
                  </div>
                )}
              </section>
            </div>

            <section className="panel digest-panel" id="digest">
              <div className="section-heading digest-heading">
                <div>
                  <p className="eyebrow">THE IMPORTANT BITS</p>
                  <h2>Change digest</h2>
                  <p className="digest-subtitle">
                    The latest things that moved.
                  </p>
                </div>
                <div className="digest-count">
                  <Icon name="inbox" size={16} />
                  {changes ? changes.length : "—"}
                </div>
              </div>

              {isLoading ? (
                <div className="digest-skeletons" aria-label="Loading change digest">
                  {[0, 1, 2].map((item) => (
                    <div className="skeleton-digest" key={item}>
                      <div className="skeleton skeleton-line" />
                      <div className="skeleton skeleton-heading" />
                      <div className="skeleton skeleton-line" />
                    </div>
                  ))}
                </div>
              ) : changes.length === 0 ? (
                <div className="empty-state digest-empty">
                  <div className="empty-icon empty-icon-peach"><Icon name="spark" size={22} /></div>
                  <h3>Nothing new. That’s good news.</h3>
                  <p>When a watched page changes, its story will show up here.</p>
                </div>
              ) : (
                <div className="digest-list">
                  {changes.map((change) => {
                    const watcher = change.watcher;
                    return (
                      <article
                        className={`digest-card ${change.isRead ? "digest-card-read" : ""}`}
                        key={change._id}
                      >
                        <div className="digest-card-meta">
                          <span className="digest-source">
                            <span className="source-icon"><Icon name="globe" size={13} /></span>
                            {watcher?.label ?? "Watcher"}
                          </span>
                          <time>{formatTimestamp(change.detectedAt)}</time>
                        </div>
                        <div className="digest-title-row">
                          <h3>{change.summary}</h3>
                          {change.isRead ? (
                            <span className="read-badge"><Icon name="check" size={12} /> Read</span>
                          ) : (
                            <button
                              className="mark-read-button"
                              disabled={markingReadIds.has(change._id)}
                              onClick={() => handleMarkRead(change._id)}
                              type="button"
                            >
                              {markingReadIds.has(change._id) ? "Saving…" : "Mark read"}
                            </button>
                          )}
                        </div>
                        <DiffPreview diffSnippet={change.diffSnippet} />
                      </article>
                    );
                  })}
                </div>
              )}
              {!isLoading && changes.length > 0 && (
                <p className="digest-footnote">
                  Showing the 50 most recent updates.
                </p>
              )}
            </section>
          </div>
          <footer className="page-footer">
            <span>Made for the pages you care about.</span>
            <span><span className="connection-indicator" /> Changes sync in real time</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
