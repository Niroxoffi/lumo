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
  return data.user?.email ?? null;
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
  if (mode === "legacy") {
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
    if (local) {
      const message = await (await import("./local")).enter(email, password);
      if (message) return message;
    } else {
      if (!db) return "Service indisponible.";
      const { error } = await db.auth.signInWithPassword({ email, password });
      if (error)
        return error.code === "email_not_confirmed"
          ? "Confirme ton adresse e-mail."
          : "E-mail ou mot de passe incorrect.";
    }
  } else {
    const result = z
      .object({
        mode: z.enum(["signup", "login"]),
        username: z
          .string()
          .trim()
          .regex(/^[A-Za-z0-9_]{3,20}$/),
        password: z.string().regex(/^[0-9]{4}$/),
      })
      .safeParse(Object.fromEntries(form));
    if (!result.success)
      return "Vérifie ton pseudo et saisis exactement 4 chiffres.";
    if (mode === "signup" && result.data.password !== form.get("confirm"))
      return "Les deux codes sont différents.";
    const message = await connectPin(
      db,
      result.data.username,
      result.data.password,
      mode === "signup",
    );
    if (message) return message;
  }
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
