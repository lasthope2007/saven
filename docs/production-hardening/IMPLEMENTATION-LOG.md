# Phase record

## 1 · Record atomic price receipts including unchanged operations

FIXED P0-04. Activity binds actor, action and canonical amounts for every request. Replays with conflicting values or unprovable legacy targets stop. No snapshot for unchanged prices. PostgreSQL passed concurrent repeats, delayed retries after a second administrator, conflicting IDs and injected interruption after two snapshot writes with complete rollback.

Files include lib/pricing.ts, tests/pricing.integration.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.

## 2 · Validate hosted origins and production dependencies

PARTIALLY FIXED P0-01. Nine tests passed including configuration rejection and origin checks. Deployment secret separation, Google consent and Resend delivery remain BLOCKED.

Files include .env.example, README.md, docs/production-hardening/PRODUCTION-ENVIRONMENT.md, lib/environment.ts, lib/db.ts, tests/environment.test.ts, next.config.ts. TypeScript, ESLint and unit checks passed. Reviewed scope and whitespace.
