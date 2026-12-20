import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const db = new PGlite();
const a = randomUUID(),
  b = randomUUID();
try {
  // Minimal Supabase role and identity fixtures for the PostgreSQL tests.
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$
      select current_setting('request.jwt.claim.sub',true)::uuid
    $$;
    grant usage on schema auth to authenticated;
  `);
  await db.exec(
    await readFile(new URL("./supabase/schema.sql", import.meta.url), "utf8"),
  );
  const add = (id, username) =>
    db.query("insert into auth.users values ($1,$2)", [
      id,
      JSON.stringify({ username }),
    ]);
  await add(a, "Alpha");
  await add(b, "Beta");
  await assert.rejects(add(randomUUID(), "alpha"), { code: "23505" });
  await assert.rejects(add(randomUUID(), "!!"), { code: "23514" });
  await db.exec("set role anon");
  await assert.rejects(db.query("select * from profiles"), { code: "42501" });
  await db.exec("reset role; set role authenticated");
  for (const id of [a, b]) {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    const changed = await db.query(
      "update profiles set username=username || '2' returning id",
    );
    assert.deepEqual(changed.rows, [{ id }]);
    await assert.rejects(db.query("delete from profiles"), { code: "42501" });
    await assert.rejects(db.query("update profiles set created_at=now()"), {
      code: "42501",
    });
  }
  assert.deepEqual(
    (await db.query("select username from profiles order by username")).rows,
    [{ username: "Alpha2" }, { username: "Beta2" }],
  );
  console.log("OK - profiles, trigger, validation and RLS");
} finally {
  await db.close();
}
