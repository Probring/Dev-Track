export const valid = (s: string) =>
  /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(s) && !s.includes("--");
type User = {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  followers: number;
  public_repos: number;
};
type Repo = {
  name: string;
  full_name: string;
  description: string | null;
  language?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  private: boolean;
  html_url: string;
  pushed_at?: string | null;
};
type Event = { created_at: string | null; type: string | null };
export function summarize(
  u: User,
  raw: Repo[],
  events: Event[] | null,
  date = new Date(),
) {
  const repos = raw
    .map((r) => ({
      name: r.full_name,
      description: r.description,
      lang: r.language,
      stars: r.stargazers_count ?? 0,
      forks: r.forks_count ?? 0,
      url: r.html_url,
      private: r.private,
      pushed: r.pushed_at,
    }))
    .sort((a, b) => b.stars - a.stars);
  const languages = new Map<string, number>();
  for (const r of repos)
    if (r.lang) languages.set(r.lang, (languages.get(r.lang) || 0) + 1);
  const activity =
    events &&
    Array.from({ length: 30 }, (_, i) => {
      const day = new Date(+date - (29 - i) * 86400000)
        .toISOString()
        .slice(0, 10);
      const daily = events.filter((e) => e.created_at?.startsWith(day));
      return {
        day,
        events: daily.length,
        pushes: daily.filter((e) => e.type === "PushEvent").length,
        pullRequests: daily.filter((e) => e.type === "PullRequestEvent").length,
        reviews: daily.filter((e) => e.type === "PullRequestReviewEvent")
          .length,
      };
    });
  return {
    login: u.login,
    name: u.name || u.login,
    avatar: u.avatar_url,
    bio: u.bio,
    followers: u.followers,
    total: u.public_repos,
    repos,
    stars: repos.reduce((s, r) => s + r.stars, 0),
    languages: Array.from(languages, ([name, count]) => ({ name, count })).sort(
      (a, b) => b.count - a.count,
    ),
    activity,
    date: date.toISOString(),
  };
}
export type Profile = ReturnType<typeof summarize>;
