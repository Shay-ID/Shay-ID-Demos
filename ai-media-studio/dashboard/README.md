# Media & Commerce Dashboard

Private Next.js dashboard for the two independent production pipelines and product-promotion branch.

## Current status
- Owner sign-in and server-side identity verification are implemented.
- The dashboard route checks the verified Supabase JWT subject against `OWNER_USER_ID`.
- Supabase cookie refresh runs in Next.js middleware.
- Owner-scoped job submission and queue retrieval endpoints are implemented. Jobs are stored in Supabase when configured.
- The Story Production Workbench creates a structured prompt, opens the consumer Gemini website, accepts the returned draft, provides an editorial checklist, and exports Markdown.
- The workbench makes no model API call and requires no API key, paid integration, or billing setup.
- The workbench does not claim to browse, independently fact-check, generate video, or execute queued jobs.
- A hosted runner is not connected, so queued jobs do not execute yet.
- Live artifacts, approval actions, full agent execution, publishing, listings and payments are not connected.
- No secrets or user data belong in GitHub.

## Zero-payment operating rule
The dashboard has no paid API dependency. Use the consumer Gemini web app manually under whatever free access and limits are available to your Google account. Consumer web access is separate from API access. Do not enable billing or add a payment method for this project. If a free service changes its terms or requires payment, stop using that integration and keep the manual workflow.

## Runtime
- Node.js 22
- Next.js 15.5.31
- React 19
- Supabase SSR 0.12.7

## Environment
Configure only if using the private dashboard and queue:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `OWNER_USER_ID` (the UUID of the one authorized owner account)

Create the owner account privately in Supabase Auth. Public registration is not implemented. Never use a service-role key in browser code. Never commit secrets to GitHub or paste them into chat.

## Routes
- `/login`: owner sign-in
- `/dashboard`: server-protected owner workspace
- The workbench uses the public Gemini website through a user-initiated link. There is no AI generation API route.

## Local development
Requires Node.js 22+:

```bash
npm install
npm run dev
```

## Next
1. Configure the private Supabase project only if its current free tier meets the zero-payment rule.
2. Run the story workbench manually and review output quality.
3. Add a fully free, no-billing execution path only after its current access limits and terms are verified.
4. Implement server-only job dispatch only when a genuinely free execution environment is available.
5. Add QA and exact-version approval actions before any publishing workflow.
