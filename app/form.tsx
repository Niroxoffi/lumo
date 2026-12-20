"use client";
import { useState } from "react";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  UserRound,
  ArrowRight,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { authenticate } from "./auth";
export default function Form() {
  const [signup, toggle] = useState(false),
    [show, reveal] = useState(false),
    [message, report] = useState(""),
    [busy, wait] = useState(false);
  const [legacy, setLegacy] = useState(false);
  const reduced = useReducedMotion();
  return (
    <motion.form
      key={String(signup) + String(legacy)}
      initial={!signup || reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const data = new FormData(e.currentTarget);
        report("");
        wait(true);
        try {
          report(await authenticate(data));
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
        value={legacy ? "legacy" : signup ? "signup" : "login"}
      />
      {!legacy && (
        <label>
          Pseudo
          <span>
            <UserRound />
            <input
              required
              name="username"
              autoComplete="username"
              pattern="[A-Za-z0-9_]{3,20}"
              title="3 à 20 lettres sans accent, chiffres ou _"
              placeholder="Ton pseudo"
            />
          </span>
          <small>3 à 20 lettres sans accent, chiffres ou _</small>
        </label>
      )}
      {legacy && (
        <label>
          E-mail
          <span>
            <Mail />
            <input
              required
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              placeholder="toi@exemple.fr"
            />
          </span>
        </label>
      )}
      <label htmlFor="password">
        {legacy ? "Mot de passe" : "Code personnel à 4 chiffres"}
      </label>
      <span>
        <LockKeyhole />
        <input
          id="password"
          name="password"
          required
          type={show ? "text" : "password"}
          minLength={legacy ? 1 : 4}
          inputMode={legacy ? undefined : "numeric"}
          pattern={legacy ? undefined : "[0-9]{4}"}
          maxLength={legacy ? 128 : 4}
          className={legacy ? "" : "pin"}
          autoComplete={signup ? "new-password" : "current-password"}
          placeholder={legacy ? "••••••••" : "••••"}
        />
        <button
          type="button"
          aria-label={
            (show ? "Masquer" : "Afficher") +
            (legacy ? " le mot de passe" : " le code")
          }
          onClick={() => reveal(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </span>
      {signup && (
        <>
          <label>
            Confirme ton code
            <span>
              <LockKeyhole />
              <input
                className="pin"
                type={show ? "text" : "password"}
                name="confirm"
                required
                inputMode="numeric"
                pattern="[0-9]{4}"
                maxLength={4}
                autoComplete="new-password"
                placeholder="••••"
              />
            </span>
          </label>
          <small>
            Garde ce code pour toi. Il ne peut pas être récupéré par e-mail.
          </small>
        </>
      )}
      <p role="status">{message}</p>
      <button disabled={busy} className="primary">
        {busy ? "Un instant…" : signup ? "Créer mon compte" : "Se connecter"}
        <ArrowRight />
      </button>
      <div className="text-center mt-3">
        {signup ? "Déjà inscrit ?" : "Pas encore de compte ?"}{" "}
        <button
          className="underline underline-offset-4 font-black min-h-11"
          type="button"
          disabled={busy}
          onClick={() => {
            setLegacy(false);
            toggle(!signup);
            report("");
            reveal(false);
          }}
        >
          {signup ? "Se connecter" : "Créer un compte"}
        </button>
      </div>
      {!signup && (
        <button
          className="block mx-auto min-h-11 underline underline-offset-4"
          disabled={busy}
          type="button"
          onClick={() => {
            setLegacy(!legacy);
            report("");
            reveal(false);
          }}
        >
          {legacy ? "Connexion par code" : "Ancien compte par e-mail"}
        </button>
      )}
    </motion.form>
  );
}
