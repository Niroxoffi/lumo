"use client";
import { useEffect, useRef, useState } from "react";
import { Check, MailWarning, LoaderCircle } from "lucide-react";
import { verifyAddress } from "./verify-address";

export default function Verified({ code }: { code?: string }) {
  const started = useRef(false);
  const [state, setState] = useState<"loading" | "ok" | "invalid" | "offline">("loading");
  useEffect(() => {
    function reopen() {
      if (new URLSearchParams(location.hash.slice(1)).has("token")) location.reload();
    }
    window.addEventListener("hashchange", reopen);
    return () => window.removeEventListener("hashchange", reopen);
  }, []);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const hash = new URLSearchParams(location.hash.slice(1)).get("token");
    history.replaceState(history.state, "", "/?verify=1");
    if (!hash && !code) { setState("invalid"); return; }
    verifyAddress(hash || "", code || "").then(setState).catch(() => setState("offline"));
  }, [code]);
  const loading = state === "loading", ok = state === "ok";
  return (
    <div className="verified-card" aria-live="polite">
      <div className="mail-badge" aria-hidden="true">
        {loading ? <LoaderCircle className="loader" /> : ok ? <Check /> : <MailWarning />}
      </div>
      <div className="mail-caption">Vérification du compte</div>
      <h1>{loading ? "Vérification en cours…" : ok ? "Adresse vérifiée !" : state === "offline" ? "Connexion interrompue" : "Lien expiré ou déjà utilisé"}</h1>
      <p>{loading ? "Un instant, nous vérifions ton adresse." : ok
        ? "Bienvenue sur Lumo ! Connecte-toi pour créer ton avatar et retrouver tes amis."
        : state === "offline" ? "Vérifie ta connexion et rouvre le lien de ton e-mail."
        : "Essaie de te connecter. Si ton adresse doit encore être confirmée, tu pourras demander un nouveau lien."}</p>
      {!loading && <a className="primary" href="/">Se connecter</a>}
    </div>
  );
}
