import postgres from "postgres";
import {
  randomBytes,
  createHash,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { identity } from "./github";
const {
  DATABASE_URL,
  SESSION_KEY = "",
  APP_URL = "",
  GH_CLIENT_ID = "",
  GH_CLIENT_SECRET = "",
} = process.env;
export const ready = !!(
  DATABASE_URL &&
  /^[a-f0-9]{64}$/i.test(SESSION_KEY) &&
  APP_URL &&
  GH_CLIENT_ID &&
  GH_CLIENT_SECRET
);
export const sql = postgres(DATABASE_URL || "postgres://localhost/devtrack", {
  max: 3,
  prepare: false,
  connect_timeout: 5,
});
const options = {
  httpOnly: true,
  secure: APP_URL.startsWith("https:"),
  sameSite: "lax" as const,
  path: "/",
};
const nonce = () => randomBytes(32).toString("base64url");
const digest = (s: string) =>
  createHash("sha256").update(s).digest("base64url");
function seal(token: string) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", Buffer.from(SESSION_KEY, "hex"), iv);
  const body = Buffer.concat([c.update(token), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function unseal(value: string) {
  const b = Buffer.from(value, "base64"),
    d = createDecipheriv(
      "aes-256-gcm",
      Buffer.from(SESSION_KEY, "hex"),
      b.subarray(0, 12),
    );
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString();
}
export async function session() {
  const id = (await cookies()).get("dt")?.value;
  if (!ready || !id) return;
  return (
    await sql`select a.id,a.login,s.token,s.digest from devtrack.accounts a join devtrack.sessions s on a.id=s.account where s.digest=${digest(id)} and s.expires>now()`
  )[0];
}
export async function logout(hash: string) {
  await sql`delete from devtrack.sessions where digest=${hash}`;
  (await cookies()).delete("dt");
}
export async function oauth(start: boolean, url: URL) {
  const jar = await cookies(),
    redirect_uri = APP_URL + "/api/callback",
    client_id = GH_CLIENT_ID;
  if (start) {
    const state = nonce(),
      verifier = nonce();
    jar.set("dt_auth", state + "." + verifier, { ...options, maxAge: 600 });
    return NextResponse.redirect(
      "https://github.com/login/oauth/authorize?" +
        new URLSearchParams({
          client_id,
          redirect_uri,
          state,
          code_challenge: digest(verifier),
          code_challenge_method: "S256",
        }),
    );
  }
  const [state, code_verifier] = (jar.get("dt_auth")?.value || "").split(".");
  jar.delete("dt_auth");
  const code = url.searchParams.get("code");
  if (
    !state ||
    !code_verifier ||
    !code ||
    state !== url.searchParams.get("state")
  )
    throw Error();
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({
      client_id,
      client_secret: GH_CLIENT_SECRET,
      code,
      code_verifier,
      redirect_uri,
    }),
    signal: AbortSignal.timeout(12000),
  });
  const { access_token, expires_in } = await res.json();
  if (!access_token) throw Error();
  const u = await identity(access_token),
    id = nonce(),
    maxAge = Math.min(expires_in || 28800, 28800);
  await sql.begin(async (t) => {
    await t`delete from devtrack.sessions where expires<=now()`;
    await t`insert into devtrack.accounts(id,login) values(${u.id},${u.login}) on conflict(id) do update set login=excluded.login`;
    await t`insert into devtrack.sessions values(${digest(id)},${u.id},${seal(access_token)},${new Date(Date.now() + maxAge * 1000)})`;
  });
  jar.set("dt", id, { ...options, maxAge });
  return NextResponse.redirect(APP_URL + "/?view=dashboard");
}
