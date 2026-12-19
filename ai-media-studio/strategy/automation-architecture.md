> **Implementation update (19 December 2026):** This document contains earlier architecture exploration. For implementation, the authoritative agent count and contracts are now in [agents/agent-specifications.md](../agents/agent-specifications.md): five multitasking specialist agents plus the Master Orchestrator. The integrated commercial model is in [media-commerce-operating-model.md](media-commerce-operating-model.md), and the 90-day scorecard is in [90-day-execution-scorecard.md](90-day-execution-scorecard.md). These newer documents supersede earlier 13+2 agent deployment language and the course-only product framing below.

# Automation Architecture and Human Approval Gate

## Operating principle
The owner does not research, script, edit, caption or publish manually. The owner only reviews a weekly approval package and approves or rejects each finished video. Public publishing must never happen before explicit approval.

## Proposed architecture
One orchestrator coordinates 13 specialist roles:

1. Trend Scout: scans Google Trends, public news and permitted platform sources.
2. Niche Portfolio Analyst: scores topics and reallocates the content mix based on results.
3. Research & Fact-check Agent: builds a claim ledger with source URLs and uncertainty labels.
4. Script Agent: writes original 30-90 second scripts and alternate hooks.
5. Creative Director: prepares scene-by-scene visual, sound and text plans.
6. Asset & Rights Agent: finds permissible assets and records licence/source information.
7. Narration Agent: prepares voiceover, pronunciation and timing assets using an approved free or open-source method.
8. Video Assembly Agent: combines narration, original graphics, licensed assets, captions and sound into 9:16 MP4.
9. Editorial & Safety QA Agent: checks facts, originality, health/kids safety, copyright, disclosures and platform rules.
10. Packaging Agent: writes platform-specific titles, captions, descriptions and tags.
11. Publishing Agent: publishes only after explicit approval, using official platform APIs or native scheduling tools.
12. Performance Intelligence Agent: collects reach, views, retention, shares, saves, follows and subscribers; compares niches and platforms.
13. Revenue & Profitability Agent: tracks eligible platform earnings, affiliate clicks, leads, sales, costs and attributable net profit by pillar and video.

The Orchestrator assigns tasks, retries failures, records status and sends the approval package. The human approval is a gate, not an AI agent that can approve on the owner's behalf.

## Pipeline
Trend scan -> topic score -> source research -> script -> visual/asset plan -> render -> QA -> owner approval -> publish -> analytics -> portfolio feedback.

## Approval interface
The first working version should create one review package per video containing:
- MP4 preview
- script and source log
- asset/licence manifest
- captions and titles for each platform
- QA report
- approve / reject / request changes state

Approval must be explicit and recorded. No approval, no publication. Rejected items return to the relevant production stage.

## What can be automated
- Scheduled topic scans and reporting.
- Draft research and source collection.
- Script and metadata generation.
- Template-based graphics, captions and video assembly.
- First-pass quality checks.
- Metrics collection where APIs permit.
- Revenue and niche dashboards.
- Queue management, retry and alerts.

## What cannot honestly be promised at zero cost
- Unlimited high-quality AI video generation or text-to-speech.
- Reliable unattended rendering on free cloud runners for every workload.
- Guaranteed access to all platform publishing and analytics APIs without app setup, OAuth, permissions and possible review.
- Guaranteed continuous uptime or monetisation.

The zero-budget design should favour original motion graphics, licensed stills, narration and FFmpeg-based assembly rather than depend on free generative-video credits. Any free service quota can change.

## Publishing integrations
- YouTube: YouTube Data API v3 supports video uploads and metadata. OAuth consent and API project setup are required. Test with unlisted uploads first; production public publishing is enabled only after owner approval.
- Instagram: use an eligible professional account and Meta's official publishing API, or Meta Business Suite scheduling while API permissions are being configured.
- Facebook: publish to a Page using Meta's official publishing tools/API. Personal profile publishing is not the target.
- Store OAuth refresh tokens and API keys only as GitHub Actions secrets or a proper secret store. Never commit tokens, passwords or .env files.
- Keep a manual fallback for each platform.

## Phased delivery
Phase 0: Create brand accounts and verify ownership/security.
Phase 1: Build a manual-assisted pipeline that creates a complete review-ready Short.
Phase 2: Automate scheduled trend discovery, topic scoring, scripts, asset manifests and rendering.
Phase 3: Add approval queue and official publishing integrations.
Phase 4: Add analytics, revenue attribution and automated content-mix recommendations.

## Security and reliability
Use least-privilege permissions, 2FA, secrets, audit logs, rate limits and duplicate-post prevention. Do not scrape private data, automate likes/comments/follows, buy engagement or bypass platform restrictions.


---

# Global Media and Digital Products Expansion

## Central command centre and parent controller
The Master Orchestrator is the parent controller for all specialist agents. It assigns work, tracks dependencies, manages retries, maintains queues and presents decisions in one central dashboard. Specialist agents cannot independently publish videos or put products up for sale.

The dashboard must include:
1. Executive overview: pipeline status, videos awaiting approval, courses in progress, published items, failures and key metrics.
2. Content calendar: topic, target regions, platforms, campaign/seasonal tag and status.
3. Video approval queue: playable MP4, script, source log, asset/licence manifest, platform captions, QA report and approve/reject/request-changes controls.
4. Course/product approval queue: audience problem, demand evidence, learning outcomes, course outline, complete PDF/course preview, sources, QA report and approve/revise/reject controls.
5. Niche intelligence: demand, competition, differentiation, audience geography, commercial intent and confidence.
6. Performance dashboard: views, engaged views, retention, shares, saves, followers/subscribers and country/pillar breakdowns.
7. Revenue dashboard: actual platform earnings, product sales, affiliate revenue, refunds, costs and net profit. Keep estimates separate from actuals.
8. System health: agent status, failed jobs, API quotas, rendering time, storage, retries and spend.
9. Audit trail: versions, approval decisions, timestamps and publication/product IDs.

Approval must be explicit, recorded and attributable. Silence, timeout or an agent's confidence never counts as approval.

## Additional specialist agents
Add two specialist roles to the existing 13-agent team:

14. **Global Audience Intelligence Agent:** researches regional interests, cultural context, language, viewing patterns and actual performance across the US, UK, Canada, Europe, Australia, New Zealand and other markets. It must learn from evidence and avoid cultural stereotypes.

15. **Digital Course Product Agent:** turns validated audience problems and credible subject matter into sellable mini-courses and downloadable products. It develops positioning, learning outcomes, curriculum, lessons, activities, assessments, worksheets, source notes and polished accessible PDF/workbook assets. It prepares a complete product preview and QA report for owner approval. It must not invent credentials, expertise or guaranteed outcomes.

The Niche Portfolio Analyst should assess both video topics and course opportunities, including willingness-to-pay signals, competitor quality gaps, learner outcomes, credibility, production effort and risk.

## Digital course/product pipeline
1. Detect recurring audience problems, search intent or skill gaps from research, audience questions and market evidence.
2. Validate demand, competing offers, differentiation and willingness-to-pay signals. Likes and views alone do not prove purchase intent.
3. Check subject credibility, source quality, safety and whether qualified expert review is needed.
4. Create a product brief: target learner, problem, realistic promise, prerequisites, scope, learning outcomes, format, price hypothesis and evidence.
5. Design a focused course, commonly 3-5 modules/chapters with concise lessons, examples, practical activities and knowledge checks. Page count is a layout constraint, not a substitute for instructional design.
6. Produce original supporting PDFs/workbooks, worksheets, checklists, templates and references where useful.
7. Run instructional, factual, accessibility, originality, copyright, safety and commercial QA.
8. Present the complete course package and draft sales-page copy in the owner's product approval queue.
9. Only after approval, create the product listing. Verify checkout, delivery, refund terms and customer support route before promotion.
10. Track visits, conversion, sales, refunds, learner feedback and net profit. Feed results back into niche selection.

A course must deliver a meaningful outcome and stand on its own. It must not merely repackage video scripts. No fabricated testimonials, accreditation, certification, job, income or health promises.

## Updated video and product approval packages
**Video:** MP4 preview; script and source log; asset/licence manifest; platform-specific titles/captions; originality, safety and editorial QA; intended audience and publish plan; approve/reject/request changes.

**Course/product:** opportunity evidence; target learner and outcomes; course outline and complete lesson content; PDF/workbook preview; sources and rights manifest; instructional, factual, accessibility and safety QA; draft sales page and price hypothesis; delivery/refund/support notes; approve/reject/request changes.

## Global and commercial safeguards
- Finance content is educational, not personalised investment advice. No get-rich-quick promises, guaranteed returns or undisclosed affiliate promotions.
- Health content requires authoritative sources, cautious wording and qualified expert review for clinical claims. No diagnosis, treatment instructions, detox claims or unsupported gut-health claims.
- Children's content remains a separate future brand/workstream with dedicated safeguarding and platform compliance.
- Clearly label estimates and hypotheses; never present them as measured results.
- AI assistance is acceptable; generic, repetitive, low-value mass production is not our target.
- The zero-budget architecture must not assume unlimited AI inference, generative video, premium voice, compute or storage. Require owner approval before adding paid services.

## Product platform selection
Do not choose a course-sales platform until fees, country eligibility, payout methods, tax handling, file delivery, refund support and integrations have been compared. Keep product creation independent from any one sales platform until that decision is made.

## Revised delivery phases
Phase 0: Finalise brand, audience, account ownership and security.
Phase 1: Build the central dashboard data model and video approval queue.
Phase 2: Automate trend discovery, niche scoring, research, scripts, assets and rendering.
Phase 3: Add official publishing integrations and verification.
Phase 4: Add geography, performance and revenue analytics.
Phase 5: Build course opportunity validation and PDF/course production.
Phase 6: Select a sales platform, test checkout and add product analytics.
Phase 7: Scale based on quality, audience response, unit economics and reliability.


---

# Clarification: Two Independent Business Engines

The business has two distinct commercial engines. They may share the parent orchestration layer, research infrastructure, audience intelligence and analytics standards, but they do not share a mandatory content calendar or product funnel.

## Engine A: Knowledge Media
- The short-video channel exists first to publish genuinely interesting, useful, knowledge-led content and grow its own audience.
- The videos are not primarily advertisements for courses.
- Revenue is pursued through eligible platform monetization, sponsorships, brand partnerships and other suitable media opportunities as they become available.
- The media team chooses topics based on audience interest, originality, retention potential, credibility and platform suitability.
- A video may mention or promote a course only when there is a genuinely relevant product and the promotion benefits the viewer. This is optional, not a requirement.
- The same approved master video is distributed to the selected platforms with platform-specific packaging where needed.

## Engine B: Digital Learning Products
- The course business independently researches, validates, creates and sells courses, workbooks, guides and other learning products.
- A course does not need a video, video series or social campaign in order to exist.
- Course opportunities are selected on learner need, demand, willingness-to-pay evidence, differentiation, credibility and commercial viability.
- Where a course would benefit from promotion, the team may commission a separate promotional asset or identify an existing genuinely relevant media video. Do not force a course into unrelated editorial content.
- Course sales, refunds, conversion and profit are measured independently from media monetization.

## Shared parent, separate workflows
The Master Orchestrator supervises both engines but keeps separate:
- Editorial calendars and production queues.
- Approval queues and release permissions.
- Revenue streams, costs and profit reporting.
- Audience/product hypotheses and performance metrics.
- Brand positioning and customer journeys, unless a later approved strategy deliberately connects them.

The shared intelligence layer may identify an audience need from media performance and suggest a course opportunity, or use course-market research to suggest a useful knowledge video. These are recommendations only. Each engine retains its own editorial/commercial decision process.

## Media monetization reality check
Platform revenue is conditional on country availability, account eligibility, policy compliance, qualified views and platform review. Do not forecast a fixed payment per view or assume that an English-language global audience automatically produces USD/EUR earnings. Track actual earnings by platform, country and eligible view metrics.

For YouTube, track the current Partner Program thresholds and distinguish early fan-funding/shopping eligibility from full Shorts/ads revenue eligibility. For Meta, track the account's actual Professional Dashboard eligibility and available monetization products. Never promise a launch date or income level.


## Implementation decision: reduced multitasking agent team

This section supersedes the earlier 13+2 specialist-agent count for implementation. The earlier roles remain capabilities, not separately deployed always-on agents.

Deploy five multitasking specialists plus the Master Orchestrator:

1. **Intelligence Agent:** trend scouting, global audience intelligence, niche/product opportunity scoring, competitor research, demand signals and source discovery.
2. **Media Studio Agent:** story development, scripting, creative direction, visual planning, asset sourcing and rights metadata, narration, video assembly, captions and platform packaging.
3. **Learning Product Agent:** product briefs, learner analysis, instructional design, course lessons, assessments, workbooks, accessible PDFs and draft sales pages.
4. **Growth & Commerce Agent:** store listings, pricing tests, customer acquisition experiments, publishing tasks, customer delivery checks, analytics, attribution and revenue reporting.
5. **Independent Quality & Compliance Agent:** fact verification, originality, copyright/licensing, accessibility, health/finance safeguards, platform compliance and release QA.
6. **Master Orchestrator:** job queue, dependencies, scheduling, concurrency limits, retry policy, cost limits, audit events, alerts and approval enforcement.

### Resource and reliability rules

- Initial global concurrency limit: two substantial jobs.
- Each invocation receives one bounded task and returns a structured result.
- Use persistent job states: queued, running, needs_review, approved, rejected, failed, published and delivered.
- Retry transient failures at most twice, then escalate.
- Use idempotency keys to prevent duplicate uploads, listings and deliveries.
- Apply per-task timeouts, daily model/API budgets and output limits.
- Trigger work on schedules or queue events; do not keep agents continuously running.
- The independent Quality & Compliance Agent must review outputs created by other agents.
- No agent may approve its own public release, publish unapproved media or sell an unapproved product.

### Browser-first implementation

The owner is not required to install Python, Node.js, FFmpeg or a local database. Prefer hosted deployment and server-side JavaScript/TypeScript functions. The laptop is used for browser-based account setup, review and approval. Rendering must run on hosted infrastructure when required.

Model API usage is separate from a ChatGPT subscription. Any model provider must have explicit spending caps and must not assume unlimited free inference.

See `strategy/sunday-launch-implementation-plan.md` for the launch acceptance criteria, payment constraints, storefront comparison and owner setup tasks.
