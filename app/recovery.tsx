"use client";
import { useState } from "react";
import { LockKeyhole, Mail } from "lucide-react";
import { recover } from "./recover";

export default function Recovery({ code }: { code?: string }) {
  const [message, report] = useState("");
  const [busy, wait] = useState(false);
  const done = message === "changed" || message === "sent";
  return (
    <form method="post" className="recovery" onSubmit={async e => {
      e.preventDefault();
      if (busy || done) return;
      const data = new FormData(e.currentTarget);
      wait(true);
      try {
        report(await recover(data));
      } catch {
        report("Connexion impossible. Réessaie dans un instant.");
      } finally {
        wait(false);
      }
    }}>
      <h1>{code ? "Nouveau mot de passe" : "Mot de passe oublié ?"}</h1>
      {!done && (code ? <>
        <input type="hidden" name="code" value={code} />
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
      {message && <div role="status">{message === "sent"
        ? "Si un compte existe, tu recevras un lien. Ouvre-le dans ce même navigateur. Pense à vérifier les indésirables."
        : message === "changed" ? "Mot de passe modifié. Tu peux te reconnecter." : message}</div>}
      {!done && <button className="primary" disabled={busy}>
        {busy ? "Un instant…" : code ? "Enregistrer" : "Envoyer le lien"}
      </button>}
      {code && message && !done && <a href="/?reset=1">Demander un nouveau lien</a>}
      <a href="/">Retour à la connexion</a>
    </form>
  );
}
