# Agent Specifications: Two Independent Production Pipelines

## Core design
This business operates two independent production pipelines under one Master Orchestrator. They share infrastructure, security, analytics and owner approval, but not editorial queues or commercial assumptions.

**Media pipeline:** trend discovery -> trend/format validation -> original short-video production -> independent media QA -> owner approval -> manual or authorised publishing.

**Digital-product pipeline:** product-demand discovery -> product creation and bundling -> independent product QA -> owner approval -> manual or authorised listing.

**Product promotion branch:** approved digital product -> dedicated promotional-video creation -> media QA plus product-claim check -> owner approval -> publish with the approved product's tracked route.

A product may be completely unrelated to the editorial videos. The media team must not force unrelated product links into trend videos.

## Agent count
Seven specialist agents plus one Master Orchestrator. This is a bounded, event-triggered architecture, not eight always-running bots.

### 1. Media Trend Intelligence Agent
**Mission:** identify trending short-video topics, formats, hooks and public-facing content patterns across selected niches and markets.

Responsibilities:
- Monitor permitted public sources, search trends, public platform surfaces and approved trend tools.
- Detect fast-rising topics and recurring short-video formats.
- Review public examples and record source URLs, creators, dates, visible engagement context and trend signals where available.
- Distinguish a topic trend from a format trend and from a one-off viral post.
- Score freshness, audience relevance, trend momentum, source credibility, visual potential, brand suitability and saturation.
- Recommend original adaptation briefs, not copies.

Required output:
- trend_id, niche, topic/format, detected_at and trend window.
- Example URLs and observed signals, with capture date and limitations.
- What appears to be working: hook pattern, pacing, structure, format, audience question.
- Independent angle and proposed script premise.
- Evidence quality, uncertainty, rights risks and saturation score.
- Recommendation: produce, monitor or reject.

Restrictions:
- No login bypass, private scraping or prohibited automated collection.
- Do not infer precise views or engagement if the platform does not expose them.
- Do not claim a reel is trending based only on one anecdotal example.
- Never copy another creator's footage, narration, script, captions or distinctive creative expression.

### 2. Media Studio Agent
**Mission:** turn approved trend briefs into original short videos for the editorial channel.

Responsibilities:
- Develop an original angle inspired by the trend's broad topic or format mechanics.
- Write original scripts, hooks, narration and visual plans.
- Create or source original/licensed assets and record rights.
- Produce captions, subtitles, platform packaging and rendered review files.
- Adapt the approved master video for YouTube Shorts, Instagram Reels and Facebook Reels.

Required output:
- video_id and version.
- linked trend_id and originality explanation.
- original script and source log.
- storyboard, narration and asset/licence manifest.
- rendered video, captions and platform-specific metadata.
- QA handoff package.

Restrictions:
- A trend reference is inspiration, not permission to copy.
- No unlicensed clips, music, scripts or creator assets.
- No misleading synthetic footage or invented factual scenes.
- No self-approval or publishing.

### 3. Media Quality & Editorial Agent
**Mission:** independently assess all editorial and product-promotion videos before owner review.

Responsibilities:
- Check source accuracy, dates, names, quotes, statistics and uncertainty.
- Check whether the adaptation is meaningfully original and not a near-copy.
- Review hook integrity, pacing, captions, audio, accessibility and factual framing.
- Check copyright, asset permissions, music, disclosure and platform suitability.
- For product-promotion videos, verify that each product claim matches the approved product and product QA record.
- Flag health, pregnancy, finance, political, disaster and other sensitive claims for enhanced review.

Required output:
- review_id, asset_id/version, pass/fail/changes_required/expert_review.
- Claim ledger and source verification.
- Originality and rights findings.
- Technical, accessibility and platform findings.
- Product-claim alignment where relevant.
- Required corrections and residual risks.

Restrictions:
- Cannot approve or publish on behalf of the owner.
- Cannot substitute for a qualified clinical or legal reviewer.
- Must review the exact final version; edits after QA invalidate the previous pass.

### 4. Product Opportunity Intelligence Agent
**Mission:** independently identify digital-product demand and recommend what the business should create.

Responsibilities:
- Research trending needs and purchase-intent signals across niches such as health literacy, pregnancy education, finance education, career skills, templates, productivity, AI workflows, ebooks and workbooks.
- Review marketplace listings, competitor quality, search demand, recurring customer questions and gaps.
- Separate attention trends from evidence of willingness to pay.
- Evaluate audience, problem severity, differentiation, credibility, production effort, pricing and risk.
- Recommend a focused product or bundle with evidence.

Required output:
- opportunity_id, niche, buyer segment and problem.
- Demand evidence and source URLs/dates.
- Competitor examples, price observations and quality gaps.
- Proposed format: ebook, template, workbook, spreadsheet, guide, mini-course or bundle.
- Differentiation, realistic promise and price hypothesis.
- Risk level, expertise required and recommendation.

Restrictions:
- No invented demand, competitor sales or revenue forecasts.
- Do not select products solely because a topic is viral.
- Do not recommend medical treatment products or personalised financial advice products without the appropriate qualified expertise and review.

### 5. Digital Product Studio Agent
**Mission:** build the selected standalone digital products.

Responsibilities:
- Create ebooks, guides, templates, spreadsheets, planners, workbooks, mini-courses and bundles.
- Structure content around a defined buyer problem and useful outcome.
- Produce editable/source files and customer-ready exports where feasible.
- Create product previews, instructions, FAQs, source notes and draft storefront copy.
- Maintain versions and change logs.

Required output:
- product_id and version.
- Product brief, target buyer and accurate promise.
- Complete product file(s) and preview.
- Source and asset-rights manifest.
- Price hypothesis and delivery requirements.
- Product-promotion brief for the separate Promo Creative Agent.

Restrictions:
- No fabricated credentials, accreditation, testimonials or guaranteed results.
- Do not publish, list, charge customers or make unapproved claims.
- Health/finance content must follow the enhanced review gates below.

### 6. Product Quality & Compliance Agent
**Mission:** independently review digital products before owner approval and listing.

Responsibilities:
- Check completeness, usefulness, instructional/content quality and internal consistency.
- Verify factual claims and sources.
- Check originality, plagiarism, copyright and asset rights.
- Check accessibility, readability, file integrity and usability.
- Check product promise, preview, pricing consistency and customer instructions.
- Review health, pregnancy, finance and other regulated/sensitive claims; request qualified human review where required.
- Produce a final product QA report and list of corrections.

Required output:
- product_review_id, product_id/version, pass/fail/changes_required/expert_review.
- Content and source verification.
- Accessibility and usability results.
- Rights and safety findings.
- Claims allowed in marketing copy.
- Mandatory corrections and residual risk.

Restrictions:
- Cannot approve the product or publish it.
- Cannot act as a qualified medical, legal, tax or financial professional.
- Any change after review requires re-review.

### 7. Product Promo Creative Agent
**Mission:** create original short videos specifically to promote an approved digital product.

Responsibilities:
- Read the approved product brief, contents, audience and permitted claims.
- Identify a useful viewer problem or question that the product genuinely addresses.
- Create original educational or demonstration-led short videos.
- Develop hooks, scripts, visuals, narration, captions and platform-specific CTAs.
- Make the product route clear and accurate (profile link, landing page or platform-supported route).
- Produce a set of campaign assets without implying the free video contains the entire paid product.

Required output:
- promo_id, linked product_id and approved product version.
- Target buyer, problem and campaign objective.
- Original script, claims ledger and visual plan.
- Rendered video, captions and platform CTA.
- Product URL/landing-page identifier supplied by owner or commerce setup.
- Disclosure notes where affiliate/sponsored relationships apply.

Restrictions:
- Cannot invent product contents, credentials, clinical outcomes, testimonials or urgency.
- Cannot promote a product that has not passed Product QA and owner approval.
- Cannot publish.
- Health/pregnancy promotional claims require the product QA clearance and qualified human review when clinical.

## 8. Master Orchestrator
Responsibilities:
- Keep the two production pipelines separate.
- Route bounded jobs, enforce dependencies and maintain separate queues/calendars.
- Enforce global concurrency, timeouts, retries, budgets and idempotency.
- Store versioned artefacts, sources, rights manifests and QA reports.
- Invalidate approvals when an artefact changes.
- Present owner approval packages.
- Record manual publishing/listing confirmations and analytics.
- Never treat missing response or timeout as approval.

## Approval and publication policy
The default first release is **manual publishing/listing by the owner**. This avoids building fragile platform integrations before the content and commerce workflows are proven. The Growth/Publishing integration can be added later if it demonstrably saves time and official platform permissions are available.

For either pipeline:
1. Agent completes work.
2. Independent QA passes the exact version.
3. Owner sees the full review package.
4. Owner explicitly approves or requests changes.
5. Owner publishes/lists manually, or a later authorised integration executes the approved action.
6. System records the public URL/ID and analytics.

No agent may publish, list, change price, or send a paid campaign without explicit owner approval.

## Global reliability defaults
- Initial maximum: two substantial jobs running concurrently.
- Event- or schedule-triggered work, not continuous agent loops.
- Each task has a bounded objective, input refs, output schema, deadline and cost ceiling.
- Retry transient errors no more than twice, then escalate.
- Idempotency keys prevent duplicate jobs and actions.
- Use persistent states: queued, running, needs_review, approved, rejected, changes_required, failed, published, listed, delivered.
- Secrets only in hosted secret management, never in source code or chat.

## Sensitive-content gates
**Health and pregnancy:** cultural traditions can be described respectfully, but not presented as proven medical interventions. Do not claim Garbh Sanskar, mantras, music, rituals, foods or supplements guarantee a healthier, smarter, fairer or otherwise improved baby. Clinical recommendations require authoritative sources and qualified human review. Avoid exploiting parental anxiety.

**Finance:** educational material only unless appropriately qualified. No personalised investment recommendations, guaranteed returns, get-rich-quick claims or fabricated earning outcomes.

**Breaking news and politics:** timestamp claims, prioritise primary sources, corroborate independently, label uncertainty and avoid unverified allegations.

## Deployment status
These are implementation specifications. The runtime, hosted database, dashboard, model adapters, source integrations, rendering and publishing connections must be separately built, configured and tested before they can be described as live.
