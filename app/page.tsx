import { identity } from "./auth";
import Form from "./form";
import Art from "./art";
import Dashboard from "./dashboard";
export default async function Page() {
  const email = await identity();
  if (email) return <Dashboard email={email} key={email} />;
  return (
    <main className="min-h-svh grid place-items-center">
      <div className="relative w-full max-w-[410px]">
        <Art />
        <Form />
      </div>
    </main>
  );
}
