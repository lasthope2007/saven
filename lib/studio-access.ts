export function allowStudioRequest(req: Request, site: string) {
  const { pathname } = new URL(req.url);
  return (
    req.method === "POST" &&
    req.headers.get("origin") === site &&
    req.headers.get("content-type")?.split(";")[0].trim() ===
      "application/json" &&
    (pathname === "/api/auth/sign-in/email" ||
      pathname === "/api/auth/sign-out")
  );
}
