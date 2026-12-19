# Phase record

## 1 · Record atomic price receipts including unchanged operations

FIXED P0-04. Activity binds actor, action and canonical amounts for every request. Replays with conflicting values or unprovable legacy targets stop. No snapshot for unchanged prices. PostgreSQL passed concurrent repeats, delayed retries after a second administrator, conflicting IDs and injected interruption after two snapshot writes with complete rollback.

Files include lib/pricing.ts, tests/pricing.integration.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 2 · Validate hosted origins and production dependencies

PARTIALLY FIXED P0-01. Nine tests passed including configuration rejection and origin checks. Deployment secret separation, Google consent and Resend delivery remain BLOCKED.

Files include .env.example, README.md, docs/production-hardening/PRODUCTION-ENVIRONMENT.md, lib/environment.ts, lib/db.ts, tests/environment.test.ts, next.config.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 3 · Separate local fixtures from hosted releases

FIXED local demo controls. Startup checks demo markers, products and activity. Shared publication predicates exclude demo records on hosted sites. Preview and local indexing are disabled. npm run release:check requires a real priced catalog and verified admin. VERIFIED local seeded rejection and fresh install with two migrations, category replay and one-time bootstrap. Hosted P0-02/03 remain BLOCKED.

Files include lib/db.ts, prisma/release.ts, instrumentation.ts, prisma/seed.ts, components/ui.tsx, app/layout.tsx, app/robots.ts, app/sitemap.ts, tests/install.integration.ts, tests/pricing.integration.ts, package.json. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 4 · Separate draft builds from complete Advisor systems

FIXED P1-05. Desktop requirements include processor, board, memory, case, power, storage and discrete or confirmed integrated graphics. Existing CPU templates may need the integrated field added in Studio. Curated builds can display unresolved checks. Advisor requires resolved checks and prices. New microphone slot brings the count to fourteen. Ten tests passed including re-evaluation after changes.

Files include lib/rules.ts, lib/categories.ts, lib/studio.ts, app/[section]/page.tsx, components/ui.tsx, components/planner.tsx, tests/core.test.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 5 · Restore full shared configurations with explicit warnings

FIXED P1-06. A bounded parser accepts 14 slugs up to 90 characters each. Missing, duplicate, malformed and incompatible inputs have visible warnings. Comparison metadata shares the same parser. Eleven tests passed.

Files include lib/sharing.ts, app/compare/page.tsx, components/planner-page.tsx, tests/sharing.test.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 6 · Keep price history tied to the requested product

FIXED P1-07. Unavailable products show history only. Archived names and records remain accessible only to verified active Super Admins. Empty, malformed, duplicate and unknown selections never default. Twelve tests passed.

Files include lib/history.ts, app/prices/page.tsx, components/ui.tsx, tests/history.test.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 7 · Enforce recent Studio sign-in and verify role lifecycle

PARTIALLY FIXED P1-01/03. Sensitive writes need recent authentication. Configured hosted cookies, Vercel address handling and shared search quotas. VERIFIED P1-02 local role matrix, PostgreSQL write controls and Chrome account journey with real Studio forms for a second account. MFA is not active. Hosted verification remains BLOCKED.

Files include lib/auth.ts, lib/studio.ts, lib/rules.ts, app/api/search/route.ts, tests/journey.spec.ts, tests/core.test.ts, lib/write-limit.ts, components/ui.tsx, docs/production-hardening/SECURITY-REVIEW.md. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 8 · Validate image formats and centralize media storage access

VERIFIED local P1-04 limits, resized WebP, decoded type matching and QA transaction rollback. Thirteen unit tests passed. Added pending-to-approved visitor checks for the combined Chrome run. Hosted multipart, retention policy and storage costs require operations review.

Files include lib/media.ts, app/media/[id]/route.ts, tests/media.test.ts, tests/pricing.integration.ts, tests/journey.spec.ts, docs/production-hardening/DATABASE-RELEASE.md. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 9 · Improve contrast and keyboard navigation across both themes

PARTIALLY FIXED accessibility. Fourteen tests passed. Chrome verified RTL, skip link, menu focus return, search keys, reduced transitions, invalid history and both themes at 390/830/1440. Calculated normal-text gradient endpoint and status contrast pass. Real assistive technology and manual device signoff remain outstanding.

Files include app/style.css, app/planner.css, components/search.tsx, tests/journey.spec.ts, tests/contrast.test.ts, components/header.tsx, app/layout.tsx. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 10 · Bound planner options and paginate public and Studio collections

PARTIALLY FIXED scale. On 16 published QA products, JSON serialization of planner database rows measured 7,892 bytes before projection vs 4,086 after. This is a field projection comparison, not latency or wire traffic. Planner offers 12 results per category plus explicit selections. Public collections page by 24, price selectors search 50 results, Studio lists page and retain current pick references. No personalized cache or speculative indexes. TypeScript, lint after correcting pagination state, 15 unit tests and Chrome visitor journey passed. Measure database execution plans, Advisor candidate scans, reference lists, FX history and connection headroom at deployment scale.

Files include app/[section]/page.tsx, app/api/search/route.ts, app/products/page.tsx, components/ui.tsx, app/studio/page.tsx, components/editors.tsx, app/prices/page.tsx, lib/catalog.ts, components/planner.tsx, components/planner-page.tsx, lib/pages.ts, tests/pages.test.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 11 · Rank budget matches and compare typed product specifications

FIXED P2-01/02 at code level. Budget, profile and essential text filter first. Within-category ranking uses a disclosed 65% relative specification and 35% remaining-budget heuristic. Optional double weight for one criterion. Unknowns are explicit and do not score. Decimal GB/TB and g/kg normalization, typed differences and min/max catalog matching tested. Very diverse fields above 500 distinct values request a text filter. Seventeen tests passed after correcting typed Set inference. QA queries returned a match for 16 GB and none for 9999.

Files include lib/metrics.ts, tests/metrics.test.ts, lib/rules.ts, components/planner.tsx, app/[section]/page.tsx, app/products/page.tsx, tests/journey.spec.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 12 · Curate homepage comparisons and generate page-specific metadata

FIXED P2-03. Studio validates the featured pair. Published build picks take precedence. Product and article social previews, structured data, pagination and sitemap filters updated. Nineteen tests, Prisma validation, schema comparison, fresh migration and installation, QA pricing and all three Chrome journeys passed. Combined npm build passed in the isolated copy. Public indexing and provider behavior remain BLOCKED.

Files include lib/discovery.ts, tests/discovery.test.ts, lib/studio.ts, app/studio/page.tsx, components/ui.tsx, app/products/page.tsx, app/[section]/page.tsx, app/products/[slug]/page.tsx, app/articles/[slug]/page.tsx, tests/journey.spec.ts, app/sitemap.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## Final verification

VERIFIED two complete single-worker Playwright runs. Extended tests/journey.spec.ts for revision requests, rejection, resubmission, reporting, resolution and archival. The final run passed all three journeys in 3.9 minutes. TypeScript, ESLint, all nineteen unit tests and diff checks passed. Reviewed the CI workflow and parsed its YAML locally. Remote CI execution remains BLOCKED.

VERIFIED eleven local production-mode requests and a PostgreSQL backup restored into a new QA database with matching aggregate checks. See TEST-RESULTS.md for details and limitations. No existing database was reset or deleted.
