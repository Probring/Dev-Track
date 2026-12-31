import test from "node:test";
import assert from "node:assert/strict";
import featured from "../lib/featured.json";
import { activityWindow, publicExport, jsonDownload } from "../lib/analytics";
import type { Profile } from "../lib/model";
test("activity windows end at the data's UTC day and retain unavailable state", () => {
  const p = featured[0] as Profile;
  const before = JSON.stringify(p.activity);
  const seven = activityWindow(p, 7)!;
  assert.equal(seven.length, 7);
  assert.equal(seven.at(-1)?.day, p.activity?.at(-1)?.day);
  assert.deepEqual(seven, p.activity?.slice(-7));
  assert.equal(activityWindow(p, 100)?.length, 30);
  assert.equal(activityWindow(p, -5)?.length, 1);
  assert.equal(activityWindow({ ...p, activity: null }, 7), null);
  assert.equal(JSON.stringify(p.activity), before);
});
test("public export excludes private repositories and recomputes public star totals", () => {
  const p = featured[0] as Profile;
  const secret = {
    ...p.repos[0],
    private: true,
    name: "private-customer-secret",
    description: "private description",
    stars: 987654,
    url: "https://example.test/private",
  };
  const exported = publicExport({
    ...p,
    repos: [...p.repos, secret],
    stars: p.stars + secret.stars,
  });
  const json = JSON.stringify(exported);
  assert(!json.includes("private-customer-secret"));
  assert(!json.includes("private description"));
  assert.equal(exported.sampledPublicStars, p.stars);
  assert.equal(exported.sampledPublicRepositories.length, p.repos.length);
  assert(exported.sampledPublicRepositories.every((r) => !r.private));
  assert.deepEqual(
    JSON.parse(decodeURIComponent(jsonDownload(exported).split(",")[1])),
    exported,
  );
});
