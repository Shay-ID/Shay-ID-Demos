import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createClient } from "../../../lib/supabase/server";

const allowedAgents = new Set([
  "media_trend_intelligence",
  "media_studio",
  "media_quality",
  "product_opportunity_intelligence",
  "digital_product_studio",
  "product_quality",
  "product_promo_creative"
]);

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Database connection is not configured." }, { status: 503 });

  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = process.env.OWNER_USER_ID;
  if (authError || !claims?.claims?.sub || !ownerId || claims.claims.sub !== ownerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("jobs")
    .select("id, task_id, agent_id, capability, objective, payload, status, result, error_message, scheduled_at, created_at, finished_at")
    .eq("owner_id", ownerId)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: "Unable to load the job queue." }, { status: 500 });
  return NextResponse.json({ jobs: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Database connection is not configured." }, { status: 503 });

  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = process.env.OWNER_USER_ID;
  if (authError || !claims?.claims?.sub || !ownerId || claims.claims.sub !== ownerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const agentId = String(body.agent_id ?? "");
  const capability = String(body.capability ?? "");
  const objective = String(body.objective ?? "").trim();
  if (!allowedAgents.has(agentId) || !/^[a-z][a-z0-9_]{2,63}$/.test(capability) || objective.length < 12 || objective.length > 35000) {
    return NextResponse.json({ error: "Choose a valid workflow and provide an objective between 12 and 35,000 characters." }, { status: 400 });
  }

  const taskId = randomUUID();
  const { data, error } = await supabase.from("jobs").insert({
    owner_id: ownerId,
    task_id: taskId,
    idempotency_key: randomUUID(),
    agent_id: agentId,
    capability,
    objective,
    payload: body.payload && typeof body.payload === "object" && !Array.isArray(body.payload) ? body.payload : {},
    status: "queued",
    max_attempts: 2,
    max_cost: 0
  }).select("id, task_id, agent_id, capability, objective, status, created_at").single();

  if (error) return NextResponse.json({ error: "The job could not be queued. Confirm the Supabase schema has been applied." }, { status: 500 });
  return NextResponse.json({ job: data, message: "Job added to the owner queue. The scheduled runner will check for it automatically; execution must be verified." }, { status: 201 });
}


export async function PATCH(request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Database connection is not configured." }, { status: 503 });

  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = process.env.OWNER_USER_ID;
  if (authError || !claims?.claims?.sub || !ownerId || claims.claims.sub !== ownerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

  if (body.action !== "approve" || typeof body.job_id !== "string") {
    return NextResponse.json({ error: "Unsupported approval action." }, { status: 400 });
  }

  const { data: pending, error: pendingError } = await supabase
    .from("jobs")
    .select("id, payload, result")
    .eq("id", body.job_id)
    .eq("owner_id", ownerId)
    .eq("status", "needs_review")
    .maybeSingle();

  if (pendingError) return NextResponse.json({ error: "Approval could not be validated." }, { status: 500 });
  if (!pending) return NextResponse.json({ error: "This item is no longer awaiting approval." }, { status: 409 });
  if (pending.payload?.pipeline?.id === "daily_science_video") {
    const result = pending.result ?? {};
    const expectedScenes = result.pipeline?.scene_count ?? result.visual_asset_metadata?.scene_count ?? 0;
    const allScenesReady = result.pipeline?.qa_gate === "PASS"
      && result.pipeline?.visual_assets_generated === true
      && expectedScenes >= 4 && expectedScenes <= 8
      && Array.isArray(result.assets) && result.assets.length === expectedScenes;
    if (!allScenesReady || result.video_render_status !== "ready" || !result.video_storage_path) {
      return NextResponse.json({ error: "This video cannot be approved until editorial QA passes, every planned scene is ready, and the cloud-rendered MP4 is complete." }, { status: 409 });
    }
  }

  const { data, error } = await supabase
    .from("jobs")
    .update({ status: "approved", updated_at: new Date().toISOString() })
    .eq("id", body.job_id)
    .eq("owner_id", ownerId)
    .eq("status", "needs_review")
    .select("id, status")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Approval could not be saved." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "This item is no longer awaiting approval." }, { status: 409 });
  return NextResponse.json({ job: data, message: "Owner approval recorded. YouTube upload, when configured, remains a separate owner-triggered action. No platform post has been made." });
}
