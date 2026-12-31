import {
  Bookmark,
  Users,
  Star,
  BookMarked,
  ArrowUpRight,
  GitCompareArrows,
  Check,
} from "lucide-react";
import type { Profile } from "../lib/model";
import { formatNumber } from "../lib/analytics";
import { ProfileDetail, languageColor } from "./Profile";
export { api } from "../lib/http";
export type Actions = {
  ready?: boolean;
  saved: string[];
  toggle: (s: string) => void;
  open: (s: string) => void;
  compare: (s: string) => void;
  login?: string;
  ai?: boolean;
  selected?: string[];
  select?: (s: string) => void;
};
export function Card({
  p,
  a,
  full = false,
  mine = false,
}: {
  p: Profile & { snapshot?: boolean };
  a: Actions;
  full?: boolean;
  mine?: boolean;
}) {
  if (full) return <ProfileDetail p={p} a={a} mine={mine} />;
  const selected = a.selected?.includes(p.login.toLowerCase());
  const saved = a.saved.includes(p.login.toLowerCase());
  return (
    <article className={"preview" + (selected ? " is-selected" : "")}>
      <div className="identity">
        <button className="person" onClick={() => a.open(p.login)}>
          <img alt="" src={p.avatar} width="48" height="48" />
          <span>
            <strong>{p.name}</strong>
            <small>@{p.login}</small>
          </span>
        </button>
        <button
          disabled={a.ready === undefined}
          className={"save " + (saved ? "active" : "")}
          aria-label={(saved ? "Unsave " : "Save ") + p.login}
          aria-pressed={saved}
          onClick={() => a.toggle(p.login)}
        >
          <Bookmark fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      <p className="developer-bio">
        {p.bio || "Explore public repositories, languages and recent activity."}
      </p>
      <div className="stats">
        {[
          { Icon: BookMarked, value: p.total, label: "Public repos" },
          { Icon: Star, value: p.stars, label: "Stars" },
          { Icon: Users, value: p.followers, label: "Followers" },
        ].map(({ Icon, value, label }) => (
          <div
            key={label}
            title={
              value.toLocaleString("en-US") +
              (label === "Stars" ? " across sampled repos" : "")
            }
          >
            <b>
              <Icon />
              {formatNumber(value)}
            </b>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <div className="languages">
        <div className="strip">
          {p.languages.map(({ name, count }, i) => (
            <span
              key={name}
              style={{ flex: count, background: languageColor(name, i) }}
              title={name + " · " + count + " repositories"}
            />
          ))}
        </div>
        <div className="legend">
          {p.languages.slice(0, 3).map(({ name }, i) => (
            <span key={name}>
              <i style={{ background: languageColor(name, i) }} />
              {name}
            </span>
          ))}
        </div>
      </div>
      <div className="card-footer">
        <button onClick={() => a.open(p.login)}>
          View profile <ArrowUpRight />
        </button>
        <button
          className={selected ? "compare-selected" : ""}
          aria-label={
            (selected ? "Remove " : "Select ") + p.login + " for comparison"
          }
          aria-pressed={!!selected}
          onClick={() => (a.select ? a.select(p.login) : a.compare(p.login))}
        >
          {selected ? <Check /> : <GitCompareArrows />}
          {selected ? "Selected" : "Compare"}
        </button>
      </div>
    </article>
  );
}
