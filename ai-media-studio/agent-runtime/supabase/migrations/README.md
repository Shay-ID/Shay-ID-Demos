# Supabase migrations

## Daily quota guard

Before deploying the Cloudflare Worker revision that calls `reserve_daily_service_quota`, apply:

`20261228_service_quota_ledger.sql`

In Supabase:
1. Open the ExempliQ project.
2. Open **SQL Editor**.
3. Create a new query.
4. Paste the full contents of `20261228_service_quota_ledger.sql`.
5. Run it once and confirm it completes successfully.

The Worker fails closed if this ledger or its RPC is unavailable. It will pause queued work until the next UTC day rather than call a metered AI service without a quota reservation.

## App-level safety ceilings

- Cloudflare Workers AI: 2,000 reserved Neurons/day for this application, shared by text and image inference.
- Google Trends RSS: 4 feed requests/day (one per configured market).
- arXiv API: 3 feed requests/day (one per configured research category).
- Supabase Storage writes: 50 MiB/day and 500 MiB/month of newly generated assets.
- Quota reservations are atomic in Postgres, so overlapping Worker invocations cannot reserve past the app's configured ceiling.
- A provider quota/rate-limit response pauses the current job until the next UTC day.
- Partially generated scene images are checkpointed, so a resumed job reuses completed images instead of spending more inference/storage allowance on them.
- Feed request reservations are made before each external request; exhausted source allowances prevent further calls.
- Local Kokoro speech synthesis and browser video rendering do not call a metered inference or rendering API.

These are application-level ceilings, not a live reading of total account usage. Keep the Cloudflare Workers Free plan if you require Cloudflare's account-level hard stop instead of paid-plan overage, and review the Supabase organization plan/usage separately. The storage ceiling reserves headroom for other project assets; it does not meter downloads/egress.
