# Sunday Launch Implementation Plan

Target launch: Sunday, 20 December 2026 (India time).

## Launch definition

A truthful Sunday launch means:
- One live digital storefront with at least one complete, useful product.
- Payment processor connected and verified for the seller's country and intended buyer markets.
- A successful test purchase or processor-supported test checkout, plus verified file delivery/refund/support instructions.
- One finished short-form video reviewed and explicitly approved before public posting.
- A browser-accessible command dashboard showing products, media jobs, approvals and system status.
- The first agent workflow operating with controlled concurrency.

It does not mean a fully autonomous, fault-proof, 24/7 multi-platform media company. That requires further account approvals, API access, testing and operational evidence.

## Reduced agent architecture

Use five multitasking specialist agents plus one Master Orchestrator. The previous 15 roles become capabilities, not independent always-on processes.

1. Intelligence Agent
   - Trend discovery, global audience intelligence, niche research, competitor analysis, demand and willingness-to-pay signals, source discovery and opportunity scoring.
2. Media Studio Agent
   - Story development, scripts, creative direction, visual planning, asset sourcing and rights metadata, narration, video assembly, captions and platform packaging.
3. Learning Product Agent
   - Product briefs, learner analysis, instructional design, lessons, assessments, workbooks, accessible PDFs, source lists and draft sales pages.
4. Growth & Commerce Agent
   - Store listings, pricing tests, campaign plans, publishing tasks, customer acquisition experiments, product delivery checks, analytics, attribution and revenue reporting.
5. Independent Quality & Compliance Agent
   - Factual review, source verification, originality, copyright/licensing, accessibility, medical/financial safeguards, platform-policy checks and release QA.
6. Master Orchestrator
   - Job queue, dependencies, scheduling, retry limits, cost ceilings, audit events, notifications, approval gates and recovery.

## Workload controls

- Initial maximum concurrency: two jobs total; one per business engine where practical.
- One agent invocation performs one bounded task and returns a structured result.
- Use a persistent job queue and explicit states: queued, running, needs_review, approved, rejected, failed, published, delivered.
- Maximum two retries for transient failures; then mark failed and notify owner.
- Use idempotency keys to prevent duplicate product listings, uploads and customer deliveries.
- Enforce per-task timeout, per-day model budget and maximum output size.
- Do not run agents continuously. Trigger on schedule, queue events or owner action.
- QA must be independent of the agent that created the asset.
- Owner approval is required for every public video and every paid product. No approval by silence or timeout.

## Browser-first technical approach

The owner should not need to install Python, Node.js, FFmpeg or a local database.

Proposed hosted stack:
- GitHub: source code, version history and deployment trigger.
- Vercel: browser-accessible dashboard hosting.
- Supabase: hosted Postgres, authentication, storage and server-side functions.
- Server-side JavaScript/TypeScript functions: agent orchestration and integrations.
- FFmpeg on a hosted worker only if/when rendering workload requires it; do not render on the owner's old laptop.
- One model API provider initially, with strict usage caps. ChatGPT subscription does not include API usage; API billing is separate.
- Secrets stored only in Vercel/Supabase/GitHub secret settings, never in source files or browser code.

The exact stack is conditional on account eligibility, free-tier limits and successful deployment tests. Do not promise unlimited free compute, storage or model calls.

## Dashboard MVP

- Login and owner-only access.
- Executive overview with queued/running/failed jobs and today's approvals.
- Separate Media and Products workspaces.
- Video review: MP4, script, source log, rights manifest, captions, QA report and approve/reject/revise.
- Product review: opportunity evidence, learner, outcomes, full product preview, sources, QA, sales copy, price and delivery details.
- Calendar, job history, audit log and system health.
- Revenue table separates gross sales, platform fees, payment fees, refunds, taxes, costs and net receipts.
- Approval decisions include owner identity, timestamp and asset version/hash.

## Storefront and PayPal policy

- PayPal is the required payment rail for international sales, subject to Indian PayPal KYC, PAN, bank account, business description and RBI purpose-code requirements.
- PayPal India cannot receive domestic payments from Indian buyers. Therefore PayPal-only checkout cannot serve Indian customers paying from India.
- Do not choose a purpose code by guesswork; the owner must select the accurate code for the actual export/payment category with PayPal or a qualified tax/accounting professional.
- Beacons can connect PayPal and sell digital downloads. Its Free and Creator plans charge 9% seller fees; Creator Plus is listed at $30/month with 0% Beacons seller fee, before PayPal processing fees.
- Payhip supports downloads and courses, has a free plan with a 5% platform fee, and supports PayPal; its help documentation notes Indian PayPal domestic-payment limitations and suggests Razorpay/PayU for Indian customers.
- Gumroad is a fallback for global digital sales; direct-link fees are 10% + $0.50, Discover sales 30%. Its help documentation says new India-based accounts may not be offered bank payouts and may need PayPal; PayPal payouts carry a 2% fee.
- Lemon Squeezy is not a new-store option: it stopped accepting new signups in November 2026 and plans to stop processing transactions on 31 March 2027.
- Do not subscribe to a paid storefront plan until the free account, PayPal connection and test transaction work. Compare fees again at real sales volume.

## Sunday scope

Must-have:
1. Seller PayPal account ready and verified.
2. One selected storefront configured.
3. One complete, reviewed digital product listed.
4. International checkout and delivery tested.
5. One approved short video ready to publish.
6. Browser dashboard MVP showing jobs and approvals.
7. Written support, refund, privacy and product-delivery information.

Can be deferred:
- Fully automatic publishing to every social platform.
- Automated customer email sequences.
- Multiple product categories and multiple storefronts.
- Advanced AI video generation.
- Unattended high-volume agent operation.
- Automated tax advice or medical review.

## Owner tasks

The owner only needs to:
1. Confirm PayPal Business/personal account status and complete required KYC directly with PayPal.
2. Create/verify the selected storefront account.
3. Provide the accurate business details, legal seller identity, support email and refund terms.
4. Connect PayPal through the storefront's official authorization flow.
5. Add API keys only through provider secret settings when requested; never paste them into chat or GitHub files.
6. Review and approve the finished product and video.
7. Complete a real low-value test purchase where permitted, then refund it if appropriate.

## Go-live acceptance tests

- Login is private; no public dashboard data exposure.
- Only the owner can approve or publish.
- A rejected asset cannot be published.
- Repeated job triggers do not create duplicate outputs.
- A failed job can be retried without corrupting state.
- Product checkout works for an eligible international buyer.
- PayPal receipt and Indian bank settlement path are verified.
- Download delivery works after payment.
- Refund/support information is visible before purchase.
- Video export plays correctly, has captions and rights/source records.
- Actual revenue and fees are recorded from processor/store data, not estimates.

## Explicit limitations

- No guarantee of a sale on launch day.
- No guaranteed platform monetization or organic reach.
- API model calls, hosting and storage may incur charges.
- Free-tier terms can change and may impose usage, sleep or concurrency limits.
- Platform account approval, payment KYC and API permissions are external dependencies.
- Public launch must be blocked if payment, delivery, security or approval tests fail.
