# AI Media & Commerce Network: Operating Model

## Business structure
One business, one Master Orchestrator, two independent production pipelines and a separate product-promotion branch.

<pre>
MASTER ORCHESTRATOR
|
|-- PIPELINE A: MEDIA
|   Trend Intelligence -> Media Studio -> Media QA -> OWNER APPROVAL -> Publish
|
|-- PIPELINE B: DIGITAL PRODUCTS
|   Product Opportunity Intelligence -> Product Studio
|   -> Product QA -> OWNER APPROVAL -> List / Deliver
|
|-- PIPELINE C: PRODUCT PROMOTION
    Approved Product -> Promo Creative -> Media QA
    + Product-claim QA -> OWNER APPROVAL -> Publish with product route
</pre>

The pipelines share infrastructure, source standards, security, approval records and analytics. They do not share a mandatory editorial calendar or product funnel.

## Commercial objectives
First 90 days:
- Minimum cumulative collected-revenue objective: INR 200,000-300,000.
- Stretch objective: INR 600,000.
- Longer-term milestone: INR 100,000 monthly collected revenue, then grow.

These are goals, not forecasts or guarantees. Count settled receipts separately from gross orders, pending payouts and estimates.

## Pipeline A: Trend-led media
### Purpose
Build a global English-language audience through original short videos inspired by trending topics and successful broad content formats across selected niches.

### Trend intelligence
The Media Trend Intelligence Agent scans permitted public sources, search trends, official releases and public platform examples. It identifies:
- Topics gaining momentum.
- Recurring short-video formats and hook patterns.
- Audience questions and knowledge gaps.
- Emerging niche conversations.
- Saturation, source quality and risk.

A trend report must include example links, capture timestamps, observed signals and limitations. Do not invent engagement numbers or imply one viral reel proves a durable trend.

### Adaptation rule
We study the *principle* of a trend: topic, format, pacing, hook structure or audience question. We create a new script, new narrative, new visuals and original value. We do not copy or repost another creator's reel, script, narration, distinctive expression or footage. All third-party assets require appropriate rights.

### Editorial coverage
Possible niches include world events, science and technology, business, history, culture, health literacy, entertainment and other evidence-supported topics. Maintain a coherent channel promise and recurring series. Split into separate channels only when audience data supports it.

### Media production and QA
Media Studio creates original 30-60 second videos, usually no more than 90 seconds. Media Quality & Editorial independently checks facts, originality, rights, captions, audio, accessibility, sensitive-topic handling and platform suitability.

### Distribution
The same approved master can be adapted for YouTube Shorts, Instagram Reels and Facebook Reels. Each platform gets native packaging and a CTA that reflects its real link behaviour. Publishing can be manual by the owner at first.

## Pipeline B: Independent digital products
### Purpose
Find what customers may actually buy, then build standalone products. This pipeline is independent of the topics selected by the media team.

### Product opportunity intelligence
The Product Opportunity Intelligence Agent researches:
- Buyer problems and search intent.
- Marketplaces and competitor products.
- Price ranges and quality gaps.
- Evidence of purchase intent, not merely social engagement.
- Product formats such as ebooks, templates, spreadsheets, workbooks, guides, mini-courses and bundles.
- Credibility, risk, production effort and maintenance.

It should explore niches such as health literacy, pregnancy education, personal finance education, career skills, AI workflows, productivity and professional templates. These are research areas, not automatic product endorsements.

### Product creation
The Digital Product Studio Agent builds the selected product with a clear audience, useful outcome, original content, references, preview, customer instructions and accurate sales copy.

### Product quality control
The Product Quality & Compliance Agent independently checks completeness, factual accuracy, sources, originality, accessibility, rights, safety, claims and file integrity. It can return the product for revisions but cannot approve it for sale.

### Listing and delivery
After QA passes, the owner reviews and approves the exact product version, preview, price and listing copy. The owner may list manually. Automated storefront integration is optional and should be added only after the product workflow is stable and payment/delivery tests pass.

## Pipeline C: Product-specific promotional videos
A separate Product Promo Creative Agent creates original videos for approved products. It does not simply attach product links to unrelated trending reels.

Each promotional video must:
- Refer to an approved product and exact version.
- Target the actual buyer and a problem the product addresses.
- Provide useful standalone information or a clear demonstration.
- Make only claims supported by the product and its evidence.
- Use a platform-appropriate CTA and tested product destination.
- Be reviewed by Media QA for video quality and by Product QA for product-claim accuracy.
- Receive owner approval before publication.

For example, an approved pregnancy education guide may have its own educational promotional videos. A world-news reel about an earthquake must not be used to sell that pregnancy guide.

## Product promotion link paths
Do not assume every caption URL is clickable.
- YouTube Shorts: use the channel profile link or other currently eligible clickable route.
- Instagram Reels: use the profile link and Story link sticker.
- Facebook: use the Page website/action button or currently supported commerce features.
Use tracked destinations and test the route from a separate viewer account before launching a campaign.

## Agent architecture
Seven specialists plus the Master Orchestrator:
1. Media Trend Intelligence Agent.
2. Media Studio Agent.
3. Media Quality & Editorial Agent.
4. Product Opportunity Intelligence Agent.
5. Digital Product Studio Agent.
6. Product Quality & Compliance Agent.
7. Product Promo Creative Agent.
8. Master Orchestrator.

This is eight logical roles, not eight continuously running processes. Work is scheduled or event-triggered, with bounded jobs and a maximum of two substantial concurrent tasks initially.

## Approval policy
- Media: Media QA pass -> owner approval -> manual publishing (initial default).
- Product: Product QA pass -> owner approval -> manual listing (initial default).
- Product promo: Media QA pass + Product QA claim check -> owner approval -> publishing.
- No agent approves its own work.
- A file change invalidates previous QA and approval.
- Silence or timeout is never approval.

## Monetisation priorities
1. Direct digital-product sales.
2. Relevant, disclosed affiliate recommendations.
3. Sponsorships after audience credibility and measurable reach.
4. Platform-native monetisation after account eligibility and acceptance.

Do not plan the 90-day target around assumed per-view payments. Platform monetisation is conditional and external.

## Sensitive-content safeguards
Health and pregnancy material must separate cultural tradition, preliminary evidence and established clinical guidance. Garbh Sanskar can be described respectfully as an Indian cultural tradition, but no video or product may claim it guarantees a healthier, smarter, fairer or otherwise improved baby. Clinical recommendations require authoritative sources and qualified human review. Do not exploit parental anxiety.

Finance material is educational, not personalised investment advice. No guaranteed returns, get-rich-quick claims or invented earnings.

Breaking news requires timestamps, primary sources where possible and independent corroboration. Do not publish unverified allegations or speculate about disaster causes or casualties.

## 90-day scorecard
Measure media output, retention, shares, saves, subscribers and geography separately from product page visits, checkout starts, completed orders, refunds, fees and settled receipts. Attribute product sales to promotional campaigns only when tracked evidence supports the link.
