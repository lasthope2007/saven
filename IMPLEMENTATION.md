# SAVEN implementation audit

This audit follows the original 35-section brief. The resumed checkout had 70 untracked files and three modified configuration files. The review included all of them and the nine other committed files. Git checkpoint `bada3bd` preserves the implementation as found. The subsequent work keeps the Next.js App Router, TypeScript, Tailwind, Prisma, PostgreSQL, Better Auth and Persian RTL design.

## Feature coverage

| Brief | Implemented | Limits or required configuration |
| --- | --- | --- |
| 1–5 · Foundation, identity and navigation | Persian-first RTL interface, local variable font, responsive navigation, theme selector, focus and motion preferences, supplied equipment artwork, whale branding and icon. | The whale is a vector adaptation from the provided brand sheet. No separate favicon file was supplied. |
| 6 · Home | Search, category shortcuts, picks, suggested comparisons, curated PCs, recent price movements, guides, moderated community links and footer. | Suggested comparisons are same-category pairs. They do not claim popularity without usage evidence. A real catalog starts empty. |
| 7 · Products | Extensible parent categories, brands, structured field definitions, category-driven inputs, status, image gallery, SEO, price, filters, sorting, pagination, detail and similar items. | Use `npm run categories` for production starter definitions. Enter real data in Studio. |
| 8 · Pricing | Exact manual USD and FX values, atomic batch changes, request-level deduplication, immutable historical conversion inputs, timestamped audit records, five chart periods, extrema, percent change and paged records. | An administrator sets the first exchange rate. A trend needs at least two actual records in the window. |
| 9 · Compare | Two to four published items in a compatible category, difference-first fields, prices in both currencies, minimum-price indicator, editorial strengths and weaknesses where available, alternatives, private saves, share and print. | Missing values stay unknown. Mobile uses labeled two-column groups. |
| 10–11 · PC decisions | Fourteen component slots, six profiles, socket, chipset, memory, size, storage, cooling and power checks. Live totals, alternative components, saved and shareable builds, and a curated gallery with structured editorial notes. | Estimates use entered specifications. Studio requires a source for a performance note. No fabricated benchmark or general guarantee of compatibility. |
| 12 · Community | Verified members submit, update and remove systems. The submission returns to review on edits. Photo visibility follows moderation. External contact, optional price and broad location, user reports, feedback, approval, rejection, changes and archival. | External contact only. SAVEN has no transactions, internal messaging or payments. |
| 13–15 · Recommendations and content | Studio picks for products or builds, budget, audience, reason, limitations, alternatives, review dates, Markdown articles, author, tags, related content, and rule-based budget matching. | Advisor results depend on the saved usage labels, specifications, available prices and editorial information. |
| 16–19 · Accounts | Email registration and verification, password recovery, session revocation, optional Google OAuth, verified administrator bootstrap and protected dashboard. | Test mail uses a private file. Real Google and Resend delivery need provider configuration and live verification. |
| 20 · Studio | Live statistics, product, brand, category, build, article, pick, pricing, moderation, user and setting forms, role checks, session revocation on role changes, event history and CSV price preview, validation, import and export. | The CSV format applies to prices. Brand and category definitions are administered individually. |
| 21–22 · Search and data | Grouped suggestions and results spanning six entity types. Two relational migrations, indexes, foreign keys and transaction boundaries. | Product attributes use category-validated string values. |
| 23–27 · Safeguards and quality | Session checks, server permissions, protected image retrieval, size and pixel limits, WebP re-encoding, request throttles, security headers, metadata, sitemap, robots, breadcrumbs, demo labeling, loading, validation and fallback pages. | Plan a staging load test and production accessibility review. The planner and some editor options load all eligible items. |
| 28–30 · Tests and workflow | Unit, integration and Chrome journeys, strict type checking, linting, and separate business, UI, route and database modules. | Test databases are isolated from the preview. See the commands in README. |
| 31–35 · Release | Environment template, deployment instructions, setup, administrator instructions and local validation. | Hosting, real catalog content, production credentials and live-provider checks remain separate launch tasks. |

## Verification record

Checks ran locally with Node 24, PostgreSQL 18 and Chrome. The preview schema and the isolated test schemas are distinct.

| Check | Observed result |
| --- | --- |
| Build and static checks | TypeScript, ESLint and the production Next.js build passed. |
| Production smoke test | HTTP 200 for the home, catalog, comparison, builder, price, login and article checks. Inspected the homepage at 390, 830 and 1440 pixels. No horizontal document overflow, broken image requests or browser exceptions were observed in the final checks. |
| Schema | Prisma validation passed. The checked-in migrations and the database match. An initial discrepancy in the specification index was reconciled in the schema. |
| Unit | Eight checks passed for category defaults, exact money arithmetic, CSV validation, category fields, missing compatibility data, selection rules, role permissions and recommendations. |
| Pricing integration | Concurrent requests with the same ID produced one change. Unknown products in a batch prevented all writes. Previous conversions stayed unchanged. The period query and hourly limit tests passed. |
| Fresh install | Both migrations applied to a new empty schema. Two category initializations produced no duplicates, products or rates. Bootstrapping rejected an unverified fixture, promoted a verified one once and could not restore its privileges after demotion. |
| Visitor journey | Search, product detail, comparison, difference filtering, CPU and motherboard selection, mobile width checks on ten routes, catalog filters, Advisor, grouped suggestions and unauthenticated Studio access passed. |
| Account and Studio journey | Registration, local verification, sign-in, recovery, session revocation, saving a product, comparison and PC, two-photo listing, moderation, role boundaries, FX, snapshots, draft creation, publication, CSV preview and update, archival and Studio navigation passed. |

The two Chrome journeys passed in separate runs after resolving an early form submission and refining the category selector in the test. No live OAuth, hosted email, production Neon or Vercel operation was exercised. The default checkout contains no working provider credentials.

## Operational handoff

- [README](README.md) covers setup, configuration, price rounding, comparison and compatibility rules, tests and deployment.
- [Environment template](.env.example) contains names only. Keep local mail and demo seeding disabled in production.
- [Artwork record](ARTWORK.md) lists the source assets and the generation prompt.
- [Database migrations](prisma/migrations) are forward changes. Do not reset an existing installation to apply them.
- [Browser tests](tests/journey.spec.ts) use an isolated local schema. They create sample accounts, listings and products and change test prices.
