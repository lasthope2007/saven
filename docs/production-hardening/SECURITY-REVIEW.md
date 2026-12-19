# Defensive security review

PARTIALLY FIXED P1-01–03. Reviewed lib/auth.ts, lib/studio.ts, lib/actions.ts, lib/write-limit.ts, app/studio/export, app/api/search and tests/journey.spec.ts.

| Principal | Permitted scope |
| --- | --- |
| Visitor | Public pages and approved listings |
| Verified active member | Own saves, own listings, reports and account |
| Moderator | Member scope plus moderation and reports |
| Super Admin | Studio, pricing, settings and export. Cannot change own role via Studio |

Better Auth checks the database session. The application reloads current verification, suspension and role. A reset revokes sessions. Role and suspension changes revoke sessions in the activity transaction. Studio rechecks privileges before writes. Sessions renew on daily activity with a seven-day rolling expiry. User management, settings, price and CSV writes require a session created within thirty minutes. A stale session requires signing out and in again.

Hosted cookies require HTTPS. Provider and cookie behavior, actual origin enforcement, proxy handling and sign-out across real devices remain BLOCKED pending authorized staging checks. Review the existing CSP in report-only mode before tightening script directives to accommodate theme startup and Next hydration.

Better Auth uses database counters. On Vercel the client address comes from the [platform header](https://vercel.com/docs/headers/request-headers) according to [Better Auth guidance](https://better-auth.com/docs/concepts/rate-limit). Other hosts share a fallback quota until explicitly configured. Search suggestions use a shared database window of 90 requests a minute per keyed address bucket. Hash bucket collisions and shared networks can combine traffic. Monitor rejections and configure upstream traffic policies before launch.

MFA is NOT active. Better Auth supports a second-factor plugin. Enabling it requires an enrollment, recovery and schema rollout, plus explicit handling for Google sign-in and existing administrators. Require provider-side MFA and verify enforcement across every privileged login route before signoff. Recovery needs an independent verified administrator and an audited operator procedure. Do not treat a fresh session as a second factor.

This is a functional control review. No penetration test or hosted security certification was performed.
