# Phase 0 · SAVEN baseline

Audited codex/saven-platform at e4d837b. All 91 tracked files were present and Git reported a clean tree. Created codex/production-hardening at the same point. No application edits in this phase.

Next.js App Router, React, strict TypeScript, Prisma 6, PostgreSQL, Better Auth, Sharp and Playwright are already installed. Reviewed package scripts, the installed Next guides, the prior audit, source and tests. Local Node 24.16.0.

## Checks before changes

- VERIFIED TypeScript, ESLint, eight unit tests, Prisma validation and direct Next production compilation with webpack.
- VERIFIED Both migrations, isolated local demo fixtures and the existing pricing integration test on a new PostgreSQL 18 QA cluster. The existing invalid batch test stops before writes. It does not simulate interruption.
- BLOCKED The combined npm build could not replace a Windows Prisma DLL even outside the sandbox. The installed client engine and dependency engine are byte-identical. Recheck generation and the combined build in an isolated output tree.
- Prior browser and installation checks are historical evidence only. Repeat at the final gate.

## Audit disposition at entry

- NOT STARTED P0-04. Unchanged requests exit before persist in lib/pricing.ts. Duplicate IDs are not compared to payloads.
- NOT STARTED P0-01 and P0-03. lib/db.ts permits localhost fallback and visibility is status-based. Demo checks in layout, sitemap and robots use row presence.
- VERIFIED Existing bootstrap verification, session revocation logic, pricing serialization, snapshot constraints, local seed guard and image decoding are present. Preserve these controls.
- NOT STARTED P1-05/06/07. lib/rules.ts permits partial selections, planner links go through a 512-character reader, and app/prices substitutes the first product.
- PARTIALLY FIXED P1-01–04. Existing role checks, database quotas and media transactions need workflow verification. Real cookie, proxy and provider configuration remain unverified.
- NOT STARTED P2-01–03, accessibility, SEO and scale. Price-only ranking, string specs, automatic comparison pairs, generic social metadata, low-contrast statuses and unbounded collections confirmed.
- BLOCKED Hosted P0-01/02/03, recovery, production content and launch signoff require external configuration or authorization. No external changes authorized.
