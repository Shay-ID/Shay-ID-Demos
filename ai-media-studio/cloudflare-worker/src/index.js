const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers },
  });

function corsHeaders(origin, allowedOrigin) {
  if (!origin || origin !== allowedOrigin) return {};
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env.ALLOWED_ORIGIN);

    if (request.method === "OPTIONS") {
      if (origin !== env.ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: cors });
    }

    if (origin && origin !== env.ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
    const url = new URL(request.url);
    if (url.pathname !== "/v1/generate") return json({ error: "Not found." }, 404, cors);
    if (request.method !== "POST") return json({ error: "Method not allowed." }, 405, cors);

    const match = (request.headers.get("Authorization") || "").match(/^Bearer\\s+(.+)$/i);
    if (!match) return json({ error: "Sign in is required." }, 401, cors);

    let authResponse;
    try {
      authResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${match[1]}` },
      });
    } catch {
      return json({ error: "Authentication service is temporarily unavailable." }, 503, cors);
    }
    if (!authResponse.ok) return json({ error: "Your session is invalid or expired. Please sign in again." }, 401, cors);
    const user = await authResponse.json();
    if (!user?.id || user.id !== env.OWNER_USER_ID) return json({ error: "This workspace is restricted to its owner." }, 403, cors);

    let body;
    try { body = await request.json(); } catch { return json({ error: "Request body must be valid JSON." }, 400, cors); }
    const objective = typeof body?.objective === "string" ? body.objective.trim() : "";
    const agentId = typeof body?.agent_id === "string" ? body.agent_id : "media_studio";
    if (objective.length < 12 || objective.length > 3000) return json({ error: "Please provide an objective between 12 and 3,000 characters." }, 400, cors);

    const allowedAgents = new Set(["media_trend_intelligence","media_studio","media_quality","product_opportunity_intelligence","digital_product_studio","product_quality","product_promo_creative"]);
    if (!allowedAgents.has(agentId)) return json({ error: "Unknown agent." }, 400, cors);

    const systemPrompt = "You are an assistant inside a private media and digital-commerce studio. Create original useful work. Do not imitate living creators or reproduce copyrighted text. Do not claim to browse or verify facts unless evidence is supplied. Label factual claims needing external verification. Never invent citations, URLs, statistics, or research. Respect safety, privacy, accessibility, and intellectual-property requirements. Return practical structured work for human review. Never publish or take external actions.";
    try {
      const result = await env.AI.run(env.AI_MODEL, {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Agent: ${agentId}\n\nObjective:\n${objective}` },
        ],
        max_tokens: 1200,
        temperature: 0.6,
      });
      const output = result?.response ?? result?.choices?.[0]?.message?.content ?? "";
      if (!output) return json({ error: "The AI provider returned an empty response." }, 502, cors);
      return json({ output, agent_id: agentId, model: env.AI_MODEL, review_required: true, usage: result?.usage ?? null }, 200, cors);
    } catch {
      return json({ error: "AI generation is temporarily unavailable. Check Workers AI usage and model availability." }, 503, cors);
    }
  },
};
