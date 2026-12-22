# Media & Commerce Dashboard

Private Next.js dashboard for the two independent production pipelines and product-promotion branch.

## Current status
- Owner sign-in and server-side identity verification are implemented.
- The dashboard route checks the verified Supabase JWT subject against `OWNER_USER_ID`.
- Supabase cookie refresh runs in Next.js middleware.
- Owner-scoped job submission and queue retrieval endpoints are implemented. Jobs are stored in Supabase when configured.
- A hosted runner is not connected, so queued jobs do not execute yet.
- Live artifacts, approval actions, agent execution and payments are not connected.
- No secrets or user data belong in GitHub.

## Runtime
- Next.js 15.5.31 (patched maintenance-LTS line)
- React 19
- Supabase SSR 0.12.7

## Environment
Copy `.env.example` into the hosting provider's environment settings. Configure:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `OWNER_USER_ID` (the UUID of the one authorized owner account)

Create the owner account privately in Supabase Auth. Public registration is not implemented. Never use a service-role key in browser code. Do not paste credentials into GitHub, issues or chat.

## Routes
- `/login`: owner sign-in
- `/dashboard`: server-protected owner workspace

## Local development
Requires Node.js 20+:

```bash
npm install
npm run dev
```

## Next
1. Create and configure the Supabase project.
2. Apply the reviewed SQL schema and verify RLS.
3. Connect the dashboard to owner-scoped jobs, artifacts, approvals and audit events.
4. Implement server-only job dispatch with idempotency, bounded concurrency, retries and spend caps.
5. Add QA and exact-version approval actions.
6. Connect media and storefront integrations only after permission and payment flows are verified.
