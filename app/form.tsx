"use client";
import Recovery from "./recovery";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Mail, LockKeyhole, UserRound } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import Scene from "./scene";
import "./scene.css";
export default function Form({ pin, recovery, code }: { pin: boolean; recovery: boolean; code?: string }) {
  const [signup, toggle] = useState(false),
    [show, reveal] = useState(false),
    [message, report] = useState(""),
    [busy, wait] = useState(false);
  const prefers = useReducedMotion();
  const [ready, setReady] = useState(false);
  const reduced = ready && !!prefers;
  const [intro, start] = useState(false),
    [success, finish] = useState(false),
    [pendingEmail, confirm] = useState("");

  async function submit(data: FormData) {
    if (busy || success) return;
    wait(true);
    report("");
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch("/session", {
        method: "POST",
        headers: { "x-lumo": "login" },
        body: data,
        signal: controller.signal,
      });
      if (!response.ok) throw Error();
      const result = await response.json();
      if (result.confirmation === true) {
        confirm(String(data.get("email")));
        if (pendingEmail) report("Demande de renvoi prise en compte. Vérifie aussi tes indésirables.");
      } else if (result.authenticated === true && !pendingEmail) {
        finish(true);
        window.location.replace("/");
      } else {
        report(result.message || "Réponse inattendue. Réessaie dans un instant.");
        document.dispatchEvent(new CustomEvent("lumo-sound", {detail: "error"}));
      }
    } catch {
      report("Le serveur ne répond pas. Vérifie ta connexion et réessaie.");
    } finally {
      clearTimeout(timeout);
      wait(false);
    }
  }
  useEffect(() => {
    setReady(true);
    try {
      if (!sessionStorage.getItem("lumo-intro")) {
        sessionStorage.setItem("lumo-intro", "1");
        start(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      }
    } catch {}
  }, []);
  return (
    <div
      className={
        "entry " +
        (intro ? "intro " : "") +
        (signup ? "register " : "") +
        (success ? "won" : "")
      }
    >
      <Scene reduced={reduced} success={success} signup={signup} />
      <div className="panels">
        {recovery ? <Recovery code={code} /> : pendingEmail ? (
          <form className="recovery" method="post" onSubmit={e => {
            e.preventDefault();
            void submit(new FormData(e.currentTarget));
          }}>
            <h1>Confirme ton adresse</h1>
            <p>Consulte tes e-mails à <strong style={{overflowWrap:"anywhere"}}>{pendingEmail}</strong> et ouvre le lien de confirmation.</p>
            <p>Rien reçu ? Vérifie les indésirables. Si ton compte est déjà confirmé, connecte-toi.</p>
            <input type="hidden" name="mode" value="resend" />
            <input type="hidden" name="email" value={pendingEmail} />
            {message && <div role="status">{message}</div>}
            <button disabled={busy} className="primary">{busy ? "Renvoi en cours…" : "Renvoyer le lien"}</button>
            <button type="button" className="switch" disabled={busy} onClick={() => {
              confirm(""); report(""); toggle(false); reveal(false);
            }}>Se connecter</button>
            <a href="/?reset=1">Mot de passe oublié ?</a>
          </form>
        ) : (
          <form method="post" key={signup ? "signup" : "signin"}
            onFocus={() => start(false)}
            onSubmit={e => {
              e.preventDefault();
              void submit(new FormData(e.currentTarget));
            }}
          >
            <h1>{signup ? "Inscription" : "Connexion"}</h1>
            <input
              type="hidden"
              name="mode"
              value={pin ? "login" : signup ? "register" : "email"}
            />
            {(signup || pin) && (
              <label>
                <span>
                  <UserRound />
                  <input
                    aria-label="Pseudo"
                    placeholder="Pseudo"
                    required
                    name="username"
                    autoComplete={signup ? "nickname" : "username"}
                    pattern="[A-Za-z0-9_]{3,20}"
                    title="3 à 20 lettres, chiffres ou _"
                    maxLength={20}
                  />
                </span>
              </label>
            )}
            {!pin && (
              <label>
                <span>
                  <Mail />
                  <input
                    aria-label="E-mail"
                    placeholder="E-mail"
                    required
                    name="email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                  />
                </span>
              </label>
            )}
            <div className="secret">
              <label htmlFor="password" className="sr-only">
                {pin ? "Code" : "Mot de passe"}
              </label>
              <span>
                <LockKeyhole />
                <input
                  id="password"
                  name="password"
                  required
                  type={show ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  minLength={signup ? 8 : 1}
                  maxLength={pin ? 4 : 128}
                  pattern={pin ? "[0-9]{4}" : undefined}
                  inputMode={pin ? "numeric" : undefined}
                  placeholder={
                    pin
                      ? "Code à 4 chiffres"
                      : signup
                        ? "Mot de passe (8 car. min.)"
                        : "Mot de passe"
                  }
                />
                <button
                  type="button"
                  aria-label={
                    (show ? "Masquer" : "Afficher") +
                    (pin ? " le code" : " le mot de passe")
                  }
                  onClick={() => reveal(!show)}
                >
                  <motion.div
                    key={String(show)}
                    initial={{ opacity: 0, scale: reduced ? 1 : 0.7 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </motion.div>
                </button>
              </span>
            </div>
            {!signup && !pin && <a className="forgot" href="/?reset=1">Mot de passe oublié ?</a>}
            {message && <div role="alert">
              {message}
              {signup && message.includes("Mot de passe oublié") && (
                <a href="/?reset=1">Mot de passe oublié ?</a>
              )}
            </div>}
            <button className="primary" disabled={busy || success}>
              {busy ? (
                signup ? "Inscription en cours…" : "Connexion en cours…"
              ) : signup ? (
                "Créer un compte"
              ) : (
                "Se connecter"
              )}
            </button>
            {pin ? (
              <a href="/">Connexion par e-mail</a>
            ) : (
              <button
                className="switch"
                disabled={busy || success}
                type="button"
                onClick={() => {
                  start(false);

                  toggle(!signup);
                  report("");
                  reveal(false);
                }}
              >
                {signup ? "Se connecter" : "Créer un compte"}
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
