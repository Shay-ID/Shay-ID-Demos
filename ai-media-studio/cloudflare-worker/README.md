# Cloudflare AI Gateway

Private inference gateway for the Media & Commerce Studio.

- Validates Supabase access tokens with Supabase Auth.
- Restricts access to the configured owner ID and dashboard origin.
- Does not expose Cloudflare credentials to the browser.
- Caps prompt size and model output; all output requires human review.
- Does not publish or take external actions.

The initial model is `@cf/zai-org/glm-4.7-flash`. Check Cloudflare's current Workers AI pricing and model availability before use. No paid fallback is configured.

Deploy manually using the GitHub Actions workflow **Deploy Cloudflare AI gateway**. It uses the repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_WORKERS_DEPLOY_TOKEN`.

The dashboard UI is not connected until the Worker is deployed and its URL is configured in a follow-up change.
