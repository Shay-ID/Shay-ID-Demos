# Agent Runtime Scaffold

This folder is the first code foundation for the Media & Commerce Network.

## Current status
The orchestration core and database schema are scaffolding, not a deployed agent service. There are no live model calls, scheduled jobs, connected social accounts, PayPal credentials or production dashboard yet.

## Runtime design
- Five specialist agents are invoked as bounded jobs.
- A Master Orchestrator validates task routing and job-state transitions.
- Independent QA is a required dependency before owner approval.
- Owner approval is version-specific and required before publishing or listing.
- Health/pregnancy material is held for qualified human review where clinical claims are present.
- No background process runs continuously; jobs are triggered by schedules or explicit queue events.
- Initial global concurrency target: two substantial jobs.

## Files
- `src/agents.js`: specialist capability registry.
- `src/orchestrator.js`: deterministic job-state and release-gate logic.
- `src/policy.js`: editorial and commercial safety gates.
- `test/`: built-in Node test suite, no external test framework required.
- `supabase/schema.sql`: initial hosted database schema.

## Run tests
Requires Node.js 20 or later in a hosted CI runner:

```bash
node --test
```

## Next implementation dependencies
1. Create a Supabase project and apply `supabase/schema.sql`.
2. Configure hosted secrets for the selected model provider, Supabase service role, search provider and storage.
3. Implement model adapters for Intelligence, Media Studio, Learning Product, Growth & Commerce and Independent QA.
4. Add a hosted job runner and scheduler with concurrency and cost controls.
5. Add authenticated review dashboard and owner approval endpoints.
6. Add official YouTube and Meta OAuth integrations after account ownership and permissions are confirmed.
7. Connect the approved PayPal-compatible storefront and verify real checkout, refund and payout.

Never put secrets in GitHub files, browser code, prompts or public issues. Use the hosting provider's secret manager.
