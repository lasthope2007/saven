# SAVEN · ساون

A Persian, RTL decision tool for consumer technology. Browse and filter a catalog, compare products, assemble a PC, explore recorded prices and publish editorial recommendations. Community listings are moderated and contact is external. There are no checkout or payment flows.

## Local development

Use Node.js 24, npm and an empty PostgreSQL database. The application reads environment variables on the server. Copy `.env.example` to `.env` and fill in the values below before starting it.

```sh
npm ci
npx prisma migrate deploy
npm run dev
```

Open [localhost](http://localhost:3000). On Windows with restricted script execution use npm.cmd and npx.cmd. To check a production build run `npm run build` then `npm start` after closing the development server. To develop new schema changes against a disposable database use `npx prisma migrate dev --name describe_change`. Commit the generated SQL and review it before deployment.

For an optional local catalog, set ALLOW_LOCAL_SEED=yes and run `npm run seed` once after migration. The seed requires loopback and an empty catalog. It creates 16 illustrative products, an example exchange rate, categories, editorial picks, one guide and a build. It creates no users or historical chart points. Demo installations are flagged and excluded from indexing. Use a separate, clean database for real data. Artwork provenance and the ImageGen prompt are in [ARTWORK.md](ARTWORK.md).

### Configuration

| Variable | Purpose |
| --- | --- |
| DATABASE_URL | Runtime PostgreSQL connection. Use a pooled Neon connection with TLS in production. |
| DIRECT_URL | Direct PostgreSQL URL for Prisma migrations. For local PostgreSQL both URLs can match. |
| BETTER_AUTH_URL | Exact origin, e.g. http://localhost:3000 locally or the canonical HTTPS origin on Vercel |
| BETTER_AUTH_SECRET | Independent secret per environment. Generate with `openssl rand -base64 32` and store in a secret manager. |
| GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | Pair for optional Google sign-in |
| RESEND_API_KEY, EMAIL_FROM | API key and verified sender address for registration, verification and reset |
| SUPER_ADMIN_EMAIL | Used only when running the one-time trusted bootstrap |
| LOCAL_MAIL | Optional yes in development on localhost only. Without Resend, the last verification or recovery link is written to the private ignored file .local/last-mail.json. Anyone with file access can use that link. Disable on shared systems. |
| ALLOW_LOCAL_SEED | Set to yes for the local seed command only |
| SAVEN_QA | Set to 1 only for the separate QA server and Playwright runner |

Never publish .env, .local, credentials, cookies or test results. No credentials are needed in the browser bundle.

## Authentication and first administrator

1. Configure [Better Auth](https://better-auth.com/docs/installation) using a strong secret and the deployment origin. For email login, verify a sending domain with [Resend](https://resend.com/docs/api-reference/emails/send-email), create a sending key and set the matching EMAIL_FROM. Test both verification and recovery emails. Password resets revoke existing sessions.
2. For [Google OAuth](https://better-auth.com/docs/authentication/google), create a Google web application. Register the exact origin followed by `/api/auth/callback/google` as a redirect URI for each environment. Use the same host when opening the site. Restart or redeploy after changing variables.
3. Register at /login and verify the intended administrator email. On a trusted machine configure the correct database and set SUPER_ADMIN_EMAIL to this verified address. Run `npm run bootstrap`. The process locks creation, checks verification and suspension, records a unique bootstrap event and revokes existing sessions. Re-running after success does nothing. Remove SUPER_ADMIN_EMAIL after use.
4. Sign in again and open /studio. Create categories and brands first, then products. Enter the manual exchange rate before assigning USD prices. Publish builds, articles and picks separately. Configure real contact information in settings.

USER can manage their own items and listings and report public listings. MODERATOR can review listings and resolve reports. SUPER_ADMIN controls the catalog, rates, content, settings and users. Session and role checks are server-side. Edits to public listings return them to review. Role changes revoke sessions. Privileged account changes require a different administrator.

## How it works

The App Router uses server components for database reads and client components for search suggestions, interactive planners, authentication and CSV preview. Prisma 6 and PostgreSQL keep catalog relationships, prices, selections, moderation, authorship and audit history. Tailwind, custom CSS and local Vazirmatn implement the interface. Images are size-checked and re-encoded as WebP through Sharp, stored in the database, and served through access-checked routes. Markdown renders without raw HTML.

- Monetary inputs are positive decimals with at most two fractional digits. USD × Toman per USD rounds to the nearest whole Toman with halves rounded up. Build totals sum displayed integer prices. PostgreSQL transactions use an advisory lock, an immutable exchange-rate row and a unique request ID. Rate events record every priced product in one INSERT SELECT. Product events only record changed prices. An unchanged value or replay creates no duplicates. Charts use stored historical amounts. No external market or exchange APIs are used.
- Price CSV uses UTF-8 with the exact header `slug,usd`, followed by one unique existing slug and positive price per row. Up to 500 records. Review the preview and confirm. Validation and the batch update run again on the server. Invalid rows abort the batch.
- Comparisons accept two to four published products in one category. They prioritize differences and represent absent values as unknown. Share URLs contain product slugs and the usage profile only. Saved sets reference the current products and prices.
- Category fields are a JSON object mapping stable keys to Persian labels. Product values are strings with a subset of those keys. An empty field is omitted. For example, a CPU category can define `{"socket":"سوکت","watts":"توان","usage":"کاربری"}`. The advisor filters by a comma-separated usage list matching the profiles in lib/rules.ts, a Toman budget and optional matching text. There are no simulated benchmarks.
- Builder category slugs are defined in lib/rules.ts. CPU uses socket, chipsets and watts. Board uses socket, chipset, memory, maxRam in GB, form and interfaces. RAM uses memory and capacity in GB. Case uses forms and clearance in mm. GPU uses length in mm and watts. SSD and HDD use interface. Cooler uses sockets and PSU uses watts. Lists use ASCII commas. Checks distinguish compatible, incompatible, potential issues and unknowns. Estimated load adds 80 W to CPU and selected GPU power, then recommends 30% headroom rounded up to 50 W. Verify actual connector count, peak draw, cooling and firmware with the manufacturers.

## Tests

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

For the integration journeys use Chrome, a separate local test schema and two terminals with the same environment. Set DATABASE_URL and DIRECT_URL to a **disposable local database with ?schema=saven_qa**, SAVEN_QA=1, BETTER_AUTH_URL=http://localhost:3117, LOCAL_MAIL=yes and ALLOW_LOCAL_SEED=yes. Leave Resend and Google credentials unset. Run `npx prisma migrate deploy`, then `npm run seed` once. Run `npx tsx tests/pricing.integration.ts` for the pricing transaction checks. Run `npm run dev -- --hostname 127.0.0.1 --port 3117` in one terminal and `npm run e2e` in the other. The tests create users, change privileges and prices and publish test listings. Never target a real deployment.

## Neon and Vercel

Create a clean [Neon database](https://neon.com/docs/guides/prisma) and keep preview branches separate. Use the pooled connection at runtime and the direct connection for migrations. Set production variables in the Vercel project. Keep test flags unset. Apply reviewed migrations with `npx prisma migrate deploy` in a trusted release job against the target database. Import the GitHub repository as a Next.js project with Node 24, npm ci and npm run build. Prisma Client generation is part of the [Vercel build](https://www.prisma.io/docs/orm/prisma-client/deployment/serverless/deploy-to-vercel). Connect the domain, verify BOTH origin and callback settings, deploy, test providers and bootstrap the first verified administrator. Do not seed production.

## Before launch

The local catalog is illustrative. Review all production content, the privacy and terms text and support information. Run provider, backup/restore, concurrency, accessibility and load checks against staging. The planner loads all eligible parts and the chart loads all points for its selected period. Studio lists and media storage suit a small initial catalog. Larger installations should add server-side selection search, pagination, chart aggregation, object storage and cleanup for unused uploads. Current listing uploads support one photograph per submission. Studio uses structured JSON for specifications and Markdown for article editing. Product cards support Toman or dual USD and Toman display.

