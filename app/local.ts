import "server-only";
import { PGlite } from "@electric-sql/pglite";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { cookies } from "next/headers";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";

const sessionName = "lumo-local";
const state = globalThis as typeof globalThis & { lumoDb?: Promise<PGlite> };
async function open() {
  const dir = path.join(process.cwd(), ".lumo");
  await mkdir(dir, { recursive: true });
  const db = new PGlite(path.join(dir, "pg"));
  const { rows } = await db.query(
    "select 1 from pg_namespace where nspname='auth'",
  );
  if (!rows.length) {
    const schema = await readFile(
      path.join(process.cwd(), "supabase/schema.sql"),
      "utf8",
    );
    await db.exec(
      `begin;
 create role anon;
 create role authenticated;
 create schema auth;
 create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema auth to authenticated;
 create table auth.users(id uuid primary key default gen_random_uuid(),email text unique not null,
 salt text not null, digest text not null,raw_user_meta_data jsonb not null);
 create table auth.sessions(token text primary key,owner uuid references auth.users on delete cascade,expires timestamptz not null);
 ` + schema.replace(/^begin;/i, ""),
    );
  }
  return db;
}
function database() {
  return (state.lumoDb ??= open());
}
function hash(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
      (err, key) => (err ? reject(err) : resolve(key)),
    ),
  );
}
function tokenHash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
export async function current() {
  const token = (await cookies()).get(sessionName)?.value;
  if (!token) return null;
  const db = await database();
  const { rows } = await db.query<{ email: string }>(
    "select email from auth.users join auth.sessions on owner=id where token=$1 and expires>now()",
    [tokenHash(token)],
  );
  return rows[0]?.email ?? null;
}
export async function leave() {
  const jar = await cookies(),
    token = jar.get(sessionName)?.value;
  if (token)
    await (
      await database()
    ).query("delete from auth.sessions where token=$1", [tokenHash(token)]);
  jar.delete(sessionName);
}
export async function enter(
  address: string,
  password: string,
  username?: string,
) {
  const email = address.toLowerCase(),
    db = await database();
  const token = randomBytes(32).toString("hex");
  const jar = await cookies();
  const old = jar.get(sessionName)?.value;
  const {
    rows: [account],
  } = await db.query<{ id: string; salt: string; digest: string }>(
    "select id,salt,digest from auth.users where email=$1",
    [email],
  );
  const salt = username
    ? randomBytes(16).toString("hex")
    : (account?.salt ?? randomBytes(16).toString("hex"));
  const key = await hash(password, salt);
  if (
    !username &&
    (!account || !timingSafeEqual(key, Buffer.from(account.digest, "hex")))
  )
    return "E-mail ou mot de passe incorrect.";
  try {
    await db.transaction(async (tx) => {
      let id = account?.id;
      if (username) {
        const { rows } = await tx.query<{ id: string }>(
          "insert into auth.users(email,salt,digest,raw_user_meta_data) values($1,$2,$3,$4) returning id",
          [email, salt, key.toString("hex"), JSON.stringify({ username })],
        );
        id = rows[0].id;
      }
      await tx.query(
        "delete from auth.sessions where expires<=now() or token=$1",
        [old ? tokenHash(old) : null],
      );
      await tx.query(
        "insert into auth.sessions values($1,$2,now()+interval '7 days')",
        [tokenHash(token), id],
      );
    });
  } catch (error) {
    if ((error as { code?: string }).code === "23505")
      return "Ce pseudo ou cet e-mail est déjà utilisé.";
    throw error;
  }
  jar.set(sessionName, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 604800,
  });
  return "";
}
let ready: Promise<unknown> | undefined;
export async function socialLocal(op: string, arg: string, extra: string) {
  const db = await database();
  const token = (await cookies()).get(sessionName)?.value;
  if (!token) throw Error("login");
  await (ready ??= readFile(
    path.join(process.cwd(), "supabase/social.sql"),
    "utf8",
  ).then((sql) => db.exec(sql)));
  return db.transaction(async (tx) => {
    const { rows } = await tx.query<{ owner: string }>(
      "select owner from auth.sessions where token=$1 and expires>now()",
      [tokenHash(token)],
    );
    if (!rows.length) throw Error("login");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)", [
      rows[0].owner,
    ]);
    // Keep browser test accounts out of ordinary local searches and leaderboards.
    const fixtures = await tx.query<{ id: string }>(
      "select id from auth.users where email ~ '^test[0-9a-f]{8}@(example[.]test|pin[.]lumo[.]invalid)$'",
    );
    const tests = new Set(fixtures.rows.map((r) => r.id));
    await tx.exec("set local role authenticated");
    const result = (
      await tx.query<{
        data: { people: { id: string }[]; room: { players: string[] } | null };
      }>("select public.social($1,$2,$3) as data", [op, arg, extra])
    ).rows[0].data;
    result.people = result.people.filter(
      (p) =>
        tests.has(p.id) === tests.has(rows[0].owner) ||
        result.room?.players.includes(p.id),
    );
    return result;
  });
}

let limits: Promise<unknown> | undefined;
export async function attempt(name: string, reset = false) {
  const db = await database();
  await (limits ??= readFile(
    path.join(process.cwd(), "supabase/pin.sql"),
    "utf8",
  ).then((sql) => db.exec(sql)));
  return (
    await db.query<{ allowed: boolean }>(
      "select public.pin_attempt($1,5,$2) allowed",
      [name, reset],
    )
  ).rows[0].allowed;
}
