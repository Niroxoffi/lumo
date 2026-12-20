"use client";
import { useEffect, useState } from "react";
import "./update.css";

export default function UpdateNotice({ current }: { current: string }) {
  const [available, setAvailable] = useState("");
  useEffect(() => {
    let pending = false;
    const controller = new AbortController();
    async function check() {
      if (document.hidden || pending || !navigator.onLine) return;
      pending = true;
      try {
        const response = await fetch("/version", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const { version } = await response.json();
        if (typeof version !== "string" || !version) return;
        setAvailable(version === current ? "" : version);
      } catch {
        // Keep the current screen usable offline.
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(check, 120000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    window.addEventListener("online", check);
    void check();
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
      window.removeEventListener("online", check);
    };
  }, [current]);
  const [later, defer] = useState("");
  if (!available || later === available) return null;
  return (
    <aside className="update-notice" aria-label="Mise à jour de Lumo">
      <strong role="status">Une nouvelle version de Lumo est disponible.</strong>
      <div>
        <button onClick={() => {
          defer(available);
        }}>Plus tard</button>
        <button onClick={() => window.location.reload()}>Mettre à jour</button>
      </div>
    </aside>
  );
}
