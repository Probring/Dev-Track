"use client";
import { useEffect, useState, useRef } from "react";
import {
  Search,
  Sun,
  Moon,
  Bookmark,
  Compass,
  GitCompareArrows,
  LayoutDashboard,
  Shuffle,
  ArrowLeft,
  ArrowRight,
  ChartNoAxesColumn,
  LogOut,
  SlidersHorizontal,
  Clock3,
  X,
  Users,
  Code2,
  Star,
  LayoutGrid,
  List,
  Palette,
  Command,
  Check,
} from "lucide-react";
import { valid, type Profile } from "../lib/model";
import { api, Card, type Actions } from "./ui";
import Art from "./Art";
import { Comparison } from "./Profile";
import {
  CommandPalette,
  AppearanceDialog,
  type ThemeMode,
  type Accent,
} from "./Workspace";
import { jsonDownload } from "../lib/analytics";
import { readNames, readSetting, writeSetting } from "../lib/storage";
const navigation = [
  ["explore", "Explore", Compass],
  ["compare", "Compare", GitCompareArrows],
  ["saved", "Saved", Bookmark],
  ["dashboard", "Dashboard", LayoutDashboard],
] as const;
function ChevronLabel() {
  return <span className="breadcrumb-separator">/</span>;
}
function Github() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.82-.26.82-.58v-2.25c-3.34.73-4.04-1.41-4.04-1.41-.54-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.34-5.47-5.95 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.11 3.18.78.84 1.24 1.91 1.24 3.22 0 4.62-2.81 5.64-5.48 5.94.43.37.81 1.1.81 2.23v3.3c0 .32.22.69.83.58A12 12 0 0 0 12 .5" />
    </svg>
  );
}
function Result({
  path,
  a,
  full = true,
}: {
  path: string;
  a: Actions;
  full?: boolean;
}) {
  const [p, set] = useState<Profile & { snapshot?: boolean }>(),
    [err, fail] = useState(""),
    [retry, again] = useState(0);
  useEffect(() => {
    let active = true;
    fail("");
    set(undefined);
    api(path)
      .then((data) => active && set(data))
      .catch((e) => active && fail(e.message));
    return () => {
      active = false;
    };
  }, [path, retry]);
  if (err)
    return (
      <article role="alert">
        {path.split("/")[1]} {err}{" "}
        <button onClick={() => again(retry + 1)}>Retry</button>{" "}
        {!full && (
          <button onClick={() => a.toggle(path.split("/")[1])}>Remove</button>
        )}
      </article>
    );
  if (!p)
    return (
      <article
        className="profile-skeleton"
        role="status"
        aria-label="Loading GitHub profile"
      >
        <span className="skeleton-avatar" />
        <span className="skeleton-line" />
        <span className="skeleton-line short" />
        <div className="skeleton-metrics">
          <span />
          <span />
          <span />
        </div>
        <small>Loading GitHub data…</small>
      </article>
    );
  return (
    <div>
      {p.snapshot && (
        <p>Live data unavailable · Snapshot from {p.date.slice(0, 10)}</p>
      )}
      <Card p={p} a={a} full={full} mine={path === "dashboard"} />
    </div>
  );
}
export default function Client({ featured }: { featured: Profile[] }) {
  const [view, page] = useState("explore"),
    [dark, theme] = useState(false),
    [themeMode, setThemeMode] = useState<ThemeMode>("system"),
    [accent, setAccent] = useState<Accent>("blue"),
    [layout, setLayout] = useState("grid"),
    [commandOpen, setCommandOpen] = useState(false),
    [appearanceOpen, setAppearanceOpen] = useState(false),
    [selected, selectProfiles] = useState<string[]>([]),
    [savedQuery, searchSaved] = useState(""),
    [items, show] = useState(featured),
    [query, filterDevelopers] = useState(""),
    [language, pickLanguage] = useState(""),
    [sort, sortDevelopers] = useState("featured"),
    [visible, showMore] = useState(6),
    [recent, remember] = useState<string[]>([]),
    [names, choose] = useState<string[]>([]),
    [inputs, edit] = useState(["", ""]),
    [message, notify] = useState(""),
    [saved, save] = useState<string[]>([]),
    [session, sign] = useState<{
      login?: string;
      ready?: boolean;
      ai?: boolean;
      slug?: string;
    }>({}),
    [limit, more] = useState(6);
  const lock = useRef(false),
    input = useRef<HTMLInputElement>(null);
  function update(v: string, n: string[] = []) {
    page(v);
    choose(n);
    edit([n[0] || "", n[1] || ""]);
    notify("");
    window.scrollTo(0, 0);
  }
  function go(v: string, n: string[] = []) {
    history.pushState(
      {},
      "",
      v === "explore"
        ? "/"
        : "/?view=" + v + (n.length ? "&users=" + n.join(",") : ""),
    );
    update(v, n);
  }
  useEffect(() => {
    const restore = () => {
      const params = new URLSearchParams(location.search);
      const v = params.get("view") || "explore";
      const n = (params.get("users") || "")
        .split(",")
        .filter(valid)
        .slice(0, 2);
      update(
        (n.length && v === "profile") || navigation.some(([id]) => id === v)
          ? v
          : "explore",
        n,
      );
      if (params.has("auth"))
        notify("GitHub connection failed or was cancelled. Try again.");
    };
    restore();
    const storedTheme = readSetting("theme");
    setThemeMode(
      storedTheme === "light" || storedTheme === "dark"
        ? storedTheme
        : "system",
    );
    const storedAccent = readSetting("devtrack.accent");
    if (
      storedAccent === "blue" ||
      storedAccent === "violet" ||
      storedAccent === "emerald"
    )
      setAccent(storedAccent);
    setLayout(readSetting("devtrack.layout") === "list" ? "list" : "grid");
    remember(readNames("devtrack.recent").slice(0, 5));
    window.addEventListener("popstate", restore);
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((value) => !value);
        return;
      }
      if (
        e.key === "/" &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !(
          document.activeElement instanceof HTMLElement &&
          (document.activeElement.matches("input, textarea, select") ||
            document.activeElement.isContentEditable)
        ) &&
        input.current
      ) {
        e.preventDefault();
        input.current.focus();
      }
    };
    window.addEventListener("keydown", key);
    api("session")
      .then((s) => {
        sign(s);
        save(s.login ? s.saved : readNames("devtrack"));
      })
      .catch(() =>
        notify("Unable to load account or bookmarks. Reload to retry."),
      );
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    const preference = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      theme(
        themeMode === "dark" || (themeMode === "system" && preference.matches),
      );
    apply();
    preference.addEventListener("change", apply);
    return () => preference.removeEventListener("change", apply);
  }, [themeMode]);
  function changeTheme(value: ThemeMode) {
    setThemeMode(value);
    writeSetting("theme", value);
  }
  function changeAccent(value: Accent) {
    setAccent(value);
    writeSetting("devtrack.accent", value);
  }
  function changeLayout(value: string) {
    setLayout(value);
    writeSetting("devtrack.layout", value);
  }
  function selectProfile(value: string) {
    const name = value.toLowerCase();
    if (selected.includes(name))
      selectProfiles(selected.filter((n) => n !== name));
    else if (selected.length < 2) {
      selectProfiles([...selected, name]);
      notify("");
    } else
      notify(
        "Two profiles are selected. Remove one from the comparison tray to choose another.",
      );
  }
  function open(s: string) {
    s = s.trim().replace(/^@/, "");
    if (!valid(s)) return notify("Enter a valid GitHub username.");
    const next = [
      s.toLowerCase(),
      ...recent.filter((n) => n !== s.toLowerCase()),
    ].slice(0, 5);
    remember(next);
    writeSetting("devtrack.recent", JSON.stringify(next));
    go("profile", [s]);
  }
  async function toggle(s: string) {
    if (lock.current || session.ready === undefined) return;
    lock.current = true;
    const name = s.toLowerCase(),
      has = saved.includes(name),
      next = has ? saved.filter((x) => x !== name) : [name, ...saved];
    try {
      if (session.login) await api((has ? "remove/" : "save/") + name, true);
      else if (!writeSetting("devtrack", JSON.stringify(next)))
        throw Error("Browser storage unavailable");
      save(next);
      notify("");
    } catch {
      notify("Could not update saved developers. Please retry.");
    } finally {
      lock.current = false;
    }
  }
  const languages = [
    ...new Set(featured.flatMap((p) => p.languages.map((l) => l.name))),
  ].sort();
  const filtered = items
    .filter(
      (p) =>
        (!language || p.languages.some((l) => l.name === language)) &&
        (p.login + " " + p.name + " " + (p.bio || ""))
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "stars"
        ? b.stars - a.stars
        : sort === "followers"
          ? b.followers - a.followers
          : sort === "repos"
            ? b.total - a.total
            : sort === "name"
              ? a.name.localeCompare(b.name)
              : 0,
    );
  const resetFilters = () => {
    filterDevelopers("");
    pickLanguage("");
    sortDevelopers("featured");
    showMore(6);
  };
  const savedFiltered = saved.filter((name) => {
    const profile = featured.find((p) => p.login.toLowerCase() === name);
    return (name + " " + (profile?.name || ""))
      .toLowerCase()
      .includes(savedQuery.trim().toLowerCase());
  });
  const a = {
    ...session,
    saved,
    toggle,
    open,
    selected,
    select: selectProfile,
    compare: (s: string) => go("compare", [s]),
  };
  const connect = (
    <button
      disabled={session.ready === undefined}
      className="connect"
      onClick={() =>
        session.ready ? location.assign("/api/login") : go("dashboard")
      }
    >
      <Github />
      Connect GitHub
    </button>
  );
  return (
    <div className={(dark ? "dark shell" : "shell") + " accent-" + accent}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header>
        <div className="wrap top">
          <button className="brand" onClick={() => go("explore")}>
            <span>
              <ChartNoAxesColumn />
            </span>
            DevTrack
          </button>
          <div className="workspace-breadcrumb">
            <span>Workspace</span>
            <ChevronLabel />
            {view === "profile"
              ? "Developer profile"
              : navigation.find(([id]) => id === view)?.[1]}
          </div>
          <nav aria-label="Main navigation">
            <span className="nav-label">WORKSPACE</span>
            {navigation.map(([id, label, Icon]) => (
              <button
                key={id}
                aria-label={label}
                aria-current={
                  (view === "profile" ? "explore" : view) === id
                    ? "page"
                    : undefined
                }
                className={
                  (view === "profile" ? "explore" : view) === id
                    ? "selected"
                    : ""
                }
                onClick={() => go(id)}
              >
                <Icon />
                {label}
                {id === "saved" && saved.length > 0 && (
                  <span className="nav-count" aria-hidden="true">
                    {saved.length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              className="global-search"
              aria-label="Open quick search"
              onClick={() => setCommandOpen(true)}
            >
              <Search />
              <span>Quick search</span>
              <kbd>
                <Command /> K
              </kbd>
            </button>
            <button
              aria-label="Customize appearance"
              onClick={() => setAppearanceOpen(true)}
            >
              <Palette />
            </button>
            <button
              aria-label="Toggle theme"
              onClick={() => {
                changeTheme(dark ? "light" : "dark");
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            {session.login ? (
              <>
                <button onClick={() => go("dashboard")}>
                  @{session.login}
                </button>
                <button
                  aria-label="Sign out"
                  onClick={async () => {
                    try {
                      await api("logout", true);
                      location.replace("/");
                    } catch {
                      notify("Sign out failed. Retry.");
                    }
                  }}
                >
                  <LogOut />
                </button>
              </>
            ) : (
              connect
            )}
          </div>
        </div>
      </header>
      <aside className="sidebar-note">
        <span className="sidebar-note-icon">
          <Code2 />
        </span>
        <b>Built for the curious.</b>
        <p>Explore the people and projects shaping open source.</p>
        <span className="sidebar-data">
          <span /> Real GitHub data
        </span>
      </aside>
      <main className="wrap" id="main-content" tabIndex={-1}>
        {message && (
          <div className="notice" role="alert">
            {message}
            <button onClick={() => notify("")}>Dismiss</button>
          </div>
        )}
        {view === "explore" && (
          <>
            <section className="hero">
              <Art />
              <div className="copy">
                <span className="eyebrow">
                  <span /> BUILT ON PUBLIC GITHUB DATA
                </span>
                <h1>Explore GitHub developers</h1>
                <p>
                  Analyze repositories, track activity, and compare profiles.
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    open(input.current!.value);
                  }}
                >
                  <Search />
                  <input
                    ref={input}
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="GitHub username"
                    placeholder="Enter a GitHub username"
                  />
                  <kbd>/</kbd>
                  <button className="primary">
                    Search <ArrowRight />
                  </button>
                </form>
                <div className="try">
                  Try{" "}
                  {["torvalds", "gaearon", "yyx990803"].map((n) => (
                    <button key={n} onClick={() => open(n)}>
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </section>
            {recent.length > 0 && (
              <div className="recent-searches" aria-label="Recent searches">
                <span>
                  <Clock3 /> Recent
                </span>
                {recent.map((name) => (
                  <button key={name} onClick={() => open(name)}>
                    @{name}
                  </button>
                ))}
                <button
                  className="clear-recent"
                  aria-label="Clear recent searches"
                  onClick={() => {
                    remember([]);
                    writeSetting("devtrack.recent", "[]");
                  }}
                >
                  <X />
                </button>
              </div>
            )}
            <section
              className="overview"
              aria-label="Featured collection overview"
            >
              <div>
                <span className="overview-icon">
                  <Users />
                </span>
                <span>
                  <b>{featured.length}</b>
                  <small>Featured developers</small>
                </span>
              </div>
              <div>
                <span className="overview-icon violet">
                  <Code2 />
                </span>
                <span>
                  <b>{languages.length}</b>
                  <small>Primary languages</small>
                </span>
              </div>
              <div>
                <span className="overview-icon amber">
                  <Star />
                </span>
                <span>
                  <b>
                    {Intl.NumberFormat("en-US", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(featured.reduce((n, p) => n + p.stars, 0))}
                  </b>
                  <small>Stars across sampled repos</small>
                </span>
              </div>
            </section>
            <div className="heading">
              <div>
                <h2>Featured developers</h2>
                <p className="section-description">
                  Discover the people behind the projects you use.
                </p>
              </div>
              <div className="collection-actions">
                <div
                  className="segmented view-switch"
                  aria-label="Developer view"
                >
                  <button
                    aria-label="Grid view"
                    aria-pressed={layout === "grid"}
                    onClick={() => changeLayout("grid")}
                  >
                    <LayoutGrid />
                  </button>
                  <button
                    aria-label="List view"
                    aria-pressed={layout === "list"}
                    onClick={() => changeLayout("list")}
                  >
                    <List />
                  </button>
                </div>
                <button
                  className="shuffle"
                  onClick={() => {
                    const next = [...items];
                    for (let i = next.length - 1; i > 0; i--) {
                      const j = Math.floor(Math.random() * i);
                      [next[i], next[j]] = [next[j], next[i]];
                    }
                    show(next);
                    sortDevelopers("featured");
                  }}
                >
                  <Shuffle />
                  Shuffle
                </button>
              </div>
            </div>
            <div
              className="language-presets"
              aria-label="Popular language filters"
            >
              {["", "TypeScript", "JavaScript", "Python", "Rust", "C"].map(
                (name) => (
                  <button
                    key={name}
                    aria-pressed={language === name}
                    onClick={() => {
                      pickLanguage(name);
                      showMore(6);
                    }}
                  >
                    {name || "All developers"}
                    {language === name && <Check />}
                  </button>
                ),
              )}
            </div>
            <div className="explore-toolbar">
              <div className="filter-input">
                <Search />
                <input
                  aria-label="Filter featured developers"
                  placeholder="Find a featured developer…"
                  value={query}
                  onChange={(e) => {
                    filterDevelopers(e.target.value);
                    showMore(6);
                  }}
                />
              </div>
              <label>
                <span className="sr-only">Filter developers by language</span>
                <select
                  aria-label="Filter developers by language"
                  value={language}
                  onChange={(e) => {
                    pickLanguage(e.target.value);
                    showMore(6);
                  }}
                >
                  <option value="">All languages</option>
                  {languages.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sr-only">Sort developers</span>
                <select
                  aria-label="Sort developers"
                  value={sort}
                  onChange={(e) => sortDevelopers(e.target.value)}
                >
                  <option value="featured">Featured order</option>
                  <option value="stars">Most stars</option>
                  <option value="followers">Most followers</option>
                  <option value="repos">Most public repos</option>
                  <option value="name">Name A–Z</option>
                </select>
              </label>
            </div>
            <div className="results-caption">
              <span role="status">
                {filtered.length}{" "}
                {filtered.length === 1 ? "developer" : "developers"}
                {language ? " · " + language : ""}
              </span>
              {(query || language || sort !== "featured") && (
                <button onClick={resetFilters}>Reset filters</button>
              )}
            </div>
            {filtered.length ? (
              <section
                className={
                  "cards" + (layout === "list" ? " developer-list" : "")
                }
                aria-label="Featured developer results"
              >
                {filtered.slice(0, visible).map((p) => (
                  <Card key={p.login} p={p} a={a} />
                ))}
              </section>
            ) : (
              <article className="empty-state">
                <span className="empty-icon">
                  <SlidersHorizontal />
                </span>
                <h3>No developers match these filters</h3>
                <p>
                  Try another name or language. Search above to explore any
                  public GitHub profile.
                </p>
                <button className="secondary" onClick={resetFilters}>
                  Reset filters
                </button>
              </article>
            )}
            {filtered.length > visible && (
              <div className="load-more">
                <button
                  className="secondary"
                  onClick={() => showMore(visible + 6)}
                >
                  Show more developers <ArrowRight />
                </button>
                <small>
                  Showing {Math.min(visible, filtered.length)} of{" "}
                  {filtered.length}
                </small>
              </div>
            )}
            <p className="note">
              GitHub snapshots · {featured[0].date.slice(0, 10)} · Stars and
              primary languages from up to 100 recently updated public
              repositories per developer.
            </p>
          </>
        )}
        {view === "profile" && (
          <>
            <button className="mb-5" onClick={() => go("explore")}>
              <ArrowLeft /> Explore developers
            </button>
            <Result key={names[0]} a={a} path={"profile/" + names[0]} />
          </>
        )}
        {view === "compare" && (
          <>
            <h2>Compare developers</h2>
            <p>
              Explore two public profiles side by side, with the same metrics
              and sample limits.
            </p>
            <form
              className="pair"
              onSubmit={(e) => {
                e.preventDefault();
                const pair = inputs.map((s) => s.trim().replace(/^@/, ""));
                if (
                  !pair.every(valid) ||
                  pair[0].toLowerCase() === pair[1].toLowerCase()
                )
                  return notify("Enter two different GitHub usernames.");
                go("compare", pair);
              }}
            >
              {inputs.map((s, i) => (
                <input
                  key={i}
                  value={s}
                  aria-label={"Username " + (i + 1)}
                  placeholder={"GitHub username " + (i + 1)}
                  onChange={(e) =>
                    edit(inputs.map((x, j) => (i === j ? e.target.value : x)))
                  }
                />
              ))}
              <button className="primary">Compare</button>
            </form>
            {names.length < 2 && (
              <article className="empty-state">
                <span className="empty-icon">
                  <GitCompareArrows />
                </span>
                <h3>A different perspective on the data</h3>
                <p>
                  Enter two usernames above, or start with a pair from the
                  featured collection.
                </p>
                <button
                  className="secondary"
                  onClick={() => go("compare", ["torvalds", "shadcn"])}
                >
                  Compare torvalds and shadcn <ArrowRight />
                </button>
              </article>
            )}
            {names.length === 2 && (
              <Comparison
                names={names}
                a={a}
                swap={() => go("compare", [...names].reverse())}
              />
            )}
          </>
        )}
        {view === "saved" && (
          <>
            <h2>Saved developers</h2>
            <p>
              {session.login
                ? "Saved to your account."
                : "Bookmarks are stored in this browser while signed out."}
            </p>
            {saved.length > 0 && (
              <div className="saved-toolbar">
                <div className="filter-input">
                  <Search />
                  <input
                    aria-label="Filter saved developers"
                    placeholder="Search your collection…"
                    value={savedQuery}
                    onChange={(e) => {
                      searchSaved(e.target.value);
                      more(6);
                    }}
                  />
                </div>
                <a
                  className="secondary"
                  download="devtrack-saved.json"
                  href={jsonDownload({
                    developers: saved,
                    exportedAt: new Date().toISOString(),
                  })}
                >
                  Export list <ArrowRight />
                </a>
              </div>
            )}
            {!saved.length ? (
              <article className="empty-state">
                <span className="empty-icon">
                  <Bookmark />
                </span>
                <h3>No saved developers yet</h3>
                <p>
                  Use the bookmark on any profile to build your own collection.
                </p>
                <button className="secondary" onClick={() => go("explore")}>
                  Explore profiles <ArrowRight />
                </button>
              </article>
            ) : !savedFiltered.length ? (
              <article className="empty-state">
                <h3>No saved profiles match your search</h3>
                <button className="secondary" onClick={() => searchSaved("")}>
                  Clear search
                </button>
              </article>
            ) : (
              <div
                className={
                  "cards" + (layout === "list" ? " developer-list" : "")
                }
              >
                {savedFiltered.slice(0, limit).map((s) => {
                  const p = featured.find((x) => x.login.toLowerCase() === s);
                  return p ? (
                    <div key={s}>
                      <Card p={p} a={a} />
                      <small>Snapshot · {p.date.slice(0, 10)}</small>
                    </div>
                  ) : (
                    <Result key={s} path={"profile/" + s} a={a} full={false} />
                  );
                })}
              </div>
            )}
            {limit < savedFiltered.length && (
              <button onClick={() => more(limit + 6)}>Load more</button>
            )}
          </>
        )}
        {view === "dashboard" && (
          <>
            <h2>Personal dashboard</h2>
            {session.login ? (
              <>
                <p>
                  Includes accessible private repositories.{" "}
                  {session.slug && (
                    <a
                      href={
                        "https://github.com/apps/" +
                        session.slug +
                        "/installations/new"
                      }
                    >
                      Manage repository access ↗
                    </a>
                  )}
                </p>
                <Result a={a} path="dashboard" />
              </>
            ) : (
              <article className="mt-6">
                <h3>Connect your GitHub account</h3>
                {session.ready ? (
                  <>
                    <p>
                      View your analytics and sync saved profiles. Choose
                      repository access in the GitHub App installation settings.
                    </p>
                    {connect}
                  </>
                ) : (
                  <p>
                    {session.ready === undefined
                      ? "Checking connection…"
                      : "GitHub sign-in is unavailable. The server needs GitHub App credentials, a session key and PostgreSQL. Public profiles and comparisons are still available."}
                  </p>
                )}
                <button className="ml-3" onClick={() => go("explore")}>
                  Explore profiles
                </button>
              </article>
            )}
          </>
        )}
      </main>
      <footer className="wrap site-footer">
        <span>
          <ChartNoAxesColumn /> DevTrack
        </span>
        <small>Public data. Clearer perspective.</small>
        <a href="https://github.com" target="_blank" rel="noreferrer">
          Explore GitHub <ArrowRight />
        </a>
      </footer>
      {selected.length > 0 && (
        <div
          className="compare-tray"
          role="region"
          aria-label="Comparison selection"
        >
          <div className="tray-people">
            {selected.map((name) => (
              <span key={name}>
                {featured.find((p) => p.login.toLowerCase() === name)
                  ?.avatar ? (
                  <img
                    src={
                      featured.find((p) => p.login.toLowerCase() === name)!
                        .avatar
                    }
                    width="28"
                    height="28"
                    alt=""
                  />
                ) : (
                  <Users />
                )}
                <span>@{name}</span>
                <button
                  aria-label={"Remove " + name + " from comparison"}
                  onClick={() => selectProfile(name)}
                >
                  <X />
                </button>
              </span>
            ))}
          </div>
          <small>{selected.length}/2 selected</small>
          <button
            className="primary"
            disabled={selected.length !== 2}
            onClick={() => {
              go("compare", selected);
              selectProfiles([]);
            }}
          >
            Compare selected <ArrowRight />
          </button>
          <button
            className="tray-clear"
            aria-label="Clear comparison selection"
            onClick={() => selectProfiles([])}
          >
            <X />
          </button>
        </div>
      )}
      {commandOpen && (
        <CommandPalette
          close={() => setCommandOpen(false)}
          open={open}
          go={go}
          featured={featured}
          recent={recent}
        />
      )}
      {appearanceOpen && (
        <AppearanceDialog
          close={() => setAppearanceOpen(false)}
          mode={themeMode}
          setMode={changeTheme}
          accent={accent}
          setAccent={changeAccent}
        />
      )}
    </div>
  );
}
