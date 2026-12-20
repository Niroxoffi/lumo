"use client";
import Recovery from "./recovery";

import { useState } from "react";
import { Eye, EyeOff, Mail, LockKeyhole, UserRound } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Scene from "./scene";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle } from "lucide-react";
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
    [errors, shake] = useState(0);
  const router = useRouter();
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
        {recovery ? <Recovery code={code} /> : <AnimatePresence mode="wait" initial={false}>
          <motion.form method="post"
            key={signup ? "signup" : "signin"}
            exit={{
              opacity: 0,
              x: reduced ? 0 : -8,
              transition: { duration: 0.09 },
            }}
            initial={{ opacity: 0, x: reduced ? 0 : 8 }}
            animate={
              success
                ? { opacity: 0, y: reduced ? 0 : 450 }
                : errors && !reduced
                  ? { x: [0, -9, 8, -5, 4, 0] }
                  : { x: 0, opacity: 1 }
            }
            transition={{
              duration: 0.15,
              layout: { type: "spring", stiffness: 230, damping: 26 },
            }}
            onFocus={() => start(false)}
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || success) return;
              const data = new FormData(e.currentTarget);
              wait(true);
              report("");
              try {
                const response = await fetch("/session", {
                  method: "POST",
                  headers: { "x-lumo": "login" },
                  body: data,
                });
                if (!response.ok) throw Error();
                const { message } = await response.json();
                if (message) {
                  report(message);
                  document.dispatchEvent(
                    new CustomEvent("lumo-sound", {
                      detail: message.startsWith("Consulte")
                        ? "success"
                        : "error",
                    }),
                  );
                  if (!message.startsWith("Consulte")) shake((n) => n + 1);
                } else {
                  start(false);
                  finish(true);
                  document.dispatchEvent(
                    new CustomEvent("lumo-sound", { detail: "success" }),
                  );
                  setTimeout(() => router.refresh(), reduced ? 150 : 1100);
                }
              } catch {
                report("Serveur inaccessible. Réessaie dans un instant.");
              } finally {
                wait(false);
              }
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
            <div aria-live="polite">
              {message && (
                <motion.div
                  key={errors}
                  role="status"
                  initial={{ opacity: 0, y: reduced ? 0 : -6 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  {message}
                </motion.div>
              )}
            </div>
            <button className="primary" disabled={busy || success}>
              {busy ? (
                <LoaderCircle aria-label="Chargement" className="loader" />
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
                  shake(0);
                  toggle(!signup);
                  report("");
                  reveal(false);
                }}
              >
                {signup ? "Se connecter" : "Créer un compte"}
              </button>
            )}
          </motion.form>
        </AnimatePresence>}
      </div>
    </div>
  );
}
