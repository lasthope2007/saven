# Production environment

PARTIALLY FIXED P0-01. lib/environment.ts validates hosting in next.config.ts and lib/db.ts. tests/environment.test.ts exercises synthetic configuration only. Production and preview provider checks are BLOCKED.

- Set SAVEN_ENV=production in the production release job and Vercel Production. Use preview in separately scoped Preview. Use independent branches, provider settings and randomly generated secrets. Hosted builds require both login providers. Vercel always uses hosted validation. For a local webpack build and start only, explicitly set SAVEN_ENV=local with loopback URLs. Ordinary development needs no flag.
- Set BETTER_AUTH_URL to the exact HTTPS origin without a trailing slash. Register that origin and the exact concatenation of BETTER_AUTH_URL and /api/auth/callback/google for the Google web client. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in the provider environment. Verify the returned account and origin in a controlled staging journey.
- Set a dedicated high-entropy BETTER_AUTH_SECRET (32 characters minimum). Uniqueness across environments is an operator check. Keep all secrets server-side. Configure RESEND_API_KEY and EMAIL_FROM for a verified sender domain. Test confirmation and recovery with designated test recipients after authorization.
- Set DATABASE_URL to the pooled TLS Neon URL, DIRECT_URL to the direct TLS URL for the same branch, schema and database. Unset SAVEN_QA, ALLOW_LOCAL_SEED and LOCAL_MAIL.
- After migrations and email verification, set SUPER_ADMIN_EMAIL for a trusted one-time npm run bootstrap invocation only. Check the bootstrap activity, sign in again, verify Studio, and unset it. The timestamped event prevents accidental re-promotion after demotion. Keep a second verified protected administrator available for recovery. A sole-admin lockout needs owner-approved recovery and an audit record.

See [Google OAuth](https://better-auth.com/docs/authentication/google) and [Vercel scopes](https://vercel.com/docs/environment-variables).
