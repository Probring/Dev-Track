"use client";
import { useEffect, useState, useId } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Activity,
  ArrowUpRight,
  Bookmark,
  BookMarked,
  Check,
  ChevronRight,
  Code2,
  Download,
  ExternalLink,
  GitFork,
  GitPullRequest,
  Link2,
  LockKeyhole,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import type { Profile } from "../lib/model";
import { api } from "../lib/http";
import {
  activityWindow,
  publicExport,
  formatNumber,
  jsonDownload,
  type ActivityMetric,
} from "../lib/analytics";
import type { Actions } from "./ui";
type Data = Profile & { snapshot?: boolean };
const colors: Record<string, string> = {
  JavaScript: "#e8bd31",
  TypeScript: "#3b82f6",
  C: "#78869b",
  "C++": "#f46a9b",
  Python: "#58a5c3",
  Rust: "#eb9a76",
  Go: "#32c8cb",
  Vue: "#40b98d",
  CSS: "#a879e9",
  HTML: "#f48a5b",
  Shell: "#8dc35f",
};
export const languageColor = (name: string, i = 0) =>
  colors[name] || ["#9984ef", "#38bda8", "#f3a56d", "#e78dbc"][i % 4];
const metricNames: Record<ActivityMetric, string> = {
  events: "All events",
  pushes: "Push events",
  pullRequests: "Pull requests",
  reviews: "Reviews",
};
const tabs = ["Overview", "Repositories", "Activity", "AI report"] as const;
async function copyLink(url: string, update: (text: string) => void) {
  try {
    await navigator.clipboard.writeText(url);
    update("Link copied");
  } catch {
    update("Copy the address from your browser to share this view.");
  }
}
export function LoadingProfile() {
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
}
function ActivityPanel({ p }: { p: Profile }) {
  const [days, setDays] = useState(30),
    [metric, setMetric] = useState<ActivityMetric>("events");
  const gradient = useId().replace(/:/g, "");
  const data = activityWindow(p, days);
  const total = data?.reduce((n, d) => n + d[metric], 0);
  return (
    <section
      className="analytics-panel activity-panel"
      aria-label="Public activity analytics"
    >
      <div className="panel-heading">
        <div>
          <span className="overline">ACTIVITY EXPLORER</span>
          <h3>Public activity</h3>
        </div>
        <div className="segmented" aria-label="Activity period">
          {[7, 14, 30].map((n) => (
            <button
              key={n}
              aria-label={n + " day activity"}
              aria-pressed={days === n}
              onClick={() => setDays(n)}
            >
              {n}d
            </button>
          ))}
        </div>
      </div>
      <div className="activity-summary">
        <div>
          <b>{total === undefined ? "—" : total.toLocaleString("en-US")}</b>
          <span>{metricNames[metric].toLowerCase()} in this window</span>
        </div>
        <select
          aria-label="Activity metric"
          value={metric}
          onChange={(e) => setMetric(e.target.value as ActivityMetric)}
        >
          {Object.entries(metricNames).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      {data?.some((d) => d[metric]) ? (
        <div className="activity-chart">
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart
              data={data}
              margin={{ left: 2, right: 8, top: 12, bottom: 0 }}
            >
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor="var(--accent-strong)"
                    stopOpacity={0.28}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--accent-strong)"
                    stopOpacity={0.01}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="var(--line)"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="day"
                tickFormatter={(s) => s.slice(5)}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                fontSize={10}
                tick={{ fill: "var(--muted)" }}
              />
              <Tooltip
                contentStyle={{
                  background: "var(--panel)",
                  border: "1px solid var(--line)",
                  borderRadius: 10,
                  color: "var(--ink)",
                }}
              />
              <Area
                type="monotone"
                dataKey={metric}
                name={metricNames[metric]}
                stroke="var(--accent-strong)"
                strokeWidth={2.5}
                fill={"url(#" + gradient + ")"}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="chart-empty">
          <Activity />
          <p>
            {data
              ? "No matching public events returned for this window."
              : "Activity unavailable."}
          </p>
        </div>
      )}
      <div className="activity-cells" aria-label="Daily public event counts">
        {data?.map((d) => (
          <span
            key={d.day}
            title={
              d.day + ": " + d[metric] + " " + metricNames[metric].toLowerCase()
            }
            style={{
              background: d[metric] ? "var(--accent-strong)" : "var(--soft)",
              opacity: d[metric]
                ? 0.35 +
                  (0.65 * d[metric]) /
                    Math.max(1, ...data.map((day) => day[metric]))
                : 1,
            }}
          />
        ))}
      </div>
      <small className="data-caption">
        {data?.length
          ? data[0].day + " — " + data[data.length - 1].day + " · "
          : ""}
        Up to 100 latest public events. Push events are not commit counts.
      </small>
      {data && (
        <details className="data-details">
          <summary>View daily data</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">UTC date</th>
                  <th scope="col">Events</th>
                  <th scope="col">Pushes</th>
                  <th scope="col">Pull requests</th>
                  <th scope="col">Reviews</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={d.day}>
                    <th scope="row">{d.day}</th>
                    <td>{d.events}</td>
                    <td>{d.pushes}</td>
                    <td>{d.pullRequests}</td>
                    <td>{d.reviews}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
function LanguagePanel({ p }: { p: Profile }) {
  const count = p.languages.reduce((n, l) => n + l.count, 0);
  const [all, showAll] = useState(false);
  const data = p.languages
    .slice(0, 5)
    .map((l, i) => ({ ...l, color: languageColor(l.name, i) }));
  const rest = p.languages.slice(5).reduce((n, l) => n + l.count, 0);
  if (rest) data.push({ name: "Other", count: rest, color: "#a4aec0" });
  return (
    <section className="analytics-panel language-panel">
      <div className="panel-heading">
        <div>
          <span className="overline">LANGUAGE MIX</span>
          <h3>Languages by repository</h3>
        </div>
        <Code2 />
      </div>
      {count ? (
        <>
          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {data.map((l) => (
                    <Cell key={l.name} fill={l.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: "var(--panel)",
                    border: "1px solid var(--line)",
                    borderRadius: 10,
                    color: "var(--ink)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <b>{count}</b>
              <span>repositories</span>
            </div>
          </div>
          <div className="language-rows">
            {p.languages.slice(0, all ? undefined : 5).map((l, i) => (
              <div key={l.name}>
                <span>
                  <i style={{ background: languageColor(l.name, i) }} />
                  {l.name}
                </span>
                <b>
                  {((l.count / count) * 100).toFixed(1)}%{" "}
                  <small>{l.count}</small>
                </b>
              </div>
            ))}
          </div>
          {p.languages.length > 5 && (
            <button className="text-button" onClick={() => showAll(!all)}>
              {all
                ? "Show less"
                : "Show all " + p.languages.length + " languages"}
            </button>
          )}
        </>
      ) : (
        <div className="chart-empty">
          <Code2 />
          <p>No language data available.</p>
        </div>
      )}
      <small className="data-caption">
        Primary language per sampled repository, including forks.
      </small>
    </section>
  );
}
function Repositories({ p, mine }: { p: Profile; mine: boolean }) {
  const [query, search] = useState(""),
    [language, chooseLanguage] = useState(""),
    [sort, sortBy] = useState("stars"),
    [limit, showMore] = useState(8),
    [stars, minimumStars] = useState(0),
    [visibility, setVisibility] = useState("all");
  const languages = [
    ...new Set(p.repos.map((r) => r.lang).filter((l): l is string => !!l)),
  ].sort();
  const repos = p.repos
    .filter(
      (r) =>
        (!language || r.lang === language) &&
        r.stars >= stars &&
        (visibility === "all" ||
          (visibility === "private" ? r.private : !r.private)) &&
        (r.name + " " + (r.description || ""))
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "updated"
          ? (b.pushed || "").localeCompare(a.pushed || "")
          : sort === "forks"
            ? b.forks - a.forks
            : b.stars - a.stars,
    );
  function reset() {
    search("");
    chooseLanguage("");
    minimumStars(0);
    setVisibility("all");
    showMore(8);
  }
  return (
    <section className="analytics-panel repositories-panel">
      <div className="panel-heading">
        <div>
          <span className="overline">EXPLORE THE WORK</span>
          <h3>Repositories ({p.repos.length})</h3>
        </div>
        <BookMarked />
      </div>
      <div className="repository-toolbar">
        <div className="filter-input">
          <Search />
          <input
            placeholder="Search names or descriptions"
            aria-label="Filter repositories"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              showMore(8);
            }}
          />
        </div>
        <select
          aria-label="Filter repositories by language"
          value={language}
          onChange={(e) => {
            chooseLanguage(e.target.value);
            showMore(8);
          }}
        >
          <option value="">All languages</option>
          {languages.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select
          aria-label="Sort repositories"
          value={sort}
          onChange={(e) => sortBy(e.target.value)}
        >
          <option value="stars">Most stars</option>
          <option value="updated">Recently pushed</option>
          <option value="forks">Most forks</option>
          <option value="name">Name A–Z</option>
        </select>
      </div>
      <div className="repo-secondary-filters">
        <select
          aria-label="Minimum repository stars"
          value={stars}
          onChange={(e) => {
            minimumStars(Number(e.target.value));
            showMore(8);
          }}
        >
          {[0, 10, 100, 1000].map((n) => (
            <option key={n} value={n}>
              {n ? n.toLocaleString("en-US") + "+ stars" : "Any star count"}
            </option>
          ))}
        </select>
        {mine && (
          <select
            aria-label="Repository visibility"
            value={visibility}
            onChange={(e) => {
              setVisibility(e.target.value);
              showMore(8);
            }}
          >
            <option value="all">All visibility</option>
            <option value="public">Public only</option>
            <option value="private">Private only</option>
          </select>
        )}
        <small role="status">
          Showing {Math.min(limit, repos.length)} of {repos.length} matching
          repositories
        </small>
      </div>
      {!repos.length && (
        <div className="repository-empty">
          <p>No matching repositories.</p>
          {query || language || stars || visibility !== "all" ? (
            <button onClick={reset}>Clear repository filters</button>
          ) : null}
        </div>
      )}
      <div className="repository-list">
        {repos.slice(0, limit).map((r) => (
          <div key={r.name} className="repo">
            <div className="repo-title">
              <BookMarked />
              <a href={r.url} target="_blank" rel="noreferrer">
                {r.name}
                <ArrowUpRight />
              </a>
              {r.private && (
                <span className="badge">
                  <LockKeyhole />
                  Private
                </span>
              )}
            </div>
            <p>{r.description || "No description provided."}</p>
            <div className="repo-meta">
              {r.lang && (
                <span>
                  <i style={{ background: languageColor(r.lang) }} />
                  {r.lang}
                </span>
              )}
              <span>
                <Star />
                {formatNumber(r.stars)}
              </span>
              <span>
                <GitFork />
                {formatNumber(r.forks)}
              </span>
              {r.pushed && (
                <span className="repo-updated">
                  Pushed {r.pushed.slice(0, 10)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
      {repos.length > limit && (
        <div className="load-more">
          <button className="secondary" onClick={() => showMore(limit + 8)}>
            Show more repositories
          </button>
        </div>
      )}
    </section>
  );
}
function ReportPanel({ p, a }: { p: Profile; a: Actions }) {
  const [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function generate() {
    setBusy(true);
    setError("");
    try {
      setText((await api("report/" + p.login, true)).text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="analytics-panel ai-panel">
      <span className="ai-mark">
        <Sparkles />
      </span>
      <span className="overline">A FRESH PERSPECTIVE</span>
      <h3>AI developer report</h3>
      <p>
        Turn public repository and activity data into a concise summary, useful
        insights, and recommendations.
      </p>
      <div className="report-features">
        <span>
          <Check /> Based on real public metrics
        </span>
        <span>
          <Check /> Private repository data excluded
        </span>
        <span>
          <Check /> Downloadable plain-text report
        </span>
      </div>
      {!a.ai ? (
        <div className="inline-info">
          AI reports are unavailable in this workspace. A model and API key must
          be configured on the server.
        </div>
      ) : !a.login ? (
        <div className="inline-info">
          Sign in with GitHub to generate a report.
        </div>
      ) : (
        <>
          <p className="data-caption">
            Generating a report sends fresh public GitHub metrics to OpenAI.
          </p>
          <button className="primary" disabled={busy} onClick={generate}>
            <Sparkles />
            {busy ? "Generating…" : "Generate report"}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {text && (
        <div className="generated-report">
          <p>{text}</p>
          <a
            className="secondary"
            download={p.login + "-report.txt"}
            href={"data:text/plain;charset=utf-8," + encodeURIComponent(text)}
          >
            <Download />
            Download report
          </a>
        </div>
      )}
    </section>
  );
}
export function ProfileDetail({
  p,
  a,
  mine = false,
}: {
  p: Data;
  a: Actions;
  mine?: boolean;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview"),
    [notice, setNotice] = useState("");
  const tabId = useId();
  const saved = a.saved.includes(p.login.toLowerCase());
  const forks = p.repos.reduce((n, r) => n + r.forks, 0);
  const top = p.repos
    .slice()
    .sort((a, b) => b.stars - a.stars)
    .slice(0, 4);
  const topLanguage = p.languages[0];
  return (
    <div className="profile-page">
      <section className="profile-banner">
        <div className="profile-cover">
          <span className="badge">
            <span className="status-dot" />
            {mine ? "YOUR WORKSPACE" : "DEVELOPER PROFILE"}
          </span>
          <span className="profile-sample-date">
            {p.snapshot ? "Snapshot" : "Fetched"} · {p.date.slice(0, 10)}
          </span>
        </div>
        <div className="profile-header">
          <img
            className="profile-avatar"
            src={p.avatar}
            width="80"
            height="80"
            alt={p.name + " avatar"}
          />
          <div className="profile-name">
            <h1>{p.name}</h1>
            <a
              href={"https://github.com/" + p.login}
              target="_blank"
              rel="noreferrer"
            >
              @{p.login} <ExternalLink />
            </a>
          </div>
          <div className="profile-actions">
            <button
              className="secondary"
              disabled={a.ready === undefined}
              aria-label={(saved ? "Unsave " : "Save ") + p.login}
              aria-pressed={saved}
              onClick={() => a.toggle(p.login)}
            >
              <Bookmark fill={saved ? "currentColor" : "none"} />
              {saved ? "Saved" : "Save"}
            </button>
            <button
              className="secondary icon-button"
              aria-label="Share profile"
              onClick={() =>
                copyLink(
                  location.origin + "/?view=profile&users=" + p.login,
                  setNotice,
                )
              }
            >
              <Link2 />
            </button>
            <a
              className="secondary icon-button"
              aria-label="Export public profile data"
              download={p.login + "-public.json"}
              href={jsonDownload(publicExport(p))}
            >
              <Download />
            </a>
          </div>
        </div>
        <p className="profile-bio">
          {p.bio ||
            "Explore this developer’s public repositories and activity."}
        </p>
        <div className="profile-bottomline">
          <span>
            <Users />
            {p.followers.toLocaleString("en-US")} followers
          </span>
          <button onClick={() => a.compare(p.login)}>
            Compare this developer <ChevronRight />
          </button>
        </div>
        {notice && (
          <small className="share-notice" role="status">
            {notice}
          </small>
        )}
      </section>
      <div className="profile-metrics">
        {[
          {
            Icon: BookMarked,
            value: p.total,
            label: "Public repositories",
            hint: "From the GitHub user record",
          },
          {
            Icon: Star,
            value: p.stars,
            label: "Repository stars",
            hint: "Across sampled repositories",
          },
          {
            Icon: GitFork,
            value: forks,
            label: "Repository forks",
            hint: "Across sampled repositories",
          },
          {
            Icon: Code2,
            value: p.languages.length,
            label: "Primary languages",
            hint: "Across sampled repositories",
          },
        ].map(({ Icon, value, label, hint }) => (
          <div key={label}>
            <span className="metric-icon">
              <Icon />
            </span>
            <small>{label}</small>
            <b>{value.toLocaleString("en-US")}</b>
            <span>{hint}</span>
          </div>
        ))}
      </div>
      <div
        className="profile-tabs"
        role="tablist"
        aria-label={p.login + " profile sections"}
      >
        {tabs.map((name, i) => (
          <button
            key={name}
            role="tab"
            id={tabId + "-tab-" + i}
            aria-selected={tab === name}
            aria-controls={tabId + "-panel"}
            tabIndex={tab === name ? 0 : -1}
            onKeyDown={(e) => {
              let next = i;
              if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
              else if (e.key === "ArrowLeft")
                next = (i + tabs.length - 1) % tabs.length;
              else if (e.key === "Home") next = 0;
              else if (e.key === "End") next = tabs.length - 1;
              else return;
              e.preventDefault();
              setTab(tabs[next]);
              document.getElementById(tabId + "-tab-" + next)?.focus();
            }}
            onClick={() => setTab(name)}
          >
            {i === 0 ? (
              <Activity />
            ) : i === 1 ? (
              <BookMarked />
            ) : i === 2 ? (
              <GitPullRequest />
            ) : (
              <Sparkles />
            )}
            {name}
            {name === "Repositories" && <span>{p.repos.length}</span>}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={tabId + "-panel"}
        aria-labelledby={tabId + "-tab-" + tabs.indexOf(tab)}
      >
        {tab === "Overview" && (
          <>
            <div className="profile-analytics">
              <ActivityPanel p={p} />
              <LanguagePanel p={p} />
            </div>
            <div className="profile-insights">
              <section className="analytics-panel">
                <div className="panel-heading">
                  <div>
                    <span className="overline">REPOSITORY SPOTLIGHT</span>
                    <h3>Most starred in this sample</h3>
                  </div>
                  <Star />
                </div>
                {top.length ? (
                  top.map((r) => (
                    <a
                      className="spotlight-repo"
                      href={r.url}
                      key={r.name}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span>
                        <BookMarked />
                        <b>{r.name}</b>
                        <ArrowUpRight />
                      </span>
                      <div>
                        <i
                          style={{
                            width:
                              Math.max(
                                2,
                                (r.stars / Math.max(1, top[0].stars)) * 100,
                              ) + "%",
                          }}
                        />
                      </div>
                      <small>
                        <Star />
                        {r.stars.toLocaleString("en-US")}
                      </small>
                    </a>
                  ))
                ) : (
                  <p>No repositories returned.</p>
                )}
              </section>
              <section className="analytics-panel sample-panel">
                <span className="overline">THE DATA AT A GLANCE</span>
                <h3>A little more context</h3>
                <div className="context-item">
                  <Code2 />
                  <div>
                    <b>{topLanguage ? topLanguage.name : "No language data"}</b>
                    <p>
                      {topLanguage
                        ? topLanguage.count +
                          " sampled repositories use this primary language."
                        : "Repositories without a primary language are excluded from the language chart."}
                    </p>
                  </div>
                </div>
                <div className="context-item">
                  <BookMarked />
                  <div>
                    <b>{p.repos.length} repositories sampled</b>
                    <p>
                      Up to 100 recently updated owned public repos
                      {mine ? " and 100 accessible private repos" : ""},
                      including forks.
                    </p>
                  </div>
                </div>
                <div className="context-item">
                  <Activity />
                  <div>
                    <b>
                      {p.activity
                        ? p.activity.reduce((n, d) => n + d.events, 0) +
                          " public events returned"
                        : "Public activity unavailable"}
                    </b>
                    <p>
                      A 30-day view of the latest public events. These samples
                      describe activity, not developer skill.
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}
        {tab === "Repositories" && <Repositories p={p} mine={mine} />}
        {tab === "Activity" && <ActivityPanel p={p} />}
        {tab === "AI report" && <ReportPanel p={p} a={a} />}
      </div>
    </div>
  );
}
export function Comparison({
  names,
  a,
  swap,
}: {
  names: string[];
  a: Actions;
  swap: () => void;
}) {
  const [data, setData] = useState<Data[]>([]),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [notice, setNotice] = useState("");
  const key = names.join(",");
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData([]);
    Promise.all(
      key.split(",").map((n) => api("profile/" + n, false, controller.signal)),
    )
      .then(setData)
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [key, retry]);
  if (error)
    return (
      <article className="empty-state" role="alert">
        <h3>Comparison unavailable</h3>
        <p>{error}</p>
        <button className="secondary" onClick={() => setRetry(retry + 1)}>
          <RefreshCw />
          Retry comparison
        </button>
      </article>
    );
  if (data.length !== 2)
    return (
      <div className="two">
        <LoadingProfile />
        <LoadingProfile />
      </div>
    );
  const rows = [
    { label: "Public repositories", values: data.map((p) => p.total) },
    { label: "Stars · sampled repos", values: data.map((p) => p.stars) },
    { label: "Followers", values: data.map((p) => p.followers) },
    {
      label: "Forks · sampled repos",
      values: data.map((p) => p.repos.reduce((n, r) => n + r.forks, 0)),
    },
    {
      label: "Primary languages · sample",
      values: data.map((p) => p.languages.length),
    },
    {
      label: "Public events · 30 days",
      values: data.map((p) =>
        p.activity ? p.activity.reduce((n, d) => n + d.events, 0) : null,
      ),
    },
  ];
  return (
    <>
      <section className="analytics-panel comparison-summary">
        <div className="panel-heading">
          <div>
            <span className="overline">SIDE BY SIDE</span>
            <h3>Public metrics comparison</h3>
          </div>
          <div className="comparison-tools">
            <button className="secondary" onClick={swap}>
              Swap profiles
            </button>
            <button
              className="secondary icon-button"
              aria-label="Share comparison"
              onClick={() => copyLink(location.href, setNotice)}
            >
              <Link2 />
            </button>
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                {data.map((p) => (
                  <th scope="col" key={p.login}>
                    <span className="comparison-identity">
                      <img src={p.avatar} width="32" height="32" alt="" />
                      <span>
                        {p.name}
                        <small>@{p.login}</small>
                      </span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  {row.values.map((value, i) => (
                    <td key={i}>
                      <b>
                        {value === null
                          ? "Unavailable"
                          : value.toLocaleString("en-US")}
                      </b>
                      {value !== null && (
                        <span className={"comparison-bar bar-" + i}>
                          <i
                            style={{
                              width:
                                (value /
                                  Math.max(
                                    1,
                                    ...row.values.filter(
                                      (n): n is number => n !== null,
                                    ),
                                  )) *
                                  100 +
                                "%",
                            }}
                          />
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <small className="data-caption">
          {data
            .map(
              (p) =>
                p.login +
                ": " +
                (p.snapshot ? "snapshot" : "fetched") +
                " " +
                p.date.slice(0, 10),
            )
            .join(" · ")}{" "}
          · Repository and event samples may differ in coverage. Counts are not
          a ranking of skill.
        </small>
        {notice && <small role="status">{notice}</small>}
      </section>
      <div className="comparison-profile-title">
        <h3>Explore each profile</h3>
        <p>Independent tabs and filters for a closer look.</p>
      </div>
      <div className="two comparison-profiles">
        {data.map((p) => (
          <ProfileDetail key={p.login} p={p} a={a} />
        ))}
      </div>
    </>
  );
}
