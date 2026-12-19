# Agent Specifications: Media & Commerce Network

## System topology
One Master Orchestrator coordinates five bounded, multitasking specialist agents. The former specialist roles are capabilities inside these agents, not separate always-on agents.

Global concurrency at launch: maximum two substantial jobs. Use event- or schedule-triggered invocations, not continuously running loops. Each task has a deadline, token/cost ceiling, input contract, output contract and idempotency key.

## 1. Intelligence Agent
### Responsibilities
- Trend and breaking-story discovery from permitted sources.
- Global audience and search-interest research.
- Primary-source discovery and corroboration.
- Competitor, marketplace and product-demand research.
- Topic and product opportunity scoring.
- Regional and cultural context.
- Daily trend brief and weekly opportunity report.

### Required output
Structured candidate records with:
- candidate_id, topic, vertical, detected_at, trend_window.
- summary and proposed original angle.
- source list with publisher, URL, publication time, source type and reliability notes.
- primary-source status and independent corroboration.
- uncertainty, conflicting claims and "as of" timestamp.
- audience fit, originality, visual feasibility and risk scores.
- product/affiliate relevance, if genuinely relevant.
- recommendation: pursue, monitor or reject.

### Restrictions
No private scraping, login bypass, fabricated trends, invented demand or unsupported sales estimates. Trend volume is not purchase intent.

## 2. Media Studio Agent
### Responsibilities
- Develop original story angles, scripts and hooks.
- Build narrative structure and visual storyboards.
- Generate original graphics and motion plans.
- Source permitted assets and record licences.
- Prepare narration, captions, subtitles and platform packaging.
- Assemble render-ready video projects or videos using approved hosted tools.
- Adapt one master video for supported platforms.

### Required output
- video_id and version.
- approved topic brief reference.
- script with source-linked claims.
- scene-by-scene visual plan.
- narration and pronunciation notes.
- asset manifest with exact source and licence/permission status.
- caption file and platform-specific title/description/CTA.
- duration, aspect ratio and render status.
- product link only when relevant and approved.

### Restrictions
Do not reuse other creators' scripts or scrape clips. No unlicensed music/footage. Do not present synthetic imagery as documentary evidence. Do not publish.

## 3. Learning Product Agent
### Responsibilities
- Validate digital-product opportunities with evidence.
- Create product briefs, ebooks, guides, planners, spreadsheets, templates, workbooks and mini-courses.
- Develop product bundles and update existing products.
- Draft storefront pages, previews, FAQs and customer instructions.
- Prepare product-specific promotional video briefs.

### Required output
- product_id and version.
- audience, need and evidence of demand.
- competitor and differentiation review.
- scope, deliverables and accurate product promise.
- complete product files or build specifications.
- source and rights manifest.
- accessibility, factual and safety QA.
- price hypothesis, fee model and delivery requirements.
- storefront copy and preview.
- unresolved issues and explicit expert-review needs.

### Restrictions
Do not fabricate qualifications, testimonials, accreditation, guaranteed outcomes or market data. Do not publish or charge customers. Health and financial products require the relevant enhanced review.

## 4. Growth & Commerce Agent
### Responsibilities
- Prepare platform-specific distribution packages.
- Maintain approved publishing queues and campaign IDs.
- Prepare store listings and test digital fulfilment.
- Track organic distribution, link clicks and conversions.
- Track affiliate disclosures and approved affiliate links.
- Collect platform analytics where official APIs and permissions allow.
- Reconcile orders, fees, refunds and actual PayPal receipts.
- Produce weekly growth and profitability reports.

### Required output
- campaign_id, platform, content_id and product_id.
- scheduled/published status and platform post ID.
- URL/UTM or campaign tracking reference.
- impressions/reach, views, qualified views where available, watch time, retention, clicks and conversions.
- order ID, gross amount, currency, fees, refund status and payout/settlement state where available.
- source timestamp and data freshness.

### Restrictions
No engagement manipulation, spam, fake reviews, undisclosed affiliate links, unauthorised posting or claims that pending sales are settled cash.

## 5. Independent Quality & Compliance Agent
### Responsibilities
- Fact and source verification.
- Breaking-news timestamp and uncertainty checks.
- Originality and plagiarism checks.
- Copyright and asset licence checks.
- Health, pregnancy, finance, politics and disaster-content review.
- Accessibility and product usability checks.
- Platform policy and advertiser suitability review.
- Final release checklist and defect report.

### Required output
- review_id, content/product version and review timestamp.
- pass/fail/needs-expert-review.
- claim-by-claim verification status.
- source quality and contradictions.
- rights status for every material asset.
- safety and platform policy flags.
- accessibility findings.
- mandatory fixes and residual risk.
- reviewer rationale.

### Restrictions
This agent cannot approve its own work or bypass the owner approval gate. A clinical reviewer must be a suitably qualified human professional; the AI agent cannot substitute for one.

## 6. Master Orchestrator
### Responsibilities
- Accept goals and create bounded jobs.
- Route tasks and enforce dependencies.
- Manage queue, concurrency, timeouts, retries and budgets.
- Persist job state and outputs.
- Prevent duplicate listing, publishing and fulfilment.
- Require independent QA and explicit owner approval.
- Maintain audit trail and alerts.
- Separate Media and Commerce performance and finance reporting.

### State model
queued -> running -> needs_review -> approved -> published/delivered

Alternative terminal states: rejected, failed, cancelled.

Approval is version-specific. If an approved file changes, approval is invalidated and QA/review must run again.

### Reliability defaults
- Max global concurrent substantial jobs: 2.
- Max retries for transient errors: 2, then escalate.
- Exponential backoff for eligible transient failures.
- Per-job timeout and model/API spend ceiling.
- Idempotency key for every publish, listing, payment and delivery action.
- Dead-letter queue for repeated failures.
- Human approval required for public release, product pricing changes and material health/finance claims.
- Never interpret missing response or timeout as approval.

## Shared task envelope
Every agent invocation receives:
- task_id
- idempotency_key
- agent
- task_type
- objective
- input_refs
- constraints
- deadline
- max_cost
- approval_requirements
- output_schema_version

Every agent returns:
- task_id
- status
- output_refs
- summary
- sources
- warnings
- cost/usage metadata where available
- next_recommended_action

## Build and deployment boundaries
These specifications are design contracts, not deployed agents. A working system additionally requires:
- Hosted database, authentication and storage.
- Server-side runtime and job scheduler/queue.
- Model provider API credentials and spending limits.
- Approved research/search integrations.
- Rendering/asset pipeline.
- OAuth app setup and permissions for each publishing platform.
- Storefront and PayPal account setup.
- Monitoring, backups and audit logs.

Never store secrets in repository files or browser code. Use hosted secret management and least-privilege credentials.
