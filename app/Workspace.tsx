"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  Command,
  Compass,
  GitCompareArrows,
  Monitor,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { Profile } from "../lib/model";
import { valid } from "../lib/model";
export type ThemeMode = "system" | "light" | "dark";
export type Accent = "blue" | "violet" | "emerald";
function Dialog({
  title,
  close,
  children,
  className = "",
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"workspace-dialog " + className}
      aria-label={title}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <div className="dialog-surface">
        <div className="dialog-heading">
          <span>{title}</span>
          <button
            aria-label="Close dialog"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function CommandPalette({
  close,
  open,
  go,
  featured,
  recent,
}: {
  close: () => void;
  open: (name: string) => void;
  go: (view: string) => void;
  featured: Profile[];
  recent: string[];
}) {
  const [query, search] = useState("");
  const username = query.trim().replace(/^@/, "");
  const matches = featured
    .filter((p) =>
      (p.login + " " + p.name)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    .slice(0, 4);
  const navigate = (action: () => void) => {
    close();
    action();
  };
  return (
    <Dialog title="Quick search" close={close} className="command-dialog">
      <form
        className="command-input"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid(username)) navigate(() => open(username));
        }}
      >
        <Search />
        <input
          autoFocus
          aria-label="Quick search username"
          placeholder="Search a username, or jump to a page…"
          value={query}
          onChange={(e) => search(e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
        <kbd>esc</kbd>
      </form>
      <div className="command-results">
        {valid(username) && (
          <button
            className="command-result command-primary"
            onClick={() => navigate(() => open(username))}
          >
            <Search />
            <span>
              Explore @{username}
              <small>Look up this public GitHub profile</small>
            </span>
            <ArrowRight />
          </button>
        )}
        <span className="command-group">
          {query ? "MATCHING FEATURED PROFILES" : "FEATURED PROFILES"}
        </span>
        {matches.map((p) => (
          <button
            key={p.login}
            className="command-result"
            onClick={() => navigate(() => open(p.login))}
          >
            <img src={p.avatar} width="30" height="30" alt="" />
            <span>
              {p.name}
              <small>@{p.login}</small>
            </span>
            <ArrowRight />
          </button>
        ))}
        {!query && recent.length > 0 && (
          <>
            <span className="command-group">RECENT SEARCHES</span>
            {recent.slice(0, 3).map((name) => (
              <button
                key={name}
                className="command-result"
                onClick={() => navigate(() => open(name))}
              >
                <Search />
                <span>@{name}</span>
                <ArrowRight />
              </button>
            ))}
          </>
        )}
        {!query && (
          <>
            <span className="command-group">GO TO</span>
            {[
              { view: "explore", label: "Explore developers", Icon: Compass },
              { view: "saved", label: "Saved developers", Icon: Bookmark },
              {
                view: "compare",
                label: "Compare profiles",
                Icon: GitCompareArrows,
              },
            ].map(({ view, label, Icon }) => (
              <button
                key={view}
                className="command-result"
                onClick={() => navigate(() => go(view))}
              >
                <Icon />
                <span>{label}</span>
                <ArrowRight />
              </button>
            ))}
          </>
        )}
      </div>
      <div className="command-footer">
        <Command /> Ctrl / ⌘ K to open <span>Enter to search a username</span>
      </div>
    </Dialog>
  );
}
export function AppearanceDialog({
  close,
  mode,
  setMode,
  accent,
  setAccent,
}: {
  close: () => void;
  mode: ThemeMode;
  setMode: (value: ThemeMode) => void;
  accent: Accent;
  setAccent: (value: Accent) => void;
}) {
  return (
    <Dialog title="Make it yours" close={close}>
      <div className="appearance-content">
        <span className="overline">YOUR WORKSPACE, YOUR WAY</span>
        <h2>A little more you.</h2>
        <p>Appearance settings are saved in this browser.</p>
        <h3>Color mode</h3>
        <div className="theme-options">
          {(
            [
              { value: "light", label: "Light", Icon: Sun },
              { value: "dark", label: "Dark", Icon: Moon },
              { value: "system", label: "System", Icon: Monitor },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              aria-label={label + " theme"}
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
            >
              <span className={"theme-preview preview-" + value}>
                <i />
                <i />
                <i />
              </span>
              <span>
                <Icon />
                {label}
                {mode === value && <Check />}
              </span>
            </button>
          ))}
        </div>
        <h3>Accent color</h3>
        <div className="accent-options">
          {(["blue", "violet", "emerald"] as const).map((value) => (
            <button
              key={value}
              aria-label={value + " accent"}
              aria-pressed={accent === value}
              onClick={() => setAccent(value)}
            >
              <i className={"accent-swatch swatch-" + value}>
                {accent === value && <Check />}
              </i>
              {value}
            </button>
          ))}
        </div>
        <div className="appearance-note">
          <Check /> Applied immediately. No account needed.
        </div>
      </div>
    </Dialog>
  );
}
