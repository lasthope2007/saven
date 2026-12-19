# Local verification record

Scope covers the work after e4d837b on codex/production-hardening. No live providers, external test subjects, hosted database or hosted deployment were used.

| Gate | Result and evidence |
| --- | --- |
| Dependency install | NOT APPLICABLE. Matching installed dependencies were available. No dependency changes or npm ci needed locally. |
| TypeScript and ESLint | VERIFIED. npm run typecheck and npm run lint at baseline. After each change ran tsc --noEmit and eslint with local cache. Fixed a render-time pagination mutation and a Set type inference error before proceeding. |
| Unit | VERIFIED 19 tests across tests/*.test.ts using the project tsx runner. Includes canonical prices, CSV, permissions, compatibility, ranking, display units, share lengths, color thresholds, image validation, pagination, metadata and configuration. |
| PostgreSQL | VERIFIED PostgreSQL 18 local QA cluster. Both migrations applied. Prisma validate, migrate status and datasource-to-schema diff passed. No drift detected. |
| Fresh installation | VERIFIED tests/install.integration.ts in a distinct fresh install schema. Categories replayed without catalog seeding. Unverified bootstrap refused. Verified bootstrap succeeded once and a prior demotion was preserved. |
| Transactions | VERIFIED tests/pricing.integration.ts. Simultaneous FX retries, unchanged FX and USD retries after later changes, competing actors, conflicting payloads, unknown product, snapshot immutability, period chart, hourly quota and forced two-row rollback. Temporary QA media creation and removal inside a rolled-back transaction left no persisted media. |
| Chrome | VERIFIED 3 of 3 in two consecutive complete local Playwright runs (4.0 minutes, then 3.9 minutes with the extended moderation checks, one worker). RTL navigation, keyboard, both themes, reduced motion, 390/830/1440 layouts, invalid price links, Open Graph and demo controls. Visitor search, comparisons, builder, numeric filters, budget advice, mobile routes and Studio redirect. |
| Account and Studio | VERIFIED within the combined run. Local file verification and recovery, password reset revocation, saved items, pending photo visibility, requested changes, rejection, resubmission, approval, member reporting, resolution, archival, archived photo visibility, promotion, suspension, restoration, session removal, audit rows, homepage featured pair, FX, snapshots, charts, draft publication, CSV and archival. Primary fixture roles are set through Prisma. Changes to the secondary verified user run through Studio. Other Studio tab visits check navigation only. |
| Build | VERIFIED npm run build succeeded in the isolated source copy, including Prisma Client 6.19.3 generation and the Next.js 16.5.3 webpack build. A loopback production-mode process served 11 checks with HTTP 200. Pages returned RTL and noindex. Robots disallowed indexing and sitemap contained no public locations. There were zero destination stream errors in this smoke run. |
| Release check | VERIFIED npm run release:check rejected local mode. QA fixtures were rejected by the clean catalog guard. Positive hosted signoff BLOCKED. |
| Recovery | VERIFIED PostgreSQL custom-format backup of saven_qa into a new empty QA database. Counts matched for Product, Snapshot, Media, Activity, User and Listing. Snapshot Toman totals and media byte totals also matched in a 3.88 second local exercise. Hosted recovery remains BLOCKED. |
| CI | PARTIALLY FIXED .github/workflows/verify.yml parsed locally with js-yaml. Hosted execution requires an authorized remote workflow run. |

## Scope limits

The existing checkout had a locked Prisma engine DLL. The initial npm build failed at the replacement step even with approval. Direct Next compilation passed. For the final combined build the installed dependency tree was copied without the generated client into an ignored verification folder, along with the exact application source. The second lockfile produced a workspace-root inference warning. No lockfile was removed.

The development server logged destination-stream write errors during rapid navigation. No Playwright assertion failed in the final suite. These logs need separate correlation with real request completion and hosted monitoring. No claim of full screen-reader compliance, sustained load capacity, hosted security validation or live integrations is made.
