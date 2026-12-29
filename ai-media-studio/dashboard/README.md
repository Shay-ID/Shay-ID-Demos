# ExempliQ | AI-Enabled Learning & Media

ExempliQ makes content meaningful. This private dashboard is the owner control room for a reusable content intelligence engine, with media production as the first automated workflow and learning and digital products as planned expansions.

## Operating model
- One ExempliQ brand across learning, media and digital products.
- Shared capabilities are intended to include research, writing, editorial QA, visual production, rendering, distribution and performance feedback.
- The currently implemented end-to-end production workflow is the daily science-media pipeline.
- The agent registry also contains digital-product research, product development, product QA and promotion definitions. These are registered workflow blueprints, not verified end-to-end autonomous production systems.
- The owner remains the final approver. No public release is automatic.

## Current implementation
- Private owner sign-in and server-side identity verification.
- Owner-scoped Supabase job queue and dashboard refresh.
- Cloudflare Worker scheduled queue processor and daily science-video pipeline implementation.
- Research inputs from Google Trends RSS and selected arXiv feeds, with source IDs and a separate evidence traceability audit. Citation traceability is not independent scientific fact verification.
- Story development includes narration, scene planning and publishing metadata.
- Editorial QA gate must explicitly pass before visual production.
- Visual production uses Cloudflare Workers AI, with AI Horde and openly licensed Wikimedia Commons fallback paths.
- Private Supabase Storage for scene assets and rendered video.
- Cloud rendering workflow using open-source FFmpeg and Kokoro TTS on a standard GitHub-hosted runner, subject to the repository's available runner allowance and workflow activation.
- Dashboard review of scene assets, rendered MP4 and publishing metadata.
- Owner approval endpoint validates QA, scene completeness and rendered video.
- An owner-triggered YouTube upload route exists. It requires server-side OAuth configuration and has not been verified against a live channel in this repository state. Uploads are forced to Private.
- Instagram and Facebook publishing integrations are not implemented.
- Payment collection, storefront and automated product delivery are not implemented.
- The daily scheduler checks up to 1,000 recent science-video jobs for the owner, keeps at most one queued/running production pipeline moving at a time, and starts one new pipeline per UTC day. Long-paused jobs remain in the duplicate guard while they are within that returned queue window. A completed item awaiting owner review or publishing does not block the next day's production. This is a daily replenishment queue, not a guarantee of an immediately pre-rendered video at every moment.

## Important release boundaries
The latest code is on the feature branch and PR #12. CI checks passing do not establish that production deployment, database migration, Worker execution, cloud rendering or platform publishing are live. Verify each integration in its actual environment before describing it as operational.

No PR merge, production deployment, migration application, paid API, payment method or public publishing action is authorised by this documentation. Keep provider credentials in server-side secret stores only; never commit or paste secrets into chat.

## Zero-payment operating rule
Use open-source software and genuinely free allowances only. Enforce hard daily/monthly caps, fail closed when quota accounting is unavailable, and pause gracefully when a service allowance is exhausted. Do not enable paid overages or require a payment method without explicit owner approval. The current quota ledger records reservations, not exact provider-billed usage.

## Runtime
- Node.js 22
- Next.js 15.5.31
- React 19
- Supabase SSR 0.12.7

## YouTube private upload configuration
Configure these as server-side environment variables in the hosting provider. Never use NEXT_PUBLIC_ prefixes:
- YOUTUBE_CLIENT_ID
- YOUTUBE_CLIENT_SECRET
- YOUTUBE_REFRESH_TOKEN

The refresh token must have the https://www.googleapis.com/auth/youtube.upload scope and belong to the intended channel. Enable YouTube Data API v3 in the associated Google Cloud project. The upload route limits source MP4s to 50 MiB and creates Private videos only. It atomically claims an approved job before starting, preventing simultaneous requests from creating duplicate uploads. If the media transfer has an uncertain outcome, ExempliQ locks further attempts and asks the owner to check YouTube Studio before retrying. Captions are prepared as SRT metadata but are not yet uploaded as a separate YouTube captions track.

## Next implementation priorities
1. Verify the current media pipeline end to end after the release dependencies are satisfied.
2. Implement a reliable replenishment/next-video queue within existing quota caps, without creating duplicate daily jobs or exceeding provider limits.
3. Complete owner-approved publishing integrations for Instagram and Facebook after the owner creates and connects the relevant accounts.
4. Add learning-content workflows by reusing shared capabilities, not duplicating agents unnecessarily.
5. Add commerce checkout and digital-product delivery only after validating a real offer and selecting a compliant payment provider.
