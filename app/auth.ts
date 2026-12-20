"use server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connectPin } from "./pin";
import { z } from "zod";
import { revalidatePath } from "next/cache";

import { local, url, key } from "./config";
async function client(write = true) {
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
  return data.user?.email_confirmed_at ? data.user.email ?? null : null;
}
export async function logout() {
  const db = await client();
  if (local) await (await import("./local")).leave();
  await db?.auth.signOut({ scope: "local" });
  revalidatePath("/");
}
export async function authenticate(form: FormData) {
  const mode = form.get("mode");
  const db = await client();
  if (mode === "resend") {
    const email = z.string().trim().email().max(254).safeParse(form.get("email"));
    if (!email.success || email.data.toLowerCase().endsWith("@pin.lumo.invalid"))
      return "Vérifie ton adresse e-mail.";
    if (!db || local) return "Envoi indisponible.";
    const { error } = await db.auth.resend({ type: "signup", email: email.data, options: { emailRedirectTo: "https://lumo-theta-one.vercel.app/?verify=1" } });
    if (error?.status === 429) return "Trop de demandes. Patiente quelques minutes avant de réessayer.";
    if (error) return "Renvoi impossible. Vérifie ton adresse ou réessaie plus tard.";
    return { confirmation: true };
  }
  if (mode === "email" || mode === "register") {
    const result = z
      .object({
        email: z.string().trim().email().max(254),
        password: z.string().min(1).max(128),
      })
      .safeParse(Object.fromEntries(form));
    if (
      !result.success ||
      result.data.email.toLowerCase().endsWith("@pin.lumo.invalid")
    )
      return "Vérifie ton adresse e-mail.";
    const { email, password } = result.data;
    const signup = mode === "register";
    const username = signup
      ? String(form.get("username") ?? "").trim()
      : undefined;
    if (signup && !/^[A-Za-z0-9_]{3,20}$/.test(username ?? ""))
      return "Pseudo de 3 à 20 caractères (lettres, chiffres ou _).";
    if (signup && password.length < 8) return "Utilise au moins 8 caractères.";
    if (local) {
      const message = await (
        await import("./local")
      ).enter(email, password, username);
      if (message) return message;
    } else {
      if (!db) return "Service indisponible.";
      if (signup) {
        // Refuse to create auto-confirmed email accounts if the provider is misconfigured.
        const settings = await fetch(new URL("/auth/v1/settings", url), {
          signal: AbortSignal.timeout(6000),
          headers: { apikey: key! },
          cache: "no-store",
        }).then(r => r.ok ? r.json() : null).catch(() => null);
        if (settings?.mailer_autoconfirm !== false)
          return "Vérification par e-mail indisponible. Aucun compte créé. Réessaie plus tard.";
        const { data, error } = await db.auth.signUp({
          email,
          password,
          options: { data: { username }, emailRedirectTo: "https://lumo-theta-one.vercel.app/?verify=1" },
        });
        if (error) {
          // Keep email addresses, passwords and raw provider messages out of logs.
          const code = error.code || "unknown";
          console.warn("Lumo signup", { code, status: error.status });
          if (error.status === 429 || code === "over_email_send_rate_limit")
            return "Trop de demandes. Patiente quelques minutes avant de réessayer.";
          switch (code) {
            case "email_address_invalid":
            case "validation_failed":
              return "Adresse refusée. Vérifie son orthographe et utilise une adresse e-mail valide.";
            case "email_address_not_authorized":
              return "Le service d’envoi de Lumo ne peut pas écrire à cette adresse. La configuration des e-mails doit être vérifiée.";
            case "signup_disabled":
            case "email_provider_disabled":
              return "Les inscriptions par e-mail sont désactivées sur Lumo.";
            case "weak_password":
              return "Choisis un mot de passe plus fort avec des lettres, des chiffres et un symbole.";
            case "email_exists":
            case "user_already_exists":
            case "identity_already_exists":
              return "Essaie de te connecter ou utilise « Mot de passe oublié ? » pour retrouver ton compte.";
            case "captcha_failed":
              return "La vérification anti-robot a échoué. Contacte l’équipe Lumo.";
            case "request_timeout":
              return "Le service d’inscription ne répond pas. Réessaie dans un instant.";
          }
          if (/database error saving new user|duplicate key/i.test(error.message))
            return "Lumo n’a pas pu créer ton profil. Essaie un autre pseudo. Les majuscules ne distinguent pas deux pseudos.";
          if (/sending confirmation|sending email|smtp/i.test(error.message))
            return "Lumo n’a pas pu envoyer la confirmation. Le service d’envoi doit être vérifié.";
          const ref = /^[a-z_]{2,48}$/.test(code) && code !== "unknown"
            ? code : String(error.status || "réseau");
          return "Le service d’inscription a refusé la demande (réf. " + ref + ").";
        }
        if (data.session) {
          await db.auth.signOut({ scope: "local" });
          return "Vérification par e-mail indisponible. Réessaie plus tard.";
        }
        return { confirmation: true };
      } else {
        const { data, error } = await db.auth.signInWithPassword({ email, password });
        if (error?.code === "email_not_confirmed") return { confirmation: true };
        if (error) return "E-mail ou mot de passe incorrect.";
        if (!data.user?.email_confirmed_at) {
          await db.auth.signOut({ scope: "local" });
          return "Confirme ton adresse e-mail.";
        }
      }
    }
  } else {
    const result = z
      .object({
        mode: z.literal("login"),
        username: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_]{3,20}$/),
        password: z.string().regex(/^[0-9]{4}$/),
      })
      .safeParse(Object.fromEntries(form));
    if (!result.success) return "Vérifie ton pseudo et ton code.";
    const message = await connectPin(
      db,
      result.data.username,
      result.data.password,
      false,
    );
    if (message) return message;
  }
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
    const user = await db.auth.getUser();
    if (!user.data.user?.email_confirmed_at) return null;
    const { data, error } = await db.rpc("social", { op, arg, extra });
    if (error) throw error;
    return data;
  } catch (e) {
    if (process.env.NODE_ENV === "development")
      console.warn("social", (e as Error).message);
    return null;
  }
}
