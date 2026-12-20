"use client";
import MailNotice from "./mail-notice";
import { useEffect, useState } from "react";
import { LockKeyhole, Mail } from "lucide-react";
import { recover } from "./recover";

export default function Recovery({ code }: { code?: string }) {
  const [hash, setHash] = useState("");
  useEffect(() => {
    function reopen() {
      if (new URLSearchParams(location.hash.slice(1)).has("token")) location.reload();
    }
    window.addEventListener("hashchange", reopen);
    return () => window.removeEventListener("hashchange", reopen);
  }, []);
  useEffect(() => {
    const token = new URLSearchParams(location.hash.slice(1)).get("token");
    if (token) setHash(token);
    if (token || code) history.replaceState(history.state, "", "/?reset=1");
  }, [code]);
  const changing = !!(hash || code);
  const [message, report] = useState("");
  const [email, setEmail] = useState("");
  const [busy, wait] = useState(false);
  const done = message === "changed" || message === "sent";
  if (message === "sent") return (
    <form className="recovery mail-panel">
      <MailNotice email={email} recovery />
      <a href="/">Retour à la connexion</a>
    </form>
  );
  return (
    <form method="post" className="recovery" onSubmit={async e => {
      e.preventDefault();
      if (busy || done) return;
      const data = new FormData(e.currentTarget);
      setEmail(String(data.get("email") || ""));
      wait(true);
      try {
        report(await recover(data));
      } catch {
        report("Connexion impossible. Réessaie dans un instant.");
      } finally {
        wait(false);
      }
    }}>
      <h1>{changing ? "Nouveau mot de passe" : "Mot de passe oublié ?"}</h1>
      {!done && (changing ? <>
        <input type="hidden" name={hash ? "hash" : "code"} value={hash || code} />
        {["password", "confirm"].map((name, i) => (
          <label key={name}><span>
            <LockKeyhole />
            <input type="password" name={name} required minLength={8} maxLength={128}
              autoComplete="new-password" aria-label={i ? "Confirmer le mot de passe" : "Nouveau mot de passe"}
              placeholder={i ? "Confirme le mot de passe" : "8 caractères minimum"} />
          </span></label>
        ))}
      </> : <>
        <p>Indique l’adresse e-mail de ton compte Lumo.</p>
        <label><span><Mail /><input type="email" autoComplete="email" required
          name="email" maxLength={254} aria-label="E-mail" placeholder="E-mail" /></span></label>
      </>)}
      {message && <div role="status">{message === "changed" ? "Mot de passe modifié. Tu peux te reconnecter." : message}</div>}
      {!done && <button className="primary" disabled={busy}>
        {busy ? "Un instant…" : changing ? "Enregistrer" : "Envoyer le lien"}
      </button>}
      {changing && message && !done && <a href="/?reset=1">Demander un nouveau lien</a>}
      <a href="/">Retour à la connexion</a>
    </form>
  );
}
