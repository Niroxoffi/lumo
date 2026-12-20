import { local, url, key } from "./config";
import { connection } from "next/server";
import { identity } from "./auth";
import { preload } from "react-dom";
import Form from "./form";
import Dashboard from "./dashboard";
import "./access.css";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pin?: string }>;
}) {
  await connection();
  const email = await identity();
  if (email) return <Dashboard email={email} key={email} />;
  preload("/login/poster.webp", { as: "image" });
  return (
    <main className="access">
      <section aria-label="lumo">
        {local || (url && key) ? (
          <Form pin={(await searchParams).pin === "1"} />
        ) : (
          <div role="status">Connexion indisponible. Réessaie plus tard.</div>
        )}
      </section>
    </main>
  );
}
