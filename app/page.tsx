import { cookies } from "next/headers";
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
  searchParams: Promise<{ pin?: string; reset?: string; verify?: string; code?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const verify = params.verify === "1";
  const recovery = !verify && (params.reset === "1" || (typeof params.code === "string" &&
    (await cookies()).getAll().some(c => c.name.startsWith("lumo-recovery-code-verifier"))));
  const email = verify || recovery ? null : await identity();
  if (email) return <Dashboard email={email} key={email} />;
  preload("/login/poster.webp", { as: "image" });
  return (
    <main className="access">
      <section aria-label="lumo">
        {local || (url && key) ? (
          <Form verify={verify || (!recovery && typeof params.code === "string")} pin={params.pin === "1"} recovery={recovery} code={params.code} />
        ) : (
          <div role="status">Connexion indisponible. Réessaie plus tard.</div>
        )}
      </section>
    </main>
  );
}
