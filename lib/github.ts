import { Octokit } from "@octokit/rest";
import { summarize } from "./model";
const client = (auth?: string) =>
  new Octokit({
    auth,
    log: { debug() {}, info() {}, warn() {}, error() {} },
    request: { timeout: 12000 },
  });
export const identity = async (token: string) =>
  (await client(token).rest.users.getAuthenticated()).data;
// Only anonymous results may enter the shared cache. Collapse concurrent requests.
const recent = new Map<
  string,
  { until: number; result: ReturnType<typeof lookup> }
>();
export function profile(username: string, token?: string) {
  if (token) return lookup(username, token);
  const key = username.toLowerCase(),
    entry = recent.get(key);
  if (entry && entry.until > Date.now()) return entry.result;
  if (recent.size >= 150) recent.delete(recent.keys().next().value!);
  const result = lookup(username).catch((error) => {
    recent.delete(key);
    throw error;
  });
  recent.set(key, { until: Date.now() + 300000, result });
  return result;
}
async function lookup(username: string, token?: string) {
  const api = client().rest;
  const { data: user } = await api.users.getByUsername({ username });
  const [repositories, events, extra] = await Promise.all([
    api.repos.listForUser({
      username,
      per_page: 100,
      sort: "updated",
      type: "owner",
    }),
    api.activity
      .listPublicEventsForUser({ username, per_page: 100 })
      .then((r) => r.data)
      .catch(() => null),
    token
      ? client(token)
          .rest.repos.listForAuthenticatedUser({
            visibility: "private",
            sort: "updated",
            per_page: 100,
          })
          .then((r) => r.data)
      : [],
  ]);
  return summarize(
    user,
    [
      ...repositories.data.filter((r) => !r.private),
      ...extra.filter((r) => r.private),
    ],
    events,
  );
}
