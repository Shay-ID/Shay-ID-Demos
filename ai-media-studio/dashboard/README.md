# Media & Commerce Dashboard

Next.js dashboard foundation for the two independent production pipelines and product-promotion branch.

## Current status
This is a UI prototype with clearly labelled placeholder data. It is not authenticated, connected to Supabase, connected to live agents, or deployed. Do not enter secrets or personal/payment information here.

## Local development
Requires Node.js 20+:

```bash
npm install
npm run dev
```

## Deployment target
Vercel, with the project root set to `ai-media-studio/dashboard`. Connect Supabase only after authentication, row-level security and server-side access have been reviewed.

## Next build stages
1. Verify the production build in CI.
2. Add authentication and protected routes.
3. Connect Supabase using server-side credentials and owner-scoped policies.
4. Replace placeholder status with live jobs, artifacts, approvals and audit events.
5. Add agent invocation endpoints with idempotency, rate limits, concurrency and spend caps.
6. Add real QA and version-specific owner approval actions.

Never expose service-role credentials in client-side code. No public release or product listing may happen without explicit owner approval.
