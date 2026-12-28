function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function parseRssItems(xml, source, limit = 8) {
  const items = [];
  const matches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const item of matches.slice(0, limit)) {
    const field = (tag) => {
      const match = item.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + tag + ">", "i"));
      return match ? decodeXml(match[1].replace(/<[^>]+>/g, " ").trim()) : "";
    };
    const title = field("title");
    const link = field("link");
    const pubDate = field("pubDate");
    const description = field("description").slice(0, 1200);
    const trafficMatch = item.match(/<(?:[a-z0-9_-]+:)?approx_traffic>([\s\S]*?)<\/(?:[a-z0-9_-]+:)?approx_traffic>/i);
    const approxTraffic = trafficMatch ? decodeXml(trafficMatch[1].trim()) : null;
    if (title) items.push({ source, source_type: "google_trends_trending_now", title, link, published: pubDate, approx_traffic: approxTraffic, context: description });
  }
  return items;
}

function parseAtomEntries(xml, source, limit = 8) {
  const entries = [];
  const matches = xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  for (const entry of matches.slice(0, limit)) {
    const titleMatch = entry.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i);
    const linkMatch = entry.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i);
    const dateMatch = entry.match(/<published>([\s\S]*?)<\/published>/i) || entry.match(/<updated>([\s\S]*?)<\/updated>/i);
    const summaryMatch = entry.match(/<(?:summary|content)(?:\s[^>]*)?>([\s\S]*?)<\/(?:summary|content)>/i);
    const title = titleMatch ? decodeXml(titleMatch[1].replace(/<[^>]+>/g, " ").trim()) : "";
    if (title) entries.push({ source, title, link: linkMatch?.[1] || "", published: dateMatch?.[1] || "", context: summaryMatch ? decodeXml(summaryMatch[1].replace(/<[^>]+>/g, " ").slice(0,500)) : "" });
  }
  return entries;
}

async function fetchFeed(url, source, parser) {
  try {
    const response = await fetch(url, { headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml", "User-Agent": "ScienceStoryStudio/1.0 (trend discovery)" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return { source, ok: false, status: response.status, items: [] };
    const xml = await response.text();
    return { source, ok: true, items: parser(xml, source) };
  } catch (error) {
    return { source, ok: false, error: error?.name || "fetch_failed", items: [] };
  }
}

async function collectScienceSignals() {
  const feeds = [
    ["Google Trends US", "https://trends.google.com/trending/rss?geo=US", parseRssItems],
    ["Google Trends UK", "https://trends.google.com/trending/rss?geo=GB", parseRssItems],
    ["Google Trends Canada", "https://trends.google.com/trending/rss?geo=CA", parseRssItems],
    ["Google Trends Germany", "https://trends.google.com/trending/rss?geo=DE", parseRssItems],
    ["arXiv astronomy", "https://export.arxiv.org/api/query?search_query=cat:astro-ph.*&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries],
    ["arXiv quantum physics", "https://export.arxiv.org/api/query?search_query=cat:quant-ph&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries],
    ["arXiv neuroscience", "https://export.arxiv.org/api/query?search_query=cat:q-bio.NC&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries]
  ];
  const results = await Promise.all(feeds.map(([source, url, parser]) => fetchFeed(url, source, parser)));
  const collectedAt = new Date().toISOString();
  const items = results.flatMap(result => result.items).slice(0, 50).map((item, index) => ({ source_id: "S" + String(index + 1).padStart(3, "0"), ...item }));
  return {
    collected_at: collectedAt,
    feeds: results.map(({ source, ok, status, error, items }) => ({ source, ok, status: status || null, error: error || null, item_count: items.length })),
    items
  };
}

async function processQueuedJob(env) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) { console.error('Runner paused: missing SUPABASE_SERVICE_ROLE_KEY.'); return; }
  const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  let job = null;
  try {
    const list = await fetch(env.SUPABASE_URL + '/rest/v1/jobs?select=id,agent_id,capability,objective,payload,attempts&status=eq.queued&order=created_at.asc&limit=1', { headers });
    if (!list.ok) throw new Error('Could not read queue: ' + list.status);
    const rows = await list.json(); if (!rows.length) return; job = rows[0];
    const claim = await fetch(env.SUPABASE_URL + '/rest/v1/jobs?id=eq.' + job.id + '&status=eq.queued', { method: 'PATCH', headers, body: JSON.stringify({ status: 'running', started_at: new Date().toISOString(), attempts: (job.attempts || 0) + 1, updated_at: new Date().toISOString() }) });
    if (!claim.ok) throw new Error('Could not claim job: ' + claim.status);
    const claimed = await claim.json(); if (!claimed.length) return;
    const baseInstructions = [
      'You are a specialist agent in a private studio. Produce original, practical work for the assigned capability.',
      'Never claim to browse, verify facts, consult sources, generate media files, or publish unless those actions actually occurred.',
      'Never invent source titles, URLs, quotations, studies, dates, statistics, experts, or evidence. If you cannot establish a source from supplied material or reliable knowledge, write SOURCE NEEDED and give a concrete verification method.',
      'Separate established background knowledge from plausible leads and unverified claims. Do not present a plausible lead as a confirmed fact.',
      'Flag factual claims needing verification, copyright and rights risks, privacy concerns, and accessibility risks.',
      'Return work for human review only. Keep output concise and below 20,000 characters.'
    ];
    if (job.capability === 'trend_research') {
      baseInstructions.push(
        'For science trend-opportunity research, cover all three editorial pillars: space and astronomy; the human brain, body and consciousness; and physics, quantum science and counterintuitive experiments. Do not drift into war or general history unless the science is central.',
        'Do not claim a topic is currently trending or rising unless current platform or search-trend evidence is supplied in the input. If no live trend evidence is supplied, explicitly title the report SCIENCE CONTENT OPPORTUNITY SCAN, not TREND REPORT, and state that trend validation is pending.',
        'The live_trend_signals payload contains fetched Google Trends RSS items for the US, UK, Canada and Germany plus recent arXiv submissions in astronomy, quantum physics and neuroscience. Treat Google Trends items as search-interest signals only; do not infer video-platform popularity, view counts, or growth rates from them. Treat arXiv items as scientific discovery leads, not evidence of audience demand or proof that a paper is correct.',
        'Use only supplied feed entries as live evidence. Every scientific paper claim must cite its exact source ID in the form [[S001]], exact title and supplied URL. Every audience-demand claim must cite a Google Trends source ID and its supplied traffic bucket when present; otherwise write NO MEASURED DEMAND SIGNAL. Never cite arXiv as audience demand. A paper abstract supports only what it actually states. Do not infer sample sizes, causal effects, experimental outcomes or practical applications absent from the supplied abstract. If no relevant Google Trends items exist, state that trend validation is pending. Never fabricate trend metrics or sources.',
        'Separate audience-demand signals (Google Trends) from scientific novelty signals (arXiv). Rank opportunities by cross-market search signals where relevant, scientific relevance, curiosity, visual potential and evergreen appeal. Clearly identify which score dimensions are measured and which are editorial judgement.',
        'For each candidate, include: curiosity hook; scientific explanation; key factual claims; evidence status (SUPPORTED BY PROVIDED SOURCE, ESTABLISHED BACKGROUND KNOWLEDGE, or UNVERIFIED LEAD); source names only when genuinely known; SOURCE NEEDED where appropriate; concrete verification steps; audience appeal; 60-90 second concept; and risk note.',
        'Score each candidate from 1-5 for curiosity, visual potential, evergreen appeal, and production feasibility. Do not score current demand or competition without supplied trend data.',
        'Do not invent a source list to make a story look researched. Prefer fewer defensible ideas over sensational unsupported claims.'
      );
    }
    const trendSignals = job.capability === 'trend_research' ? await collectScienceSignals() : null;
    const enrichedPayload = { ...(job.payload || {}), ...(trendSignals ? { live_trend_signals: trendSignals } : {}) };
    const result = await env.AI.run(env.AI_MODEL, { messages: [{ role: 'system', content: baseInstructions.join(' ') }, { role: 'user', content: 'Agent: ' + job.agent_id + '\nCapability: ' + job.capability + '\nObjective:\n' + job.objective + '\nPayload and retrieved source signals:\n' + JSON.stringify(enrichedPayload) }], max_completion_tokens: 3000, chat_template_kwargs: { enable_thinking: false }, temperature: 0.3 });
    let output = extractModelText(result); if (!output) throw new Error('AI returned no usable text.');
    let evidenceAudit = null;
    if (job.capability === 'trend_research') {
      try {
        const audit = await env.AI.run(env.AI_MODEL, {
          messages: [
            { role: 'system', content: 'You are a strict evidence auditor. The source registry supplied by the system is the only allowed source of current evidence. For each candidate, check that cited source IDs exist and that claims are supported by the supplied title and abstract/context. Separate Google Trends search-interest signals from arXiv scientific submissions. Never treat an arXiv abstract as proof, peer review, or audience demand. Remove invented details, unsupported sample sizes, causal claims, statistics, and practical applications. Rewrite conservatively. Do not add sources from memory. Every paper citation must use the exact source ID in the form [[S001]] and exact supplied URL. End with an EVIDENCE AUDIT table listing each candidate, source IDs, unsupported claims removed or flagged, and SOURCE-TRACEABLE or NOT SOURCE-TRACEABLE. A traceable citation is not proof the claim is true.' },
            { role: 'user', content: 'SOURCE REGISTRY:\n' + JSON.stringify(trendSignals.items) + '\n\nDRAFT REPORT:\n' + output }
          ],
          max_completion_tokens: 3000,
          chat_template_kwargs: { enable_thinking: false },
          temperature: 0.1
        });
        const audited = extractModelText(audit);
        if (audited) output = audited;
      } catch (auditError) {
        evidenceAudit = { reference_check: 'AUDIT_UNAVAILABLE', audit_error: auditError?.name || 'audit_failed' };
      }
      const citedIds = [...new Set([...output.matchAll(/\[\[(S\d{3})\]\]/g)].map(match => match[1]))];
      const validIds = new Set(trendSignals.items.map(item => item.source_id));
      const invalidIds = citedIds.filter(id => !validIds.has(id));
      const citedUrls = trendSignals.items.filter(item => item.link && output.includes(item.link)).map(item => item.source_id);
      evidenceAudit = {
        cited_source_ids: citedIds,
        invalid_source_ids: invalidIds,
        source_urls_present: citedUrls,
        source_registry_count: trendSignals.items.length,
        reference_check: invalidIds.length ? 'BLOCKED_INVALID_SOURCE_IDS' : !citedIds.length ? 'BLOCKED_NO_SOURCE_IDS' : citedUrls.length < citedIds.length ? 'BLOCKED_MISSING_SOURCE_URLS' : 'SOURCE_IDS_AND_URLS_MATCH_REGISTRY_NOT_FACT_VERIFIED'
      };
      output += '\n\n---\n### Automated evidence gate\n- Reference check: ' + evidenceAudit.reference_check +
        '\n- Source IDs cited: ' + (citedIds.join(', ') || 'None') +
        '\n- Invalid source IDs: ' + (invalidIds.join(', ') || 'None') +
        '\n- Matching source URLs included: ' + (citedUrls.join(', ') || 'None') +
        '\n- This checks citation traceability only. It does not independently establish scientific truth, peer review, or publication readiness. Human editorial fact-check remains required.';
    }
    const save = await fetch(env.SUPABASE_URL + '/rest/v1/jobs?id=eq.' + job.id, { method: 'PATCH', headers, body: JSON.stringify({ status: 'needs_review', result: { output, agent_id: job.agent_id, model: env.AI_MODEL, usage: result?.usage || null, trend_signal_metadata: trendSignals ? { collected_at: trendSignals.collected_at, feeds: trendSignals.feeds, item_count: trendSignals.items.length, evidence_audit: evidenceAudit } : null }, finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), error_message: null }) });
    if (!save.ok) throw new Error('Could not save job result: ' + save.status);
  } catch (error) {
    console.error('Background job failed:', error?.message || String(error));
    if (job?.id) { try { await fetch(env.SUPABASE_URL + '/rest/v1/jobs?id=eq.' + job.id, { method: 'PATCH', headers, body: JSON.stringify({ status: 'failed', error_message: 'Background agent failed. Check Worker logs before retrying.', finished_at: new Date().toISOString(), updated_at: new Date().toISOString() }) }); } catch (ignored) {} }
  }
}
const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

function extractModelText(result) {
  const candidates = [
    result?.response,
    result?.output_text,
    result?.choices?.[0]?.message?.content,
    result?.result?.response,
    result?.result?.output_text,
    result?.result?.choices?.[0]?.message?.content,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    if (Array.isArray(candidate)) {
      const text = candidate
        .map((part) => typeof part === "string" ? part : part?.text)
        .filter((part) => typeof part === "string")
        .join("\n")
        .trim();
      if (text) return text;
    }
  }
  return "";
}

function allowedOrigins(env) {
  return new Set([
    env.ALLOWED_ORIGIN,
    env.ALLOWED_PREVIEW_ORIGIN,
  ].filter(Boolean));
}

function corsHeaders(origin, env) {
  if (!origin || !allowedOrigins(env).has(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(processQueuedJob(env));
  },
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = allowedOrigins(env);
    const cors = corsHeaders(origin, env);

    if (request.method === "OPTIONS") {
      if (!allowed.has(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }

    if (origin && !allowed.has(origin)) {
      return json({ error: "Origin not allowed." }, 403);
    }

    const url = new URL(request.url);
    if (url.pathname !== "/v1/generate") return json({ error: "Not found." }, 404, cors);
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, cors);

    const authorization = request.headers.get("Authorization") || "";
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) return json({ error: "Sign in is required." }, 401, cors);

    // Validate the user's Supabase access token with Supabase Auth itself.
    let authResponse;
    try {
      authResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
        headers: {
          apikey: env.SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${match[1]}`,
        },
      });
    } catch {
      return json({ error: "Authentication service is temporarily unavailable." }, 503, cors);
    }

    if (!authResponse.ok) return json({ error: "Your session is invalid or expired. Please sign in again." }, 401, cors);

    const user = await authResponse.json();
    if (!user?.id || user.id !== env.OWNER_USER_ID) {
      return json({ error: "This workspace is restricted to its owner." }, 403, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Request body must be valid JSON." }, 400, cors);
    }

    const objective = typeof body?.objective === "string" ? body.objective.trim() : "";
    const agentId = typeof body?.agent_id === "string" ? body.agent_id : "media_studio";
    if (objective.length < 12 || objective.length > 35000) {
      return json({ error: "Please provide an objective between 12 and 35,000 characters." }, 400, cors);
    }

    const allowedAgents = new Set([
      "media_trend_intelligence",
      "media_studio",
      "media_quality",
      "product_opportunity_intelligence",
      "digital_product_studio",
      "product_quality",
      "product_promo_creative",
    ]);
    if (!allowedAgents.has(agentId)) return json({ error: "Unknown agent." }, 400, cors);

    const systemPrompt = [
      "You are an assistant inside a private media and digital-commerce studio.",
      "Create original, useful work. Do not imitate a living creator or reproduce copyrighted text.",
      "Do not claim to browse, verify facts, or consult sources unless evidence is supplied in the prompt.",
      "Clearly label factual claims that need external verification. Never invent citations, URLs, statistics, or research.",
      "Respect safety, privacy, accessibility, and intellectual-property requirements.",
      "Return a practical, well-structured result suitable for human review. Do not publish or take external actions.",
    ].join(" ");

    try {
      const result = await env.AI.run(env.AI_MODEL, {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Agent: ${agentId}\n\nObjective:\n${objective}` },
        ],
        max_completion_tokens: 3000,
        chat_template_kwargs: { enable_thinking: false },
        temperature: 0.6,
      });

      const output = extractModelText(result);
      if (!output) return json({ error: "The AI model responded, but no usable text was returned. Please retry once; if it repeats, check the model response format in Cloudflare." }, 502, cors);

      return json({
        output,
        agent_id: agentId,
        model: env.AI_MODEL,
        review_required: true,
        usage: result?.usage ?? null,
      }, 200, cors);
    } catch {
      // Do not expose provider internals or credentials to the browser.
      return json({ error: "AI generation is temporarily unavailable. Check the Cloudflare Workers AI usage and model availability." }, 503, cors);
    }
  },
};
