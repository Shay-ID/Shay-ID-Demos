# Cloudflare AI Gateway

This Worker is the private inference gateway for the Media & Commerce Studio dashboard.

## Security

- Only the configured production Netlify dashboard origin and the exact PR #12 deploy-preview origin are allowed by CORS. No wildcard origins are used.
- Every generation request must carry the signed-in Supabase access token.
- The Worker validates that token with Supabase Auth and checks the returned user ID against the configured owner ID.
- The Worker never exposes Cloudflare credentials to the browser.
- Requests are limited to 3,000 characters and model output is capped at 1,600 completion tokens.
- Trend research retrieves Google Trends Trending Now RSS and arXiv submission feeds. These are different signal types: Google Trends is search-interest context, while arXiv is recent research discovery, not audience demand or proof.
- Science research output receives a second evidence-audit pass and source-ID traceability check. This is not a substitute for independent scientific fact-checking.
- The scheduled runner starts one daily science-video workflow (UTC) and advances the same queue item through research, script/production planning, and editorial QA. After editorial QA passes, the runner creates four original scene images with FLUX.1 [schnell] and stores them in a private Supabase Storage bucket (`exempliq-media`) with seven-day signed preview URLs. The completed package is returned for owner review.
- The current pipeline produces research, a script, a QA report, and four still-image scene assets. It does not render an MP4, generate narration audio, or publish content. FLUX.1 [schnell] usage is billed in Workers AI Neurons and shares the account's daily allocation; monitor the Cloudflare AI dashboard.

## AI model and free-tier guard

The initial model is `@cf/zai-org/glm-4.7-flash`. Check the current Cloudflare Workers AI pricing and free allocation in your Cloudflare dashboard before use. Do not add a payment method or upgrade for this project.

## Deploy

Run the GitHub Actions workflow **Deploy Cloudflare AI gateway** manually from the `fix/dashboard-ai-pr9-rebased` branch when testing the PR #12 preview. It uses repository secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_WORKERS_DEPLOY_TOKEN`

The Worker URL is called by the dashboard story workbench. The scheduled queue runner is separate and is activated by the Worker's cron trigger.
