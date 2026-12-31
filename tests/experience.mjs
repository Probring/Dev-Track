import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const featured = JSON.parse(
  readFileSync(new URL("../lib/featured.json", import.meta.url), "utf8"),
);
const base = process.env.BASE_URL || "http://localhost:3000";
const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 1600, height: 1100 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("experience.seed")) {
      localStorage.clear();
      localStorage.setItem("theme", "light");
      sessionStorage.setItem("experience.seed", "1");
    }
  });
  await page.route("**/api/session", (route) =>
    route.fulfill({ json: { ready: false, ai: false, saved: [] } }),
  );
  let failed = false;
  await page.route("**/api/profile/*", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop();
    if (name === "retry-user" && !failed) {
      failed = true;
      return route.fulfill({
        status: 503,
        json: { error: "Temporary GitHub issue. Retry." },
      });
    }
    const p =
      featured.find((p) => p.login.toLowerCase() === name.toLowerCase()) ||
      (name === "retry-user" ? featured[0] : null);
    return route.fulfill({
      status: p ? 200 : 404,
      json: p || { error: "GitHub profile not found." },
    });
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(base, { waitUntil: "networkidle" });
  await click("List view");
  await page.locator(".developer-list").waitFor();
  await page.reload();
  await page.locator(".developer-list").waitFor();
  await click("Grid view");
  await click("Select torvalds for comparison");
  await click("Select shadcn for comparison");
  await click("Select antfu for comparison");
  await page
    .getByRole("alert")
    .filter({ hasText: "Two profiles are selected" })
    .waitFor();
  assert.equal(await page.locator(".tray-people > span").count(), 2);
  await click("Compare selected");
  await page
    .getByRole("heading", { name: "Public metrics comparison", exact: true })
    .waitFor();
  const comparison = page.locator(".comparison-summary");
  assert.equal(await comparison.locator("tbody tr").count(), 6);
  const namesBefore = await comparison.locator("thead").innerText();
  await click("Swap profiles");
  await page.waitForFunction(() =>
    location.search.includes("users=shadcn,torvalds"),
  );
  await page
    .getByRole("heading", { name: "Public metrics comparison", exact: true })
    .waitFor();
  assert.notEqual(await comparison.locator("thead").innerText(), namesBefore);
  await page.screenshot({
    animations: "disabled",
    path: "/tmp/devtrack-premium-comparison.png",
    fullPage: true,
  });
  await click("Share comparison");
  await page.getByText("Link copied", { exact: true }).waitFor();
  await click("Explore");
  await page.keyboard.press("Control+k");
  let dialog = page.getByRole("dialog", { name: "Quick search", exact: true });
  await dialog.waitFor();
  await dialog.getByLabel("Quick search username").fill("torvalds");
  await page.keyboard.press("Enter");
  await page
    .getByRole("heading", { name: "Linus Torvalds", exact: true })
    .waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0);
  const exportHref = await page
    .getByRole("link", { name: "Export public profile data", exact: true })
    .getAttribute("href");
  const exported = JSON.parse(decodeURIComponent(exportHref.split(",")[1]));
  assert.equal(exported.login, "torvalds");
  assert(exported.sampledPublicRepositories.every((r) => !r.private));
  await click("Share profile");
  await page.getByText("Link copied", { exact: true }).waitFor();
  const activity = page.getByRole("region", {
    name: "Public activity analytics",
    exact: true,
  });
  await click("7 day activity");
  await activity
    .getByLabel("Activity metric", { exact: true })
    .selectOption("pushes");
  const expected = featured[0].activity
    .slice(-7)
    .reduce((n, d) => n + d.pushes, 0);
  assert.equal(
    (await activity.locator(".activity-summary b").innerText()).replaceAll(
      ",",
      "",
    ),
    String(expected),
  );
  await activity.locator("summary").click();
  assert.equal(await activity.locator("tbody tr").count(), 7);
  await page.getByRole("tab", { name: "Repositories", exact: false }).click();
  await page.getByLabel("Minimum repository stars").selectOption("1000");
  assert.equal(
    await page.locator(".repo").count(),
    Math.min(8, featured[0].repos.filter((r) => r.stars >= 1000).length),
  );
  await page.getByRole("tab", { name: "Overview", exact: true }).click();
  await page.getByRole("tab", { name: "Overview", exact: true }).press("End");
  await page
    .getByRole("heading", { name: "AI developer report", exact: true })
    .waitFor();
  await page
    .getByRole("tab", { name: "AI report", exact: true })
    .press("ArrowLeft");
  await page
    .getByRole("region", { name: "Public activity analytics", exact: true })
    .waitFor();
  await page.getByRole("tab", { name: "Overview", exact: true }).click();
  await page.screenshot({
    animations: "disabled",
    path: "/tmp/devtrack-premium-profile.png",
    fullPage: true,
  });
  await click("Customize appearance");
  dialog = page.getByRole("dialog", { name: "Make it yours", exact: true });
  await dialog.getByRole("button", { name: "Dark theme", exact: true }).click();
  await dialog
    .getByRole("button", { name: "violet accent", exact: true })
    .click();
  await page.locator(".shell.dark.accent-violet").waitFor();
  await page.keyboard.press("Escape");
  await page.reload();
  await page.locator(".shell.dark.accent-violet").waitFor();
  await click("Customize appearance");
  dialog = page.getByRole("dialog", { name: "Make it yours", exact: true });
  await dialog
    .getByRole("button", { name: "System theme", exact: true })
    .click();
  await page.emulateMedia({ colorScheme: "light" });
  await page.locator(".shell:not(.dark)").waitFor();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.locator(".shell.dark").waitFor();
  await page.keyboard.press("Escape");
  await click("Explore");
  await page.screenshot({
    animations: "disabled",
    path: "/tmp/devtrack-premium-dark.png",
    fullPage: true,
  });
  await click("Toggle theme");
  await page.screenshot({
    animations: "disabled",
    path: "/tmp/devtrack-premium-desktop.png",
    fullPage: true,
  });
  await page.getByLabel("GitHub username", { exact: true }).fill("retry-user");
  await click("Search");
  await page
    .getByRole("alert")
    .filter({ hasText: "Temporary GitHub issue" })
    .waitFor();
  await click("Retry");
  await page
    .getByRole("heading", { name: "Linus Torvalds", exact: true })
    .waitFor();
  await click("Explore");
  await click("Save torvalds");
  await click("Saved");
  await page.getByLabel("Filter saved developers").fill("does-not-match");
  await page
    .getByRole("heading", { name: "No saved profiles match your search" })
    .waitFor();
  await click("Clear search");
  const savedHref = await page
    .getByRole("link", { name: "Export list", exact: false })
    .getAttribute("href");
  assert.deepEqual(
    JSON.parse(decodeURIComponent(savedHref.split(",")[1])).developers,
    ["torvalds"],
  );
  await click("Explore");
  for (const width of [1180, 1024, 768, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        ),
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Overflow at " + width,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    animations: "disabled",
    path: "/tmp/devtrack-premium-mobile.png",
    fullPage: true,
  });
  await click("Open quick search");
  await page.getByRole("dialog", { name: "Quick search" }).waitFor();
  await page.keyboard.press("Escape");
  assert.equal(await page.getByRole("dialog").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Workspace views, comparison tray/table/swap, keyboard search, profile tabs, activity windows, public exports, appearance persistence/system theme, retry, saved filters/exports and responsive widths passed.",
  );
} finally {
  await browser.close();
}
