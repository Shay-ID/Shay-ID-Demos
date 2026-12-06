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
