"use server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const local =
  process.env.NODE_ENV === "development" &&
  !process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
async function client(write = true) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(items) {
        if (write)
          items.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
      },
    },
  });
}
export async function identity() {
  if (local) return (await import("./local")).current();
  const db = await client(false);
  if (!db) return null;
  const { data } = await db.auth.getUser();
  return data.user?.email ?? null;
}
export async function logout() {
  const db = await client();
  if (local) await (await import("./local")).leave();
  await db?.auth.signOut({ scope: "local" });
  revalidatePath("/");
}
const messages: Record<string, string> = {
  invalid_credentials: "E-mail ou mot de passe incorrect.",
  email_not_confirmed: "Confirme ton adresse e-mail avant de te connecter.",
  user_already_exists: "Compte déjà existant. Essaie de te connecter.",
  weak_password: "Choisis un mot de passe plus robuste.",
  unexpected_failure:
    "Inscription impossible. Vérifie la configuration des profils.",
};
export async function authenticate(form: FormData) {
  const signup = form.get("mode") === "signup";
  const result = z
    .object({
      email: z.string().trim().email().max(254),
      password: z
        .string()
        .min(signup ? 8 : 1)
        .max(128),
      username: signup
        ? z.string().regex(/^[A-Za-z0-9_]{3,20}$/)
        : z.undefined().optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!result.success)
    return "Vérifie ton e-mail, ton mot de passe et les champs indiqués.";
  const db = await client();
  if (local) {
    const { email, password, username } = result.data;
    const message = await (
      await import("./local")
    ).enter(email, password, username);
    if (!message) revalidatePath("/");
    return message;
  }
  if (!db) return "Supabase est à configurer dans .env.local.";
  const { email, password, username } = result.data;
  const { error, data } = signup
    ? await db.auth.signUp({ email, password, options: { data: { username } } })
    : await db.auth.signInWithPassword({ email, password });
  if (error)
    return error.status === 429
      ? "Trop de tentatives. Réessaie dans un instant."
      : (messages[error.code ?? ""] ??
          (signup
            ? "Inscription impossible. Essaie un autre pseudo ou vérifie la configuration."
            : "Connexion impossible. Vérifie ta connexion et réessaie."));
  if (!data.session)
    return "Consulte tes e-mails pour confirmer ton compte, puis connecte-toi.";
  revalidatePath("/");
  return "";
}
export async function social(op: string, arg = "", extra = "") {
  if (
    !z
      .tuple([z.string().max(12), z.string().max(36), z.string().max(300)])
      .safeParse([op, arg, extra]).success
  )
    return null;
  try {
    if (local)
      return await (await import("./local")).socialLocal(op, arg, extra);
    const db = await client();
    if (!db) return null;
    const { data, error } = await db.rpc("social", { op, arg, extra });
    if (error) throw error;
    return data;
  } catch (e) {
    if (process.env.NODE_ENV === "development")
      console.warn("social", (e as Error).message);
    return null;
  }
}
