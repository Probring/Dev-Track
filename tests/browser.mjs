import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1024 },
  });
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 130));
  });
  page.on("pageerror", (e) => console.log("error", e.message.slice(0, 240)));
  page.setDefaultTimeout(20000);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.goto(process.env.BASE_URL || "http://localhost:3000", {
    waitUntil: "networkidle",
  });
  await page.screenshot({ path: "/tmp/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "/tmp/mobile.png" });
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  await click("Save torvalds");
  await click("Saved");
  await page.getByText("@torvalds").waitFor();
  await page.reload();
  await click("Unsave torvalds");
  await page.getByText(/No saved/).waitFor();
  await click("Toggle theme");
  await click("Connect GitHub");
  await page.getByText(/sign-in is unavailable/).waitFor();
  console.log("bookmarks, theme and auth fallback OK");
  await click("Explore");
  await page.getByLabel("GitHub username").fill("torvalds");
  await click("Search");
  await page.getByText("Public activity").waitFor();
  await page.getByRole("tab", { name: "Repositories", exact: false }).click();
  await page.getByLabel("Filter repositories", { exact: true }).fill("linux");
  await page.getByText("torvalds/linux", { exact: true }).waitFor();
  console.log("profile, filter OK");
  await click("Compare");
  await page.getByLabel("Username 1").fill("torvalds");
  await page.getByLabel("Username 2").fill("shadcn");
  await page.locator("form button").click();
  await page.getByText("Public activity").nth(1).waitFor();
  console.log("comparison OK");
} finally {
  await browser.close();
}
const base = process.env.BASE_URL || "http://localhost:3000";
const get = (path) => fetch(base + "/api/" + path, { redirect: "manual" });
assert.equal((await get("dashboard")).status, 401);
assert.equal(
  (await fetch(base + "/api/save/octocat", { method: "POST" })).status,
  403,
);
const session = await (await get("session")).json();
assert.equal(session.ready, false);
assert.equal(session.token, undefined);
const profile = await (await get("profile/octocat")).json();
assert.equal(profile.login, "octocat");
assert(profile.repos.every((r) => !r.private));
console.log("Live public lookup and anonymous access checks OK");
