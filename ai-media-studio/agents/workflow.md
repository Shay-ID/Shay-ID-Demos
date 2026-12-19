# Two Independent Production Workflows

The system runs two independent pipelines, plus a product-promotion branch. All are coordinated by one Master Orchestrator and require explicit owner approval.

See [agent specifications](agent-specifications.md) for exact responsibilities and contracts.

## Pipeline A: Trending media videos

**Purpose:** identify trending topics and short-video formats, then create original videos that can attract a broad audience.

1. **Media Trend Intelligence Agent** scans permitted public sources and platform surfaces across selected niches.
2. It records example URLs, observed signals, capture dates, trend window, hook/format mechanics, saturation, source quality and an original angle.
3. The owner or configured editorial policy selects a trend brief.
4. **Media Studio Agent** creates an original script and video inspired by the topic or broad format pattern.
5. **Media Quality & Editorial Agent** checks facts, originality, rights, technical quality, accessibility and platform suitability.
6. Defects return to Media Studio for correction and a fresh QA pass.
7. The owner reviews the exact approved version and decides whether to publish manually.
8. The published URL and performance metrics are recorded for future trend scoring.

### Important distinction: adapt, do not copy
The system may learn from a trending reel's general hook structure, pacing, format or audience question. It must not download and repost the reel, copy its script, clone its narration, reuse its footage or imitate distinctive creative expression. Each new video must have an original script, meaningful new value and rights-cleared assets.

## Pipeline B: Independent digital products

**Purpose:** find products people have a reason to buy, then create useful products and bundles. This pipeline is not dependent on Pipeline A's topics.

1. **Product Opportunity Intelligence Agent** researches demand, buyer intent, marketplace competition, price points, customer questions and quality gaps across niches.
2. It submits an evidence-backed opportunity brief and recommended format.
3. The owner selects or rejects the opportunity.
4. **Digital Product Studio Agent** builds the ebook, template, workbook, spreadsheet, guide, mini-course or bundle.
5. **Product Quality & Compliance Agent** independently checks accuracy, usefulness, originality, sources, accessibility, rights, claims and file integrity.
6. Defects return to Product Studio for correction and a fresh QA pass.
7. The owner reviews the complete product, preview, QA report, sales copy and price hypothesis.
8. After approval, the owner may list the product manually. Automated listing is optional and can be added later.
9. The product URL, price, checkout test and delivery confirmation are recorded.

## Pipeline C: Product-specific promotional videos

**Purpose:** create a separate video campaign for an approved product, rather than inserting unrelated product advertising into editorial trend videos.

1. Product must have passed Product QA and owner approval.
2. **Product Promo Creative Agent** reads the approved product version, target buyer, genuine benefits and permitted claims.
3. It creates original educational, demonstration or problem/solution videos that give standalone value and explain why the product may help.
4. **Media Quality & Editorial Agent** checks video quality, factual accuracy, rights, platform rules and CTA.
5. **Product Quality & Compliance Agent** checks that promotional claims accurately match the approved product and that sensitive claims remain within the approved evidence.
6. The owner reviews and approves the final promo video and destination link.
7. The owner publishes manually or uses an authorised integration later.
8. Campaign IDs track profile visits, link clicks, product page sessions and purchases.

## What stays separate
- Media trends do not dictate product topics.
- Product research does not have to use viral media trends.
- Editorial trend videos do not carry unrelated product links.
- Product promotional videos have their own campaign queue and link to the exact approved product.
- Media analytics and product-sales analytics remain distinct, with a measurable bridge only for product campaigns.

## Publishing and listing
For the initial implementation, the owner can publish videos and list products manually after approval. This is deliberate: it reduces platform API permissions, account-security risks and development complexity. Automated publishing/listing is a later optional module, not a launch dependency.

## Daily/weekly rhythm
- Trend agent produces a ranked trend brief on a schedule and on major verified developments.
- Media Studio produces selected editorial videos from approved briefs.
- Product Opportunity agent produces a separate weekly product-demand shortlist.
- Product Studio works only on selected opportunities.
- Product Promo Creative creates campaign videos only after the product passes QA and owner approval.
- Each QA agent works independently of the creator it reviews.
- Owner reviews concise, complete approval packs rather than supervising every intermediate agent action.

## Release gates
- No trend evidence, no media brief.
- No original angle, no trend adaptation.
- No rights manifest or source log, no video QA pass.
- No independent QA pass, no owner approval.
- No owner approval, no public release or product listing.
- No product QA pass and owner approval, no promotional video.
- No product-claim verification, no product promotion.
- A changed file or claim invalidates its previous QA and approval.

## Sensitive topics
Health, pregnancy, finance, political and breaking-news content receives enhanced review. Garbh Sanskar may be discussed as an Indian cultural tradition, but no product or video may claim it guarantees fetal health, intelligence, complexion or developmental outcomes. Clinical recommendations require authoritative sources and qualified human review.
