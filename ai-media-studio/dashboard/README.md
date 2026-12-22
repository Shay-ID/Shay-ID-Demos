# Media & Commerce Dashboard

Private Next.js dashboard for the two independent production pipelines and product-promotion branch.

## Current status
- Owner sign-in and server-side identity verification are implemented.
- The dashboard route checks the verified Supabase JWT subject against `OWNER_USER_ID`.
- Supabase cookie refresh runs in Next.js middleware.
- Owner-scoped job submission and queue retrieval endpoints are implemented. Jobs are stored in Supabase when configured.
- A private Gemini test bench and owner-authenticated server route are implemented. The Gemini API key is read only on the server.
- The Gemini test route generates text only; it does not browse, create media, execute queued jobs, publish, or list products.
- A hosted runner is not connected, so queued jobs do not execute yet.
- Live artifacts, approval actions, full agent execution and payments are not connected.
- No secrets or user data belong in GitHub.

## Runtime
- Node.js 22
- Next.js 15.5.31
- React 19
- Supabase SSR 0.12.7
- Google Gen AI SDK 3.12.0

## Environment
Copy `.env.example` into the hosting provider's environment settings. Configure:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `OWNER_USER_ID` (the UUID of the one authorized owner account)
- `GEMINI_API_KEY` (server-side secret from Google AI Studio)
- `GEMINI_MODEL` (optional; defaults to `gemini-3.8-flash`)

Create the owner account privately in Supabase Auth. Public registration is not implemented. Never use a service-role key in browser code. Never expose `GEMINI_API_KEY` through a `NEXT_PUBLIC_` variable, commit it to GitHub, or paste it into chat.

## Routes
- `/login`: owner sign-in
- `/dashboard`: server-protected owner workspace
- `/api/ai/test`: owner-authenticated Gemini text-generation test

## Local development
Requires Node.js 22+:

```bash
npm install
npm run dev
```

## Next
1. Create and configure the Supabase project.
2. Apply the reviewed SQL schema and verify RLS.
3. Deploy the dashboard and configure secrets in the hosting provider.
4. Run the Gemini test bench and verify the selected model, quota and billing status.
5. Implement server-only job dispatch with idempotency, bounded concurrency, retries and spend caps.
6. Add QA and exact-version approval actions.
7. Connect media and storefront integrations only after permission and payment flows are verified.
