import { readFile } from "node:fs/promises";

const template = name => readFile(new URL(name + ".html", import.meta.url), "utf8");
const changes = {
  mailer_autoconfirm: false,
  mailer_subjects_confirmation: "Lumo — Confirme ton adresse e-mail",
  mailer_templates_confirmation_content: await template("confirmation"),
  mailer_subjects_recovery: "Lumo — Réinitialise ton mot de passe",
  mailer_templates_recovery_content: await template("recovery"),
};
for (const body of [changes.mailer_templates_confirmation_content, changes.mailer_templates_recovery_content]) {
  if (!body.includes("{{ .ConfirmationURL }}")) throw new Error("Lien de confirmation manquant");
}
if (!process.argv.includes("--apply")) {
  console.log("Modèles valides. Aucun réglage modifié.");
  process.exit(0);
}
const { SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_REF: ref } = process.env;
if (!token || !/^[a-z0-9]{20}$/.test(ref || "")) throw new Error("Renseigne SUPABASE_ACCESS_TOKEN et SUPABASE_PROJECT_REF dans ton environnement.");
async function api(path, body) {
  const response = await fetch("https://api.supabase.com/v1/projects/" + ref + path, {
    method: body ? "PATCH" : "GET",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    redirect: "error",
  });
  if (!response.ok) throw new Error("Erreur Supabase " + response.status);
  return response.json();
}
const path = "/config/auth";
const current = await api(path);
if (new URL(current.site_url).origin !== "https://lumo-theta-one.vercel.app")
  throw new Error("Vérifie le projet et la Site URL de Lumo avant application.");
if (current.smtp_host) changes.smtp_sender_name = "Lumo";
else console.warn("Configure un serveur SMTP personnalisé pour afficher Lumo comme expéditeur.");
await api(path, changes);
const saved = await api(path);
for (const [field, value] of Object.entries(changes)) {
  if (saved[field] !== value) throw new Error("Réglage à vérifier dans Supabase : " + field);
}
console.log("Confirmation obligatoire et modèles Lumo vérifiés.");
