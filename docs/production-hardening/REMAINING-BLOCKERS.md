# Release decisions and unresolved work

**Public launch on hold.** Values and access to external systems were outside this mission. No live deployment, production data changes, provider messages or remote Git operations occurred.

| Audit item | Status | Evidence and next decision |
| --- | --- | --- |
| P0-01 configuration | PARTIALLY FIXED | lib/environment.ts and tests/environment.test.ts enforce declared settings. The operator must verify dedicated secrets, DNS origin, Google callback, real verification and recovery on staging. |
| P0-02 initialization | BLOCKED | Local fresh installation verified by tests/install.integration.ts. Confirm Neon branch separation, pooled runtime connections, migration status, capacity, backup point and restore rehearsal. |
| P0-03 demo separation | PARTIALLY FIXED | instrumentation.ts, lib/db.ts, prisma/seed.ts and prisma/release.ts reject mixed data and limit indexing. Actual catalog, editorial copy, photography rights, manual prices, contact, terms and privacy signoff remain with the content owner. |
| P0-04 consistency | FIXED | lib/pricing.ts and tests/pricing.integration.ts verify no-op receipts, conflicts, concurrency and atomic rollback. |
| P1-01 privileged sessions | PARTIALLY FIXED | lib/auth.ts and lib/studio.ts require recent sessions. MFA remains inactive. Verify every privileged login path, cookie attributes, session expiry, recovery and hosted sign-out. |
| P1-02 roles | VERIFIED | Local tests/core.test.ts and tests/journey.spec.ts cover the role matrix, Studio role changes and session revocation. Repeat in staging. |
| P1-03 traffic | PARTIALLY FIXED | lib/write-limit.ts, lib/auth.ts and app/api/search/route.ts implement shared quotas. Validate Vercel forwarding and real traffic volume. Calibrate upstream controls and monitor errors. |
| P1-04 media | PARTIALLY FIXED | lib/media.ts, app/media/[id]/route.ts, tests/media.test.ts and QA rollback checks. Verify hosted request sizes and establish retention targets. |
| P1-05 complete builds | FIXED | lib/rules.ts and tests/core.test.ts separate partial saves from publication and Advisor. Editorial reviewers must confirm the physical requirements omitted by the available data. |
| P1-06 sharing | FIXED | lib/sharing.ts and tests/sharing.test.ts cover full, partial and invalid links. |
| P1-07 history | FIXED | app/prices/page.tsx and tests/history.test.ts distinguish absent and invalid product choices. |
| P2-01 Advisor | FIXED | lib/metrics.ts and tests/metrics.test.ts implement explainable category ranking. Calibrate weights against real catalog and editorial feedback. |
| P2-02 comparison | FIXED | Numeric normalization, known-value differences, explicit unknowns and category min/max filters in components/planner.tsx and app/products/page.tsx. Unrecognized units stay textual. |
| P2-03 discovery | FIXED | lib/discovery.ts and components/ui.tsx prefer configured comparison and build picks. No popularity estimates. |
| Section 7 scale | PARTIALLY FIXED | app/[section]/page.tsx, components/planner-page.tsx and components/editors.tsx narrow data and paginate. Measure under load before a large import. Global brand/category choices, Advisor candidates and FX impact lists remain scaling considerations. |
| Section 8 accessibility | PARTIALLY FIXED | app/style.css, app/planner.css, tests/contrast.test.ts and Playwright. Verify a Persian screen reader, actual devices, zoom, error recovery and Studio forms manually. |
| Section 8 SEO | PARTIALLY FIXED | Product and article metadata, paged canonical URLs, robots and sitemap controls implemented. Validate public DNS, generated URLs, structured data and crawls with reviewed real content. |
| Sections 9–10 deployment and QA | BLOCKED | Local gates are listed in TEST-RESULTS.md. Vercel runtime, hosted browser tests, CI execution, operational monitoring and recovery signoff remain outstanding. |

## Additional operating decisions

- The database remains the media store. Object storage is NOT APPLICABLE to this release without storage measurements and a migration plan.
- Automated usage-based popularity is NOT APPLICABLE without reliable usage data.
- Wider non-price CSV import is NOT STARTED. The current workflow is for validated prices. Catalog records use Studio.
- VERIFIED the local moderation journey through requested edits, rejection, resubmission, approval, reporting, resolution and archival. Hosted verification and policy signoff remain outstanding.
- Avoid pooling credentials across environments. Run the [database procedure](DATABASE-RELEASE.md) and [provider checklist](PRODUCTION-ENVIRONMENT.md) with authorization before considering launch.
