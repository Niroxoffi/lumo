"use server";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { z } from "zod";
import { url, key } from "./config";

const expired = "Lien invalide ou expiré. Demande un nouveau lien dans ce navigateur.";

export async function recover(data: FormData) {
  if (!url || !key) return "L’envoi par e-mail est indisponible en mode local.";
  const jar = await cookies();
  // Only persist the PKCE verifier. The recovery session stays in this request.
  const prefix = "lumo-recovery";
  const values = new Map(jar.getAll()
    .filter(c => c.name.startsWith(prefix + "-code-verifier"))
    .map(c => [c.name, c.value]));
  const db = createServerClient(url, key, {
    cookieOptions: { name: prefix },
    cookies: {
      getAll: () => Array.from(values, ([name, value]) => ({ name, value })),
      setAll(items) {
        for (const { name, value, options } of items) {
          if (value) values.set(name, value);
          else values.delete(name);
          if (name.startsWith(prefix + "-code-verifier")) {
            jar.set(name, value, {
              ...options, httpOnly: true, sameSite: "lax", path: "/",
              secure: process.env.NODE_ENV === "production",
              maxAge: value ? 3600 : 0,
            });
          }
        }
      },
    },
  });
  const hash = data.get("hash");
  const code = hash ?? data.get("code");
  if (code === null) {
    const email = z.string().trim().email().max(254).safeParse(data.get("email"));
    if (!email.success) return "Vérifie ton adresse e-mail.";
    const { error } = await db.auth.resetPasswordForEmail(email.data, {
      redirectTo: "https://lumo-theta-one.vercel.app/?reset=1",
    });
    if (error?.status === 429) return "Trop de demandes. Réessaie dans quelques minutes.";
    if (error && error.status && error.status >= 500) return "Envoi indisponible. Réessaie plus tard.";
    return "sent";
  }
  if (typeof code !== "string" || !code || code.length > 512 || (!hash && !values.size)) return expired;
  const password = data.get("password");
  if (typeof password !== "string" || password.length < 8 || password.length > 128)
    return "Choisis un mot de passe de 8 à 128 caractères.";
  if (password !== data.get("confirm")) return "Les mots de passe ne correspondent pas.";
  const result = hash
    ? await db.auth.verifyOtp({ type: "recovery", token_hash: code })
    : await db.auth.exchangeCodeForSession(code);
  if (result.error || !result.data.session) return expired;
  try {
    const { error } = await db.auth.updateUser({ password });
    if (error) return "Modification refusée. Demande un nouveau lien et choisis un autre mot de passe.";
    return "changed";
  } finally {
    await db.auth.signOut({ scope: "local" }).catch(() => {});
  }
}
