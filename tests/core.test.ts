import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { valid, summarize } from "../lib/model";
import featured from "../lib/featured.json";
test("username constraints", () => {
  for (const name of ["foo", "Lin-us", "0"]) assert(valid(name));
  for (const name of [
    "",
    "x/y",
    "-test",
    "a--b",
    "test-",
    "ab cd",
    "x".repeat(40),
  ])
    assert(!valid(name));
});
test("all featured metrics reconcile to public repositories", () => {
  for (const p of featured) {
    assert(p.repos.every((r) => !r.private));
    assert.equal(
      p.stars,
      p.repos.reduce((s, r) => s + r.stars, 0),
    );
    assert.equal(
      p.languages.reduce((s, l) => s + l.count, 0),
      p.repos.filter((r) => r.lang).length,
    );
    assert.equal(p.activity.length, 30);
    assert(p.activity.reduce((s, d) => s + d.events, 0) <= 100);
  }
});
test("unavailable versus empty activity and UTC boundaries", () => {
  const p = featured[0],
    u = { ...p, avatar_url: p.avatar, public_repos: p.total };
  assert.equal(summarize(u, [], null).activity, null);
  const date = new Date(p.date);
  assert.deepEqual(summarize(u, [], [], date).languages, []);
  const result = summarize(
    u,
    [],
    [
      { type: "PushEvent", created_at: p.date },
      { type: "PushEvent", created_at: "2000-01-01" },
    ],
    date,
  );
  assert.equal(result.activity?.at(-1)?.pushes, 1);
  assert.equal(
    result.activity?.reduce((n, d) => n + d.events, 0),
    1,
  );
});
test("Postgres schema is repeatable and saves are scoped to account IDs", async () => {
  const db = new PGlite();
  try {
    const schema = readFileSync("schema.sql", "utf8");
    await db.exec(schema);
    await db.exec(schema);
    await db.exec(
      "insert into devtrack.accounts(id,login) values (1,'a'),(2,'b'); insert into devtrack.saved values(1,'torvalds'), (2,'torvalds'); delete from devtrack.saved where account=1 and login='torvalds'",
    );
    assert.deepEqual(
      (await db.query("select account::int from devtrack.saved")).rows,
      [{ account: 2 }],
    );
    await assert.rejects(
      db.exec("insert into devtrack.saved values (2,'torvalds')"),
    );
    await db.exec("delete from devtrack.accounts where id=2");
    assert.equal(
      (await db.query("select * from devtrack.saved")).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});
