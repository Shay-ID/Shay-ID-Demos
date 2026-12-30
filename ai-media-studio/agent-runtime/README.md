# Agent Runtime Scaffold

This folder contains the deterministic orchestration core and initial database schema for the Media & Commerce Network.

## Current status
This is a tested code scaffold, not a deployed agent service. There are no live model calls, scheduled jobs, connected social accounts, payment credentials or production dashboard yet.

## Runtime design
- Seven specialist agents are invoked as bounded jobs across two independent production pipelines and one product-promotion branch.
- A Master Orchestrator validates task routing, job-state transitions and concurrency limits.
- Independent QA is a required dependency before owner approval.
- Owner approval is version-specific and required before publishing or listing.
- Health/pregnancy material with clinical claims requires qualified human review.
- No background process runs continuously; jobs are triggered by schedules or explicit queue events.
- Initial global concurrency target: two substantial jobs.

## Files
- `src/agents.js`: seven-agent capability registry.
- `src/orchestrator.js`: deterministic job-state and release-gate logic.
- `src/policy.js`: editorial and commercial safety gates.
- `test/`: built-in Node test suite, no external test framework required.
- `supabase/schema.sql`: initial hosted database schema.

## Run tests
Requires Node.js 20 or later:

```bash
node --test
```

## Next implementation dependencies
1. Build and deploy the authenticated dashboard.
2. Create a Supabase project and apply `supabase/schema.sql` after reviewing the schema and access policies.
3. Configure hosted secrets for the selected model provider, Supabase service role, research provider and storage.
4. Implement model adapters for trend research, media production, product opportunity research, digital-product production, independent QA and product promotion.
5. Add a hosted job runner and scheduler with concurrency, retries and cost controls.
6. Add owner approval endpoints and audit logging.
7. Connect official YouTube and Meta integrations only after account ownership and permissions are confirmed.
8. Connect the approved storefront and verify real checkout, refund and payout flows.

Never put secrets in GitHub files, browser code, prompts or public issues. Use the hosting provider's secret manager.
