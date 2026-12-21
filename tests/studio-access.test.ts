import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { studioEnabled } from "../lib/environment";
import { allowStudioRequest } from "../lib/studio-access";

test("Studio is isolated from public accounts and preview deployments", () => {
  const config = {
    VERCEL: "1",
    VERCEL_ENV: "production",
    BETTER_AUTH_SECRET: randomBytes(48).toString("base64url"),
  };
  assert.ok(studioEnabled(config));
  assert.ok(!studioEnabled({ ...config, VERCEL_ENV: "preview" }));
  assert.ok(!studioEnabled({ ...config, BETTER_AUTH_SECRET: undefined }));
  assert.ok(!studioEnabled({ ...config, BETTER_AUTH_SECRET: "short" }));
  assert.ok(!studioEnabled({ ...config, VERCEL: undefined }));
});

test("Studio accepts only same-origin JSON sign-in and sign-out", () => {
  const site = "https://catalog.example.org";
  const allow = (
    path: string,
    origin = site,
    method = "POST",
    type = "application/json",
  ) =>
    allowStudioRequest(
      new Request(site + "/api/auth/" + path, {
        method,
        headers: { origin, "content-type": type },
      }),
      site,
    );
  assert.ok(allow("sign-in/email"));
  assert.ok(allow("sign-out"));
  for (const path of [
    "sign-up/email",
    "request-password-reset",
    "sign-in/social",
    "get-session",
    "change-email",
    "sign-in/email/",
  ])
    assert.ok(!allow(path));
  assert.ok(!allow("sign-in/email", "https://other.example.org"));
  assert.ok(!allow("sign-in/email", site, "GET"));
  assert.ok(!allow("sign-out", site, "POST", "text/plain"));
});
