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
  await db.exec(await readFile("./supabase/pin.sql", "utf8"));
  for (let i = 0; i < 6; i++)
    assert.equal(
      (await db.query("select public.pin_attempt('demo',5) ok")).rows[0].ok,
      i < 5,
    );
  await db.exec("set role authenticated");
  await assert.rejects(db.query("select public.pin_attempt('demo',5,true)"), {
    code: "42501",
  });
  await db.exec("reset role");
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
  await db.exec("reset role");
  await db.exec(await readFile("./supabase/social.sql", "utf8"));
  await db.exec("set role authenticated");
  async function act(id, op, arg = "", extra = "") {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    return (await db.query("select social($1,$2,$3) data", [op, arg, extra]))
      .rows[0].data;
  }
  await act(a, "save", "Cat", "1");
  await act(b, "save", "Dog", "2");
  await assert.rejects(act(b, "save", "cat", "2"));
  await act(a, "invite", b);
  assert.equal((await act(b, "accept", a)).people[0].link, "friend");
  const code = (await act(a, "create")).room.code;
  await assert.rejects(act(b, "watch", code));
  await act(b, "join", code);
  await act(a, "start", code);
  assert.equal((await act(b, "roll", code)).room.rolls.length, 0);
  for (let i = 0; i < 6; i++) await act(i % 2 ? b : a, "roll", code);
  const end = await act(a, "watch", code);
  assert(
    end.room.done &&
      end.people.every((p) => p.played === 1) &&
      end.people.some((p) => p.wins === 1),
  );
  console.log("OK - social + dice");
} finally {
  await db.close();
}
