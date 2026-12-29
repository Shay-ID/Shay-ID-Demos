# Media & Commerce Dashboard

Private Next.js dashboard for the two independent production pipelines and product-promotion branch.

## Current status
- Owner sign-in and server-side identity verification are implemented.
- The dashboard route checks the verified Supabase JWT subject against `OWNER_USER_ID`.
- Supabase cookie refresh runs in Next.js middleware.
- Owner-scoped job submission and queue retrieval endpoints are implemented. Jobs are stored in Supabase when configured.
- The Story Production Workbench creates a structured production prompt, accepts a manually prepared draft, provides an editorial checklist, and exports Markdown.
- The workbench makes no model API call and requires no API key, paid integration, or billing setup.
- The workbench does not claim to browse, independently fact-check, generate video, or execute queued jobs.
- A hosted runner is not connected, so queued jobs do not execute yet.
- Live artifacts, approval actions, full agent execution, publishing, listings and payments are not connected.
- No secrets or user data belong in GitHub.

## Zero-payment operating rule
The dashboard has no paid API dependency. No AI provider, model API, model SDK, or external AI connection is included. The workbench is a provider-neutral prompt and editorial tool. Any optional external writing process is entirely separate and user-controlled. Do not enable billing or add a payment method for this project.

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
- The workbench has no AI provider connection or generation API route.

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

## YouTube private upload
The owner review queue includes a separate **Upload privately to YouTube** action for an already-approved daily science video. The server checks the authenticated owner, approved job state, complete rendered MP4 and ready YouTube metadata package before uploading. Uploads are always created with YouTube privacy set to `private`; there is no public or scheduled-publish action.

Configure these as server-side environment variables in the hosting provider (never prefix them with `NEXT_PUBLIC_`):
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REFRESH_TOKEN`

The Google OAuth refresh token must be authorised for the `https://www.googleapis.com/auth/youtube.upload` scope and belong to the channel that should receive uploads. Enable YouTube Data API v3 in the associated Google Cloud project. The OAuth consent screen and test-user configuration must permit the channel owner to authorise the app. After adding or changing the variables, redeploy the dashboard. The readiness endpoint only reports whether all three values are present; it does not verify channel permissions until an upload is attempted.

The upload endpoint uses YouTube's resumable upload flow, limits source MP4s to 50 MiB, and saves the returned video ID to the approved job. A failed request must be checked in YouTube Studio before retrying, to avoid duplicate uploads. Captions remain available as an SRT publishing asset in the dashboard; they are not yet inserted as a separate YouTube captions track.
