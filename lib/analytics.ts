import type { Profile } from "./model";
export type ActivityMetric = "events" | "pushes" | "pullRequests" | "reviews";
export function activityWindow(p: Profile, days: number) {
  return p.activity === null
    ? null
    : p.activity.slice(-Math.max(1, Math.min(30, Math.floor(days) || 30)));
}
export function publicExport(p: Profile) {
  const repos = p.repos.filter((r) => !r.private);
  return {
    login: p.login,
    name: p.name,
    sampledAt: p.date,
    publicRepositoryTotal: p.total,
    sampledPublicRepositories: repos,
    sampledPublicStars: repos.reduce((n, r) => n + r.stars, 0),
    publicActivity: p.activity,
    limits:
      "Up to 100 recently updated owned public repositories including forks, and up to 100 latest public events across 30 UTC days.",
  };
}
export const formatNumber = (n: number) =>
  Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
export const jsonDownload = (data: unknown) =>
  "data:application/json;charset=utf-8," +
  encodeURIComponent(JSON.stringify(data, null, 2));
