import { authenticate } from "../auth";
export async function POST(request: Request) {
  if (
    new URL(request.headers.get("origin") || "https://invalid.invalid").host !==
      request.headers.get("host") ||
    request.headers.get("x-lumo") !== "login"
  )
    return new Response(null, { status: 403 });
  const result = await authenticate(await request.formData());
  if (typeof result !== "string") return Response.json(result);
  return Response.json({ message: result, authenticated: result === "" });
}
