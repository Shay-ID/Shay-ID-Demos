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
        'For each candidate, include: curiosity hook; scientific explanation; key factual claims; evidence status (SUPPORTED BY PROVIDED SOURCE, ESTABLISHED BACKGROUND KNOWLEDGE, or UNVERIFIED LEAD); source names only when genuinely known; SOURCE NEEDED where appropriate; concrete verification steps; audience appeal; 60-90 second concept; and risk note.',
        'Score each candidate from 1-5 for curiosity, visual potential, evergreen appeal, and production feasibility. Do not score current demand or competition without supplied trend data.',
        'Do not invent a source list to make a story look researched. Prefer fewer defensible ideas over sensational unsupported claims.'
      );
    }
    const result = await env.AI.run(env.AI_MODEL, { messages: [{ role: 'system', content: baseInstructions.join(' ') }, { role: 'user', content: 'Agent: ' + job.agent_id + '\nCapability: ' + job.capability + '\nObjective:\n' + job.objective + '\nPayload:\n' + JSON.stringify(job.payload || {}) }], max_completion_tokens: 3000, chat_template_kwargs: { enable_thinking: false }, temperature: 0.3 });
    const output = extractModelText(result); if (!output) throw new Error('AI returned no usable text.');
    const save = await fetch(env.SUPABASE_URL + '/rest/v1/jobs?id=eq.' + job.id, { method: 'PATCH', headers, body: JSON.stringify({ status: 'needs_review', result: { output, agent_id: job.agent_id, model: env.AI_MODEL, usage: result?.usage || null }, finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), error_message: null }) });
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
        .join("\\n")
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
