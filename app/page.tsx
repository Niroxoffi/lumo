import { local, url, key } from "./config";
import { connection } from "next/server";
import { identity } from "./auth";
import Form from "./form";
import Art from "./art";
import Dashboard from "./dashboard";
export default async function Page() {
  await connection();
  const email = await identity();
  if (email) return <Dashboard email={email} key={email} />;
  return (
    <main className="min-h-svh grid grid-cols-1 place-items-center">
      <div className="relative min-w-0 w-full max-w-[410px]">
        <Art />
        {local || (url && key) ? (
          <Form />
        ) : (
          <div role="status" className="glass text-center">
            <h1>Connexion indisponible</h1>Le service de comptes n’est pas
            encore connecté. Réessaie plus tard.
          </div>
        )}
      </div>
    </main>
  );
}
