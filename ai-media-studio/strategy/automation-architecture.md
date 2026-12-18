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
