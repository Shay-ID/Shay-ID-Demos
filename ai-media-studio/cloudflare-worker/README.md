# Cloudflare AI Gateway

This Worker is the private inference gateway for the Media & Commerce Studio dashboard.

## Security

- Only the configured production Netlify dashboard origin and the exact PR #9 deploy-preview origin are allowed by CORS. No wildcard origins are used.
- Every generation request must carry the signed-in Supabase access token.
- The Worker validates that token with Supabase Auth and checks the returned user ID against the configured owner ID.
- The Worker never exposes Cloudflare credentials to the browser.
- Requests are limited to 3,000 characters and model output is capped at 1,200 tokens.
- Generated material is returned for human review; this service does not publish content.

## AI model and free-tier guard

The initial model is `@cf/zai-org/glm-4.7-flash`, selected from Cloudflare's models documented as available on Workers Free. Workers AI currently documents a 10,000-Neuron daily free allocation on Workers Free. On the Free plan, requests stop when the free allocation is exhausted; do not upgrade or add a payment method for this project.

## Deploy

Run the GitHub Actions workflow **Deploy Cloudflare AI gateway** manually from the `build/dashboard-foundation` branch. It uses repository secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_WORKERS_DEPLOY_TOKEN`

The Worker is not connected to the dashboard UI until its deployed URL is configured in the next integration change.
