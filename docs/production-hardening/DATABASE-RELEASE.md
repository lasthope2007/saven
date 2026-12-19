# Database release guide

P0-02 VERIFIED locally. Hosted checks BLOCKED. A clean QA schema accepted both SQL migrations under prisma/migrations. No production migration was executed. P0-04 uses the existing Activity key and target. No new schema is needed for receipts. Historical snapshots retain USD, the FX row, rounded Toman, timestamps and the originating event. lib/pricing.ts serializes changes and rejects conflicting or unprovable duplicate operations. Reconcile a legacy request manually before submitting a fresh operation.

## Controlled release sequence

1. Record a recoverable point and demonstrate restoration to an independent branch. Compare schema, representative counts, history and media. Record recovery time and have an operator approve the results before continuing.
2. Prepare separate Preview and Production settings per [environment checklist](PRODUCTION-ENVIRONMENT.md). Follow [Neon Prisma guidance](https://neon.com/docs/guides/prisma). Verify that the migration and runtime URLs resolve to the intended branch. Give migration rights only to the release process.
3. On the authorized target, use npx prisma validate, review migration status, apply npx prisma migrate deploy in the release job, then confirm npx prisma migrate status. Never reset an existing target.
4. Run npm run categories once. Replays preserve configured definitions. For existing CPU categories add integrated as an explicit yes/no integrated-graphics field if needed. Inspect the database and run the hosted preflight after content setup. Never use the demo script on this branch.
5. Restrict prelaunch access. Verify a designated administrator email, bootstrap and reauthenticate. Enter a verified rate, products, USD prices and editorial material. Confirm public visibility and snapshot history. Run npm run release:check. This is a read-only content and configuration check. It does not grant launch approval.
6. Benchmark representative catalog sizes, concurrent admin edits, FX snapshot duration and pool utilization with realistic deployment concurrency. Keep application and database regions close. Monitor query latency, rejected writes, storage, WAL and restoration costs. A failed migration needs an operator-reviewed forward fix. Keep the prior compatible application available.

## Media

lib/media.ts is the upload and transactional storage boundary. app/media/[id]/route.ts performs authorization before retrieving bytes. Track media count, total bytes and backup growth. Owner removals and confirmed replacements discard references in the same transaction. Archived records retain files. Agree retention periods for reports, session data, audit history, backups and media before launch. No automated production purge was run.

For future object storage, retain opaque IDs and the owner/publication checks. Write to private staging, commit metadata and an outbox together, then finalize asynchronously and reconcile orphaned objects. A remote deletion cannot be rolled back by Prisma. Keep the existing PostgreSQL backend until measurements justify migration.
