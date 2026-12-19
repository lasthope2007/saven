# SAVEN release decision

**Hold public release.** Local code checks support a controlled staging review after the operator provides isolated hosting. This report makes no claim of verified hosted services.

Branch `codex/production-hardening` starts at `e4d837b` on `codex/saven-platform`. Application checkpoint `8ed4be9` includes phases 1 through 12. Later changes concern automated verification and documentation. Use `git log --oneline --reverse e4d837b..HEAD` for the complete chain including this report.

## Readiness

| Area | Assessment | Evidence and gate |
| --- | --- | --- |
| A. Code | VERIFIED locally | 19 unit tests, PostgreSQL transaction tests, fresh installation, TypeScript, ESLint, Chrome journeys, Prisma Client generation and the isolated production build. Review [test evidence](TEST-RESULTS.md) and repeat in CI. |
| B. Infrastructure | BLOCKED | Validate scoped secrets, hosted migrations, connection limits, real domain, TLS, cookie behavior, Google OAuth, Resend and hosted routes. |
| C. Operations | PARTIALLY FIXED | Local backup and restore matched. Verify provider recovery, failure alerts, privileged access including MFA, media retention, support content, accessibility and performance under representative load. |
| D. Public launch | BLOCKED | Require operator signoff, a reviewed production catalog with current manual FX and prices, release preflight, production-domain SEO and hosted journeys. |

## What changed

Price receipts include unchanged operations and reject conflicts. Draft PCs, publishable towers and fully checked recommendations use distinct criteria. Long links preserve all 14 components. Explicit unavailable price requests stay unavailable. Studio and public flows retain their Persian RTL design. User management now has browser coverage. The planner and Studio support bounded choices, and the Advisor explains its weights. Product and article metadata use the canonical origin. Demo and preview environments stay outside public indexing.

No schema rewrite, new package dependency, remote push, production deployment, DNS change, live email or production migration was performed. The local build copy and QA backup remain in ignored local storage. The original implementation and audit point remain available.

## Evidence and procedures

- [Baseline](BASELINE.md)
- [Implementation record](IMPLEMENTATION-LOG.md)
- [Security controls and limits](SECURITY-REVIEW.md)
- [Database procedures](DATABASE-RELEASE.md)
- [Production configuration](PRODUCTION-ENVIRONMENT.md)
- [Verification](TEST-RESULTS.md)
- [All audit findings and remaining gates](REMAINING-BLOCKERS.md)

## Changed files

63 files relative to e4d837b, including this report.

```text
.env.example
.github/workflows/verify.yml
README.md
app/[section]/page.tsx
app/api/search/route.ts
app/articles/[slug]/page.tsx
app/compare/page.tsx
app/layout.tsx
app/media/[id]/route.ts
app/planner.css
app/prices/page.tsx
app/products/[slug]/page.tsx
app/products/page.tsx
app/robots.ts
app/sitemap.ts
app/studio/page.tsx
app/style.css
components/editors.tsx
components/header.tsx
components/planner-page.tsx
components/planner.tsx
components/search.tsx
components/ui.tsx
docs/production-hardening/BASELINE.md
docs/production-hardening/DATABASE-RELEASE.md
docs/production-hardening/FINAL-RELEASE-REPORT.md
docs/production-hardening/IMPLEMENTATION-LOG.md
docs/production-hardening/PRODUCTION-ENVIRONMENT.md
docs/production-hardening/REMAINING-BLOCKERS.md
docs/production-hardening/SECURITY-REVIEW.md
docs/production-hardening/TEST-RESULTS.md
instrumentation.ts
lib/auth.ts
lib/catalog.ts
lib/categories.ts
lib/db.ts
lib/discovery.ts
lib/environment.ts
lib/history.ts
lib/media.ts
lib/metrics.ts
lib/pages.ts
lib/pricing.ts
lib/rules.ts
lib/sharing.ts
lib/studio.ts
lib/write-limit.ts
next.config.ts
package.json
prisma/release.ts
prisma/seed.ts
tests/contrast.test.ts
tests/core.test.ts
tests/discovery.test.ts
tests/environment.test.ts
tests/history.test.ts
tests/install.integration.ts
tests/journey.spec.ts
tests/media.test.ts
tests/metrics.test.ts
tests/pages.test.ts
tests/pricing.integration.ts
tests/sharing.test.ts
```
