import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const featured = JSON.parse(
  readFileSync(new URL("../lib/featured.json", import.meta.url), "utf8"),
);
const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("test.seeded")) {
      localStorage.setItem("devtrack", "malformed json");
      localStorage.setItem("devtrack.recent", "{}");
      localStorage.setItem("theme", "light");
      sessionStorage.setItem("test.seeded", "1");
    }
  });
  await page.route("**/api/session", (route) =>
    route.fulfill({ json: { ready: false, ai: false, saved: [] } }),
  );
  await page.route("**/api/profile/*", (route) => {
    const login = new URL(route.request().url()).pathname.split("/").pop();
    const profile = featured.find(
      (p) => p.login.toLowerCase() === login.toLowerCase(),
    );
    return route.fulfill({
      status: profile ? 200 : 404,
      json: profile || { error: "GitHub profile not found." },
    });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const results = page.getByRole("region", {
    name: "Featured developer results",
  });
  await page.goto(base, { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: "Save torvalds", exact: true })
    .waitFor({ state: "visible" });
  await click("Save torvalds");
  await click("Saved");
  await page.getByText("@torvalds", { exact: true }).waitFor();
  await page.reload();
  await click("Unsave torvalds");
  await page
    .getByRole("heading", { name: "No saved developers yet" })
    .waitFor();
  await click("Explore");
  assert.equal(await results.locator("article").count(), 6);
  await click("Show more developers");
  assert.equal(await results.locator("article").count(), featured.length);
  await page
    .getByLabel("Sort developers", { exact: true })
    .selectOption("stars");
  const first = [...featured].sort((a, b) => b.stars - a.stars)[0];
  assert(
    (await results.locator("article").first().innerText()).includes(
      "@" + first.login,
    ),
  );
  await page
    .getByLabel("Filter developers by language", { exact: true })
    .selectOption("C");
  assert.equal(
    await results.locator("article").count(),
    featured.filter((p) => p.languages.some((l) => l.name === "C")).length,
  );
  await page
    .getByLabel("Filter featured developers")
    .fill("no-such-featured-developer");
  await page
    .getByRole("heading", { name: "No developers match these filters" })
    .waitFor();
  await click("Reset filters");
  await page.getByLabel("Filter featured developers").fill("Linus");
  assert.equal(await results.locator("article").count(), 1);
  await click("Reset filters");
  await page.screenshot({
    path: "/tmp/devtrack-improved-desktop.png",
    fullPage: true,
  });
  await page.getByLabel("GitHub username", { exact: true }).fill("torvalds");
  await click("Search");
  await page
    .getByRole("heading", { name: "Public activity", exact: true })
    .waitFor();
  await page.getByRole("tab", { name: "Repositories", exact: false }).click();
  await page
    .getByLabel("Filter repositories by language", { exact: true })
    .selectOption("C");
  assert.equal(
    await page.locator(".repo").count(),
    Math.min(8, featured[0].repos.filter((r) => r.lang === "C").length),
  );
  await page
    .getByLabel("Filter repositories", { exact: true })
    .fill("no-such-repository");
  await page.getByText("No matching repositories.", { exact: true }).waitFor();
  await click("Clear repository filters");
  await page
    .getByLabel("Sort repositories", { exact: true })
    .selectOption("forks");
  const topRepo = [...featured[0].repos].sort((a, b) => b.forks - a.forks)[0];
  assert(
    (await page.locator(".repo").first().innerText()).includes(topRepo.name),
  );
  await page.getByLabel("Filter repositories", { exact: true }).fill("linux");
  await page
    .getByRole("link", { name: "torvalds/linux", exact: false })
    .waitFor();
  await click("Explore");
  await page.getByRole("button", { name: "@torvalds", exact: true }).waitFor();
  await page.reload();
  await click("Clear recent searches");
  assert.equal(
    await page.getByLabel("Recent searches", { exact: true }).count(),
    0,
  );
  await click("Compare");
  await click("Compare torvalds and shadcn");
  await page
    .getByRole("heading", { name: "Public activity", exact: true })
    .nth(1)
    .waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await click("Explore");
  await click("Toggle theme");
  await page.reload();
  await page.locator(".shell.dark").waitFor();
  await page.screenshot({
    path: "/tmp/devtrack-improved-dark.png",
    fullPage: true,
  });
  await click("Toggle theme");
  await page.screenshot({
    path: "/tmp/devtrack-improved-mobile.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 360, height: 780 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Discovery filters/sorting, pagination, storage recovery, bookmarks, recent searches, repository controls, comparison, theme persistence and mobile layout OK",
  );
} finally {
  await browser.close();
}
