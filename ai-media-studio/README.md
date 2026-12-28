# ExempliQ | Media & Commerce

ExempliQ is a browser-first AI-assisted business with two independent production pipelines and a shared Master Orchestrator.

## Pipeline A: Trending media
1. Media Trend Intelligence Agent identifies trending topics and short-video formats across permitted public sources and niches.
2. Media Studio Agent creates original short videos inspired by the topic or broad format mechanics.
3. Media Quality & Editorial Agent checks facts, originality, rights, accessibility and platform suitability.
4. Owner approves and publishes manually at first, or through a later authorised integration.

**We adapt ideas and formats, not copy or repost other creators' reels.**

## Pipeline B: Digital products
1. Product Opportunity Intelligence Agent researches buyer demand and market gaps independently from the media trends.
2. Digital Product Studio Agent creates ebooks, templates, workbooks, spreadsheets, guides, mini-courses and bundles.
3. Product Quality & Compliance Agent checks accuracy, usefulness, accessibility, rights and claims.
4. Owner approves and lists manually at first. Storefront automation is optional.

## Pipeline C: Product-specific promotion
A dedicated Product Promo Creative Agent creates original videos to promote products that have already passed Product QA and owner approval. Media QA checks the video; Product QA checks that its claims accurately represent the product. The owner approves the final campaign and destination link.

## Agent architecture
Seven specialists plus one Master Orchestrator:
1. Media Trend Intelligence.
2. Media Studio.
3. Media Quality & Editorial.
4. Product Opportunity Intelligence.
5. Digital Product Studio.
6. Product Quality & Compliance.
7. Product Promo Creative.
8. Master Orchestrator.

These are bounded, event-triggered jobs, not always-running agents. Initial global concurrency is capped at two substantial jobs.

## Revenue streams
1. Direct digital-product sales.
2. Relevant, disclosed affiliate commissions.
3. Sponsorships and brand partnerships as audience trust grows.
4. Platform-native monetisation after eligibility and acceptance.

The 90-day collected-revenue objective is INR 200,000-300,000, with INR 600,000 as a stretch target. These are goals, not guaranteed forecasts.

## Safety and quality
- No copying or reposting other creators' scripts, narration or footage.
- Breaking news requires timestamps and independent corroboration.
- Health and pregnancy claims require authoritative sources and qualified human review where clinical.
- Garbh Sanskar may be described as a cultural tradition, not a proven way to guarantee fetal health or intelligence.
- Finance content is educational, not personalised investment advice.
- No fake engagement or platform-policy bypass.
- No public release or product listing without explicit owner approval.

## Key documents
- [Agent specifications](agents/agent-specifications.md)
- [Two-pipeline workflow](agents/workflow.md)
- [Operating model](strategy/media-commerce-operating-model.md)
- [90-day scorecard](strategy/90-day-execution-scorecard.md)
- [Agent runtime scaffold](agent-runtime/README.md)

## Current implementation status
The repository includes strategy, agent specifications and an initial orchestration code scaffold. This is not yet a deployed multi-agent runtime, hosted dashboard, connected model workflow or live publishing integration. Those components require configuration, deployment and end-to-end tests.
