import { auth, studioOnly } from "@/lib/auth";
import { catalogOnly, site } from "@/lib/db";
import { allowStudioRequest } from "@/lib/studio-access";
export function GET(req: Request) {
  if (catalogOnly) return new Response(null, { status: 404 });
  return auth().handler(req);
}
export async function POST(req: Request) {
  if (!catalogOnly) return auth().handler(req);
  if (!studioOnly || !allowStudioRequest(req, site))
    return new Response(null, { status: 404 });
  const result = await auth().handler(req);
  // Only the HttpOnly cookie is needed. Never return the session token to JS.
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  for (const cookie of result.headers.getSetCookie())
    headers.append("Set-Cookie", cookie);
  const retry = result.headers.get("retry-after");
  if (retry) headers.set("retry-after", retry);
  return Response.json(
    { success: result.ok },
    { status: result.status, headers },
  );
}
