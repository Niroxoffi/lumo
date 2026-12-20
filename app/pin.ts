import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { url, local } from "./config";

const busy = "Trop de tentatives. Réessaie dans 15 minutes.";
const invalid = "Pseudo ou code incorrect.";
const taken = "Ce pseudo est indisponible. Choisis-en un autre.";
const offline = "Connexion temporairement indisponible. Réessaie plus tard.";

export async function connectPin(
  db: SupabaseClient | null,
  username: string,
  pin: string,
  signup: boolean,
) {
  const name = username.toLowerCase();
  if (local) {
    const { enter, attempt } = await import("./local");
    if (!(await attempt(name))) return busy;
    const message = await enter(
      name + "@pin.lumo.invalid",
      pin,
      signup ? username : undefined,
    );
    if (message) return signup ? taken : invalid;
    await attempt(name, true);
    return "";
  }
  const secret = process.env.LUMO_PIN_SECRET?.trim(),
    adminKey =
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!db || !secret || secret.length < 32 || !adminKey || !url) return offline;
  const digest = (text: string) =>
    createHmac("sha256", secret).update(text).digest("hex");
  const admin = createClient(url, adminKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  const bucket = digest("account:" + name);
  async function attempt(id: string, max: number, reset = false) {
    const { data, error } = await admin.rpc("pin_attempt", {
      bucket_id: id,
      max_count: max,
      clear_count: reset,
    });
    if (error) throw Error("PIN limit unavailable");
    return data === true;
  }
  const ip = (await headers())
    .get("x-vercel-forwarded-for")
    ?.split(",")[0]
    .trim();
  if (ip && !(await attempt(digest("source:" + ip), 40))) return busy;
  if (!(await attempt(bucket, 5))) return busy;
  // Supabase Auth stores an internal identifier and a server-derived password.
  const email = digest("alias:" + name).slice(0, 40) + "@pin.lumo.invalid";
  const password = "Aa9!" + digest("password:" + name + ":" + pin);
  if (signup) {
    const { error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (error)
      return error.status === 429
        ? busy
        : [
              "email_exists",
              "user_already_exists",
              "unexpected_failure",
            ].includes(error.code ?? "")
          ? taken
          : offline;
  }
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.session)
    return error?.status === 429
      ? busy
      : signup
        ? "Compte créé. Connecte-toi avec ton pseudo et ton code."
        : invalid;
  await attempt(bucket, 5, true);
  return "";
}
