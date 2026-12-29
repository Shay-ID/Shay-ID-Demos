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
- AI Horde fallback: 8 volunteer-network image requests/day using the FLUX.1-Schnell fp8 (Compact) model under Apache-2.0. Each request can wait up to 8 minutes across Worker cron resumptions before being cancelled.
- Wikimedia Commons tertiary fallback: 8 image searches/day, used only when both generation providers cannot produce a scene.
- Supabase Storage writes: 50 MiB/day and 500 MiB/month of newly generated assets.
- Quota reservations are atomic in Postgres, so overlapping Worker invocations cannot reserve past the app's configured ceiling.
- A provider quota/rate-limit response pauses the current job until the next UTC day.
- Visual packs contain 4-8 content-aware scenes, chosen from the story's distinct visual beats rather than a fixed image count.
- Partially completed scenes are checkpointed, so a resumed job reuses completed images instead of spending more inference/storage allowance on them.
- Cloudflare Workers AI is the primary image source. If it fails or reaches its app-level allowance, the Worker submits a free image request to the AI Horde volunteer network using the FLUX.1-Schnell fp8 (Compact) model, whose AI Horde model listing identifies Apache-2.0 licensing and commercial use as allowed. The anonymous queue has lower priority and depends on volunteer workers; after eight minutes without a usable result, the request is cancelled and the Worker tries Wikimedia Commons for a relevant image with a recognised CC0, Public Domain, CC BY or CC BY-SA licence. The selected image's source page, licence, licence URL and artist/attribution text are retained in the job and shown in the approval centre.
- AI Horde images are labelled as generated and retain model/licence metadata. Commons images are sourced assets, not AI-generated images. If no suitable openly licensed result is found, the scene fails safely rather than silently using an unlicensed image.
- Feed request reservations are made before each external request; exhausted source allowances prevent further calls.
- Kokoro speech synthesis and FFmpeg rendering run on the standard public GitHub-hosted runner; the browser renderer remains a manual fallback. No paid TTS or video-generation API is called.

These are application-level ceilings, not a live reading of total account usage. Keep the Cloudflare Workers Free plan if you require Cloudflare's account-level hard stop instead of paid-plan overage, and review the Supabase organization plan/usage separately. The storage ceiling reserves headroom for other project assets; it does not meter downloads/egress.

## Deployment credentials checklist

Keep these values in their respective secret stores. Do not commit them to the repository or paste them into chat.

### GitHub Actions repository secrets
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role key for the intended project.
- `OWNER_USER_ID`: the owner Auth user UUID used to scope the queue.
- `CLOUDFLARE_WORKERS_DEPLOY_TOKEN`: Cloudflare API token with permission to deploy the Worker and manage its secrets.
- `CLOUDFLARE_ACCOUNT_ID`: Cloudflare account identifier.

The Cloudflare deploy workflow validates all four values before deployment. It installs `SUPABASE_SERVICE_ROLE_KEY` and `OWNER_USER_ID` as encrypted Worker secrets. The cloud renderer requires the first two GitHub secrets.

### Netlify dashboard environment
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `OWNER_USER_ID`

Optional YouTube private upload:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REFRESH_TOKEN`

The YouTube credentials must be server-side variables without a `NEXT_PUBLIC_` prefix. Upload is owner-triggered and Private only.

## Cloud video rendering

The public-repository workflow `.github/workflows/exempliq-cloud-video-render.yml` uses standard GitHub-hosted Ubuntu runners, open-source Kokoro ONNX speech synthesis and FFmpeg to create an MP4 away from the owner's laptop. Standard GitHub-hosted runners are free for public repositories; do not switch this workflow to a larger runner. The workflow is scheduled every 15 minutes and processes at most one waiting video per run.

- Cloud rendering is capped at 1 video/day by the same quota ledger.
- Each render run is limited to one video and 30 minutes of runner time.
- Source image downloads are capped at 100 MiB/day (12 MiB reserved per scene, max 8 scenes).
- Each final MP4 is capped at 50 MiB; storage writes still use the 50 MiB/day and 500 MiB/month ceilings.
- Render jobs are private in Supabase Storage bucket `exempliq-renders`; signed preview links expire after seven days.
- If rendering fails, the job records a retry state. Quota exhaustion pauses until the reported reset. A stale render claim can be recovered after 45 minutes.
- The workflow needs the GitHub repository secrets `SUPABASE_SERVICE_ROLE_KEY` and `OWNER_USER_ID`. Store both in repository Actions secrets. It never prints either secret. The workflow schedule only runs from the repository's default branch, so this automation is not active until its code is merged there.
- This workflow does not publish to social platforms. Owner approval remains the final gate.
