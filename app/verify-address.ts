"use server";

import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { url, key } from "./config";

export async function verifyAddress(hash: string, code: string) {
  if (!url || !key || typeof hash !== "string" || typeof code !== "string" ||
      (!hash && !code) || hash.length > 512 || code.length > 512) return "invalid" as const;
  const jar = await cookies();
  const db = hash
    ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
    : createServerClient(url, key, { cookies: { getAll: () => jar.getAll(), setAll() {} } });
  const result = hash
    ? await db.auth.verifyOtp({ type: "signup", token_hash: hash })
    : await db.auth.exchangeCodeForSession(code);
  if (result.error) return result.error.status && result.error.status >= 500 ? "offline" as const : "invalid" as const;
  if (!result.data.user?.email_confirmed_at) return "invalid" as const;
  if (hash) await db.auth.signOut({ scope: "local" }).catch(() => {});
  return "ok" as const;
}
