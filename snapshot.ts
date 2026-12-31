import { profile } from "./lib/github";
import { writeFile } from "node:fs/promises";
async function refresh() {
  const results = [];
  for (const login of "torvalds antfu sindresorhus gaearon shadcn ThePrimeagen yyx990803 tj t3dotgg".split(
    " ",
  )) {
    const p = await profile(login);
    if (
      p.login.toLowerCase() !== login.toLowerCase() ||
      p.repos.some((r) => r.private)
    )
      throw Error("Unexpected profile");
    const avatar = await fetch(p.avatar + "&s=128");
    if (!avatar.ok) throw Error("Avatar unavailable");
    await writeFile(
      "public/" + login + ".jpg",
      Buffer.from(await avatar.arrayBuffer()),
    );
    results.push({ ...p, avatar: "/" + login + ".jpg" });
  }
  await writeFile("lib/featured.json", JSON.stringify(results));
}
refresh().catch(() => {
  console.error(
    "Could not update all featured profiles. Check GitHub availability and limits.",
  );
  process.exitCode = 1;
});
