import { identity, logout } from "./auth";
import Form from "./form";
import Art from "./art";
export default async function Page() {
  const email = await identity();
  return (
    <main className="min-h-svh grid place-items-center">
      <div className="relative w-full max-w-[410px]">
        <Art />
        {email ? (
          <form action={logout} className="glass text-center">
            <h1>Session ouverte</h1>
            <p className="break-all my-5">{email}</p>
            <button className="primary">Se déconnecter</button>
          </form>
        ) : (
          <Form />
        )}
      </div>
    </main>
  );
}
