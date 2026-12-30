import { shouldEnqueueDailySciencePipeline, dailyScienceIdempotencyKey } from "./scheduler.mjs";

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function parseRssItems(xml, source, limit = 8, sourceType = "google_trends_trending_now") {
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
    if (title) items.push({ source, source_type: sourceType, title, link, published: pubDate, approx_traffic: approxTraffic, context: description });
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

async function fetchFeed(url, source, parser, sourceType) {
  try {
    const response = await fetch(url, { headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml", "User-Agent": "ScienceStoryStudio/1.0 (trend discovery)" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) return { source, ok: false, status: response.status, items: [] };
    const xml = await response.text();
    return { source, ok: true, items: parser(xml, source, 8, sourceType) };
  } catch (error) {
    return { source, ok: false, error: error?.name || "fetch_failed", items: [] };
  }
}

async function collectScienceSignals(env, headers, topicRequest = null) {
  const feeds = [
    ["Google Trends US", "https://trends.google.com/trending/rss?geo=US", parseRssItems],
    ["Google Trends UK", "https://trends.google.com/trending/rss?geo=GB", parseRssItems],
    ["Google Trends Canada", "https://trends.google.com/trending/rss?geo=CA", parseRssItems],
    ["Google Trends Germany", "https://trends.google.com/trending/rss?geo=DE", parseRssItems],
    ["arXiv astronomy", "https://export.arxiv.org/api/query?search_query=cat:astro-ph.*&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries],
    ["arXiv quantum physics", "https://export.arxiv.org/api/query?search_query=cat:quant-ph&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries],
    ["arXiv neuroscience", "https://export.arxiv.org/api/query?search_query=cat:q-bio.NC&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries]
  ];
  if (topicRequest?.topic) {
    const encoded = encodeURIComponent(String(topicRequest.topic).trim().slice(0, 1200));
    feeds.push(["Google News topic search", "https://news.google.com/rss/search?q=" + encoded + "&hl=en-US&gl=US&ceid=US:en", parseRssItems, "google_news_topic_search"]);
    feeds.push(["arXiv topic search", "https://export.arxiv.org/api/query?search_query=all:" + encoded + "&start=0&max_results=8&sortBy=submittedDate&sortOrder=descending", parseAtomEntries, "arxiv_topic_search"]);
  }
  const results = await Promise.all(feeds.map(async ([source, url, parser, sourceType]) => {
    const service = source.startsWith("Google Trends") ? "google_trends_feed_requests" : source.startsWith("Google News") ? "google_news_feed_requests" : "arxiv_feed_requests";
    const limit = source.startsWith("Google Trends") ? 4 : source.startsWith("Google News") ? 1 : source === "arXiv topic search" ? 4 : 3;
    try {
      await reserveDailyQuota(env, headers, service, 1, limit);
    } catch (error) {
      // Exhausting one feed's allowance must not block unrelated feeds.
      // Reservation-system failures still stop the job safely.
      if (error?.name !== "QuotaLimitError") throw error;
      return { source, ok: false, error: "quota_exhausted", quota_reset_at: error.resetAt, items: [] };
    }
    return fetchFeed(url, source, parser, sourceType);
  }));
  const collectedAt = new Date().toISOString();
  const items = results.flatMap(result => result.items).slice(0, 50).map((item, index) => ({ source_id: "S" + String(index + 1).padStart(3, "0"), ...item }));
  return {
    collected_at: collectedAt,
    feeds: results.map(({ source, ok, status, error, quota_reset_at, items }) => ({ source, ok, status: status || null, error: error || null, quota_reset_at: quota_reset_at || null, item_count: items.length })),
    items
  };
}

const DAILY_SCIENCE_PIPELINE = [
  { agent_id: "media_trend_intelligence", capability: "trend_research", objective: "Find one defensible, visually compelling science story opportunity for an English-speaking global audience across the US, UK, Canada and Germany. Separate measured search-interest signals from scientific discovery leads. Return a source-traceable brief, not a finished script." },
  { agent_id: "media_studio", capability: "story_development", objective: "Turn the supplied research-stage output into one original 60-90 second faceless science video script and production plan. Preserve source IDs and URLs. Mark unsupported claims SOURCE NEEDED. Include narration, a story-appropriate set of 4-8 scene descriptions, on-screen text, sound design, captions, and a clear hook. Do not claim media files were rendered. End with a clearly delimited PUBLISHING_METADATA_JSON block containing valid JSON with: title (max 100 characters), description (2-4 factual sentences plus source references/URLs actually present in the supplied research, no invented URLs), tags (8-15 concise strings), hashtags (3-5), opening_hook (one sentence), pinned_comment (one useful question, no engagement bait), captions_srt (complete SRT matching the narration), thumbnail_concept (one sentence), category_id (28 for Science & Technology), and privacy_status (private). Metadata must accurately reflect the script and avoid unsupported claims. Do not include markdown fences inside the JSON block." },
  { agent_id: "media_quality", capability: "editorial_quality_review", objective: "Independently review the supplied research brief and script for scientific accuracy risks, source traceability, unsupported claims, originality, copyright, accessibility, platform suitability and production completeness. Do not invent sources. Start your response with exactly QA_DECISION: PASS or QA_DECISION: REVISE. PASS only if every critical check is supported; otherwise REVISE with exact corrections. This is an editorial review, not independent expert verification." },
  { agent_id: "media_studio", capability: "visual_asset_production", objective: "Create a visual asset pack for the approved science video. Choose 4-8 distinct scenes based on story beats, narration length and meaningful visual changes. Do not pad with repetitive scenes. Produce one concise, original, cinematic image prompt per scene suitable for vertical short-form video. Maintain one coherent visual art direction. Do not include typography, logos, watermarks, or text in images. Return strict JSON only: {\"scenes\":[{\"title\":\"...\",\"narration\":\"...\",\"image_prompt\":\"...\"}]} with 4-8 scenes. This stage generates still images only, not a finished video or audio." }
];

async function enqueueDailySciencePipeline(env) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY || !env.OWNER_USER_ID) return;
  const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json", Prefer: "return=representation" };
  const now = new Date();
  // Keep one production run moving at a time, but let tomorrow's draft start
  // while an earlier finished item waits for owner review or publishing.
  // Include the full owner queue so a long quota pause cannot age out of the guard.
  const url = env.SUPABASE_URL + "/rest/v1/jobs?select=id,payload,status,created_at&owner_id=eq." + encodeURIComponent(env.OWNER_USER_ID) + "&order=created_at.desc&limit=1000";
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error("Could not check recent science pipeline jobs: " + response.status);
  const jobs = await response.json();
  if (!shouldEnqueueDailySciencePipeline(jobs, now)) return;
  const first = DAILY_SCIENCE_PIPELINE[0];
  const inserted = await fetch(env.SUPABASE_URL + "/rest/v1/jobs", {
    method: "POST",
    headers,
    body: JSON.stringify({
      owner_id: env.OWNER_USER_ID,
      task_id: crypto.randomUUID(),
      idempotency_key: dailyScienceIdempotencyKey(now),
      agent_id: first.agent_id,
      capability: first.capability,
      objective: first.objective,
      payload: { pipeline: { id: "daily_science_video", stage_index: 0, outputs: [] }, schedule: "daily_utc" },
      status: "queued",
      max_attempts: 2,
      max_cost: 0
    })
  });
  // The database's unique(owner_id, idempotency_key) constraint is the
  // final duplicate guard if two scheduled invocations race on the same day.
  if (!inserted.ok && inserted.status !== 409) throw new Error("Could not enqueue daily science pipeline: " + inserted.status);
}

async function ensureMediaBucket(env, headers) {
  const bucket = "exempliq-media";
  const check = await fetch(env.SUPABASE_URL + "/storage/v1/bucket/" + bucket, { headers });
  if (check.ok) return bucket;
  if (check.status !== 404) throw new Error("Could not inspect private media bucket: " + check.status);
  const create = await fetch(env.SUPABASE_URL + "/storage/v1/bucket", {
    method: "POST",
    headers,
    body: JSON.stringify({ id: bucket, name: bucket, public: false, file_size_limit: 10485760, allowed_mime_types: ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "application/json"] })
  });
  if (!create.ok && create.status !== 409) throw new Error("Could not create private media bucket: " + create.status);
  return bucket;
}

async function storePrivateMedia(env, headers, bucket, path, bytes, contentType) {
  const response = await fetch(env.SUPABASE_URL + "/storage/v1/object/" + bucket + "/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST",
    headers: { ...headers, "Content-Type": contentType, "x-upsert": "true" },
    body: bytes
  });
  if (!response.ok) throw new Error("Could not store generated media: " + response.status);
}

async function signPrivateMedia(env, headers, bucket, path) {
  const response = await fetch(env.SUPABASE_URL + "/storage/v1/object/sign/" + bucket + "/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST",
    headers,
    body: JSON.stringify({ expiresIn: 604800 })
  });
  if (!response.ok) throw new Error("Could not create a private media preview link: " + response.status);
  const data = await response.json();
  const signedPath = data.signedURL || data.signedUrl;
  if (!signedPath) throw new Error("Storage did not return a signed preview link.");
  return signedPath.startsWith("http") ? signedPath : env.SUPABASE_URL + "/storage/v1" + (signedPath.startsWith("/") ? signedPath : "/" + signedPath);
}

function parsePublishingMetadata(storyOutput) {
  const marker = "PUBLISHING_METADATA_JSON";
  const markerIndex = storyOutput.lastIndexOf(marker);
  if (markerIndex < 0) return { status: "incomplete", reason: "Story agent did not provide a publishing metadata block." };
  const tail = storyOutput.slice(markerIndex + marker.length);
  const first = tail.indexOf("{");
  if (first < 0) return { status: "incomplete", reason: "Publishing metadata JSON was missing." };
  let depth = 0, end = -1, inString = false, escaped = false;
  for (let i = first; i < tail.length; i++) {
    const ch = tail[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) { end = i + 1; break; }
  }
  if (end < 0) return { status: "incomplete", reason: "Publishing metadata JSON was incomplete." };
  let metadata;
  try { metadata = JSON.parse(tail.slice(first, end)); }
  catch { return { status: "incomplete", reason: "Publishing metadata JSON was invalid." }; }
  const title = String(metadata.title || "").trim();
  const description = String(metadata.description || "").trim();
  const tags = Array.isArray(metadata.tags) ? metadata.tags.map(v => String(v).trim()).filter(Boolean).slice(0, 15) : [];
  const hashtags = Array.isArray(metadata.hashtags) ? metadata.hashtags.map(v => String(v).replace(/^#/, "").trim()).filter(Boolean).slice(0, 5) : [];
  const captions = String(metadata.captions_srt || "").trim();
  if (!title || title.length > 100 || !description || !tags.length || !captions || !metadata.thumbnail_concept) {
    return { status: "incomplete", reason: "Required title, description, tags, captions or thumbnail concept were missing." };
  }
  return {
    status: "ready",
    platform: "youtube",
    title,
    description,
    tags,
    hashtags,
    opening_hook: String(metadata.opening_hook || "").trim(),
    pinned_comment: String(metadata.pinned_comment || "").trim(),
    captions_srt: captions,
    thumbnail_concept: String(metadata.thumbnail_concept).trim(),
    category_id: String(metadata.category_id || "28"),
    privacy_status: "private",
    approval_required: true,
    upload_enabled: false,
    prepared_at: new Date().toISOString()
  };
}

function parseScenePack(raw) {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("Visual asset agent did not return JSON.");
  const parsed = JSON.parse(cleaned.slice(first, last + 1));
  if (!Array.isArray(parsed.scenes) || parsed.scenes.length < 4 || parsed.scenes.length > 8) throw new Error("Visual asset pack must contain between four and eight scenes.");
  return parsed.scenes.map((scene, index) => {
    const prompt = String(scene.image_prompt || "").trim();
    if (prompt.length < 30 || prompt.length > 1800) throw new Error("Scene " + (index + 1) + " has an invalid image prompt.");
    return { title: String(scene.title || "Scene " + (index + 1)).slice(0, 100), narration: String(scene.narration || "").slice(0, 800), image_prompt: prompt };
  });
}

class ExternalImagePendingError extends Error {
  constructor(requestId, resetAt) {
    super("AI Horde is still generating the fallback image. The job will resume automatically.");
    this.name = "ExternalImagePendingError";
    this.requestId = requestId;
    this.resetAt = resetAt;
  }
}

async function saveVisualCheckpoint(env, job, headers, result) {
  const response = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
    method: "PATCH", headers,
    body: JSON.stringify({ result, updated_at: new Date().toISOString() })
  });
  if (!response.ok) throw new Error("Could not checkpoint the visual fallback request: " + response.status);
  job.result = result;
}

async function fetchHordeFallback(scene, env, job, headers, index) {
  const pendingMap = { ...(job.result?.horde_pending || {}) };
  let pending = pendingMap[String(index)];
  const apiBase = "https://aihorde.net/api/v2";
  const hordeHeaders = {
    apikey: "0000000000",
    "Client-Agent": "ExempliQ:1.0:https://github.com/Shay-ID/Shay-ID-Demos",
    "Content-Type": "application/json",
    Accept: "application/json"
  };

  if (!pending) {
    await reserveDailyQuota(env, headers, "ai_horde_image_requests", 1, 8);
    const submit = await fetch(apiBase + "/generate/async", {
      method: "POST",
      headers: hordeHeaders,
      body: JSON.stringify({
        prompt: scene.image_prompt + " Portrait-oriented 9:16 science documentary visual, no text, typography, logo or watermark.",
        params: { width: 512, height: 768, steps: 4, n: 1, cfg_scale: 7, sampler_name: "k_euler" },
        models: ["FLUX.1-Schnell fp8 (Compact)"],
        nsfw: false,
        censor_nsfw: true,
        shared: true,
        slow_workers: true,
        allow_downgrade: true
      }),
      signal: AbortSignal.timeout(12000)
    });
    if (!submit.ok) throw new Error("AI Horde did not accept the image request: " + submit.status);
    const accepted = await submit.json();
    if (!accepted?.id) throw new Error("AI Horde returned no request identifier.");
    pending = { id: accepted.id, submitted_at: new Date().toISOString() };
    pendingMap[String(index)] = pending;
    await saveVisualCheckpoint(env, job, headers, { ...(job.result || {}), horde_pending: pendingMap });
    throw new ExternalImagePendingError(pending.id, new Date(Date.now() + 60000).toISOString());
  }

  const ageMs = Date.now() - Date.parse(pending.submitted_at || 0);
  if (!Number.isFinite(ageMs) || ageMs > 8 * 60 * 1000) {
    await fetch(apiBase + "/generate/status/" + encodeURIComponent(pending.id), { method: "DELETE", headers: hordeHeaders });
    delete pendingMap[String(index)];
    await saveVisualCheckpoint(env, job, headers, { ...(job.result || {}), horde_pending: pendingMap });
    return null;
  }

  const check = await fetch(apiBase + "/generate/check/" + encodeURIComponent(pending.id), {
    headers: { apikey: "0000000000", "Client-Agent": hordeHeaders["Client-Agent"], Accept: "application/json" },
    signal: AbortSignal.timeout(10000)
  });
  if (!check.ok) throw new ExternalImagePendingError(pending.id, new Date(Date.now() + 60000).toISOString());
  const progress = await check.json();
  if (progress.faulted || progress.is_possible === false) {
    await fetch(apiBase + "/generate/status/" + encodeURIComponent(pending.id), { method: "DELETE", headers: hordeHeaders });
    delete pendingMap[String(index)];
    await saveVisualCheckpoint(env, job, headers, { ...(job.result || {}), horde_pending: pendingMap });
    return null;
  }
  if (progress.done !== true) throw new ExternalImagePendingError(pending.id, new Date(Date.now() + 60000).toISOString());

  const status = await fetch(apiBase + "/generate/status/" + encodeURIComponent(pending.id), {
    headers: { apikey: "0000000000", "Client-Agent": hordeHeaders["Client-Agent"], Accept: "application/json" },
    signal: AbortSignal.timeout(10000)
  });
  if (!status.ok) throw new Error("AI Horde completed but the result could not be retrieved: " + status.status);
  const result = await status.json();
  const generation = (result.generations || []).find(item => item.state === "ok" && item.img) || (result.generations || []).find(item => item.img);
  if (!generation?.img) return null;
  const image = await fetch(generation.img, { headers: { Accept: "image/*" }, signal: AbortSignal.timeout(15000) });
  if (!image.ok) throw new Error("Could not download the AI Horde image result.");
  const bytes = new Uint8Array(await image.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > 10 * 1024 * 1024) throw new Error("AI Horde image exceeded the 10 MiB limit.");
  delete pendingMap[String(index)];
  await saveVisualCheckpoint(env, job, headers, { ...(job.result || {}), horde_pending: pendingMap });
  return {
    bytes,
    contentType: image.headers.get("content-type")?.split(";")[0] || "image/png",
    source: {
      type: "generated",
      provider: "AI Horde volunteer network",
      model: generation.model || "FLUX.1-Schnell fp8 (Compact)",
      model_license: "Apache-2.0",
      model_license_url: "https://www.apache.org/licenses/LICENSE-2.0",
      service_note: "Volunteer-hosted generation; free anonymous queue with variable availability."
    }
  };
}

async function fetchCommonsFallback(scene, env, headers, index) {
  await reserveDailyQuota(env, headers, "wikimedia_commons_image_searches", 1, 8);
  const terms = (scene.title + " " + scene.image_prompt).replace(/[^a-z0-9 ]/gi, " ").split(/\s+/).filter(word => word.length > 3).slice(0, 12).join(" ");
  const api = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=" + encodeURIComponent(terms) + "&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1200";
  const response = await fetch(api, { headers: { Accept: "application/json", "User-Agent": "ExempliQ/1.0 (scene visual fallback)" }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Wikimedia Commons fallback search failed: " + response.status);
  const data = await response.json();
  const pages = Object.values(data?.query?.pages || {});
  const allowed = pages.map(page => {
    const info = page.imageinfo?.[0];
    const meta = info?.extmetadata || {};
    const license = String(meta.LicenseShortName?.value || "").trim();
    const licenseUrl = String(meta.LicenseUrl?.value || "").trim();
    const allowedLicense = /^(CC0|Public domain|CC BY(?:-[A-Z]+)?(?:\s|$)|CC BY-SA(?:-[A-Z]+)?(?:\s|$))/i.test(license);
    if (!info?.thumburl || !allowedLicense) return null;
    return { title: page.title, url: info.thumburl, source_page: info.descriptionurl, license, license_url: licenseUrl, artist: String(meta.Artist?.value || "Unknown").replace(/<[^>]*>/g, "").slice(0, 300), attribution: String(meta.Attribution?.value || "").replace(/<[^>]*>/g, "").slice(0, 500) };
  }).filter(Boolean);
  if (!allowed.length) throw new Error("No suitable openly licensed Commons image was found for scene " + (index + 1) + ".");
  const chosen = allowed[0];
  const image = await fetch(chosen.url, { headers: { Accept: "image/*" }, signal: AbortSignal.timeout(15000) });
  if (!image.ok) throw new Error("Could not retrieve the Commons fallback image.");
  const bytes = new Uint8Array(await image.arrayBuffer());
  if (!bytes.byteLength || bytes.byteLength > 10 * 1024 * 1024) throw new Error("Commons fallback image has an invalid size.");
  return { bytes, contentType: image.headers.get("content-type")?.split(";")[0] || "image/jpeg", source: { provider: "Wikimedia Commons", title: chosen.title, source_page: chosen.source_page, license: chosen.license, license_url: chosen.license_url, artist: chosen.artist, attribution: chosen.attribution } };
}

async function generateVisualAssets(env, job, rawScenePack, headers) {
  const scenePack = parseScenePack(rawScenePack);
  const bucket = await ensureMediaBucket(env, headers);
  const assets = Array.isArray(job.result?.assets) ? [...job.result.assets] : [];
  for (let index = 0; index < scenePack.length; index++) {
    const scene = scenePack[index];
    const storagePath = env.OWNER_USER_ID + "/" + job.id + "/scene-" + String(index + 1).padStart(2, "0") + ".jpg";
    const existing = assets.find(asset => asset.storage_path === storagePath);
    if (existing) {
      existing.preview_url = await signPrivateMedia(env, headers, bucket, existing.storage_path);
      continue;
    }
    let bytes, contentType = "image/jpeg", visualSource;
    try {
      const imageResult = await runMeteredImageAI(env, headers, "@cf/black-forest-labs/flux-1-schnell", {
        prompt: scene.image_prompt + " Portrait-oriented framing for a vertical 9:16 science documentary short, no text, no typography, no watermark.",
        steps: 4
      });
      if (!imageResult?.image) throw new Error("Image model returned no image.");
      const binary = atob(imageResult.image);
      bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
      visualSource = { provider: "Cloudflare Workers AI", model: "@cf/black-forest-labs/flux-1-schnell", type: "generated" };
    } catch (primaryError) {
      if (primaryError instanceof QuotaGuardUnavailableError) throw primaryError;
      console.warn("Primary image generation unavailable; trying free AI Horde generation for scene " + (index + 1) + ".");
      try {
        const horde = await fetchHordeFallback(scene, env, job, headers, index);
        if (!horde) throw new Error("AI Horde has no suitable worker available.");
        bytes = horde.bytes;
        contentType = horde.contentType;
        visualSource = horde.source;
      } catch (hordeError) {
        if (hordeError instanceof QuotaGuardUnavailableError || hordeError instanceof ExternalImagePendingError) throw hordeError;
        console.warn("AI Horde fallback unavailable; trying openly licensed Wikimedia Commons imagery for scene " + (index + 1) + ".");
        const fallback = await fetchCommonsFallback(scene, env, headers, index);
        bytes = fallback.bytes;
        contentType = fallback.contentType;
        visualSource = { type: "licensed_source", ...fallback.source };
      }
    }
    await reserveDailyQuota(env, headers, "supabase_storage_bytes_daily", bytes.byteLength, 50 * 1024 * 1024);
    await reserveDailyQuota(env, headers, "supabase_storage_bytes_monthly", bytes.byteLength, 500 * 1024 * 1024, "month");
    await storePrivateMedia(env, headers, bucket, storagePath, bytes, contentType);
    const previewUrl = await signPrivateMedia(env, headers, bucket, storagePath);
    assets.push({ ...scene, storage_path: storagePath, preview_url: previewUrl, content_type: contentType, visual_source: visualSource });
    const checkpoint = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
      method: "PATCH", headers,
      body: JSON.stringify({
        result: { ...(job.result || {}), assets, pipeline: { id: "daily_science_video", stage_index: 3, qa_gate: "PASS", visual_assets_generated: false, assets_completed: assets.length, scene_count: scenePack.length } },
        updated_at: new Date().toISOString()
      })
    });
    if (!checkpoint.ok) throw new Error("Could not checkpoint generated scene " + (index + 1) + ": " + checkpoint.status);
    job.result = { ...(job.result || {}), assets };
  }
  return { assets, model: "@cf/black-forest-labs/flux-1-schnell", storage: "private_supabase_storage", signed_url_ttl_seconds: 604800, scene_count: scenePack.length, primary_generated_count: assets.filter(asset => asset.visual_source?.provider === "Cloudflare Workers AI").length, horde_generated_count: assets.filter(asset => asset.visual_source?.provider === "AI Horde volunteer network").length, commons_sourced_count: assets.filter(asset => asset.visual_source?.type === "licensed_source").length, generated_count: assets.filter(asset => asset.visual_source?.type === "generated").length, fallback_count: assets.filter(asset => asset.visual_source?.provider !== "Cloudflare Workers AI").length };
}


class QuotaLimitError extends Error {
  constructor(service, resetAt, limit) {
    super(service + " daily allowance reached (" + limit + "). Paused until " + resetAt + ".");
    this.name = "QuotaLimitError"; this.service = service; this.resetAt = resetAt; this.limit = limit;
  }
}
class QuotaGuardUnavailableError extends Error {
  constructor(service) {
    const resetAt = nextUtcReset();
    super("Quota ledger unavailable for " + service + ". Automation paused safely until " + resetAt + ".");
    this.name = "QuotaGuardUnavailableError"; this.service = service; this.resetAt = resetAt;
  }
}
function nextUtcReset() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();
}
async function reserveDailyQuota(env, headers, service, units, dailyLimit, period = "day") {
  if (!Number.isFinite(units) || units <= 0) throw new Error("Invalid quota reservation.");
  const response = await fetch(env.SUPABASE_URL + "/rest/v1/rpc/reserve_daily_service_quota", {
    method: "POST", headers,
    body: JSON.stringify({ p_service: service, p_units: Math.ceil(units), p_daily_limit: dailyLimit, p_period: period })
  });
  if (!response.ok) throw new QuotaGuardUnavailableError(service);
  const result = await response.json();
  const row = Array.isArray(result) ? result[0] : result;
  if (!row || row.allowed !== true) throw new QuotaLimitError(service, row?.resets_at || nextUtcReset(), dailyLimit);
  return row;
}
function estimateGlmNeuronReservation(input, maxCompletionTokens) {
  const inputTokens = Math.ceil(JSON.stringify(input).length / 3);
  return Math.max(1, Math.ceil((inputTokens * 5500 / 1000000 + maxCompletionTokens * 36400 / 1000000) * 1.2));
}
function isProviderQuotaError(error) {
  return /429|3040|quota|rate.?limit|neurons|usage limit|capacity exceeded/i.test(String(error?.message || error || ""));
}
async function runMeteredTextAI(env, headers, input, options) {
  if (env.AI_MODEL !== "@cf/zai-org/glm-4.7-flash") throw new Error("Unpriced AI model configured. Text automation is paused until its free-tier allowance is verified.");
  await reserveDailyQuota(env, headers, "cloudflare_workers_ai_neurons", estimateGlmNeuronReservation(input, options.max_completion_tokens || 3000), 2000);
  try {
    return await env.AI.run(env.AI_MODEL, options);
  } catch (error) {
    if (isProviderQuotaError(error)) throw new QuotaLimitError("Cloudflare Workers AI provider quota", nextUtcReset(), 2000);
    throw error;
  }
}
async function runMeteredImageAI(env, headers, model, options) {
  await reserveDailyQuota(env, headers, "cloudflare_workers_ai_neurons", 44, 2000);
  try {
    return await env.AI.run(model, options);
  } catch (error) {
    if (isProviderQuotaError(error)) throw new QuotaLimitError("Cloudflare Workers AI provider quota", nextUtcReset(), 2000);
    throw error;
  }
}
async function pauseJobForQuota(env, headers, job, error) {
  const resetAt = error.resetAt || nextUtcReset();
  const response = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
    method: "PATCH", headers,
    body: JSON.stringify({ status: "queued", scheduled_at: resetAt, error_message: "Paused safely: " + error.message, updated_at: new Date().toISOString() })
  });
  if (!response.ok) throw new Error("Quota reached but the job could not be safely paused: " + response.status);
}

async function processQueuedJob(env) {
  if (!env.SUPABASE_SERVICE_ROLE_KEY) { console.error('Runner paused: missing SUPABASE_SERVICE_ROLE_KEY.'); return; }
  const headers = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE_KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };
  let job = null;
  try {
    const dueNow = encodeURIComponent(new Date().toISOString());
    const list = await fetch(env.SUPABASE_URL + '/rest/v1/jobs?select=id,agent_id,capability,objective,payload,result,attempts&status=eq.queued&or=(scheduled_at.is.null,scheduled_at.lte.' + dueNow + ')&order=created_at.asc&limit=1', { headers });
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
    const pipeline = job.payload?.pipeline?.id === "daily_science_video" ? job.payload.pipeline : null;
    const pipelineStage = pipeline && DAILY_SCIENCE_PIPELINE[pipeline.stage_index];
    if (pipeline && !pipelineStage) throw new Error("Pipeline stage is invalid.");
    if (pipelineStage) {
      baseInstructions.push("You are executing the " + pipelineStage.capability + " stage of the daily science-video workflow. Previous stage outputs are provided in the payload and must be treated as working material, not automatically as verified facts. Complete only this stage's role. Never skip quality gates or claim video rendering.");
    }
    if (job.capability === 'trend_research') {
      const ownerTopic = job.payload?.research_request?.topic;
      if (ownerTopic) {
        baseInstructions.push(
          'This is owner-requested topic research. Focus on the exact topic supplied in research_request.topic. Do not force the report into the studio science pillars unless the requested topic is actually about them. Use topic-specific Google News RSS and arXiv search results when present, alongside cross-market Google Trends feeds. Distinguish reported coverage from measured search interest and scientific papers.',
          'Produce a source-led report, not unrelated science-video ideas. Prioritise recent relevant source entries, include exact source IDs and URLs, dates and source names, compare conflicting accounts where available, and explicitly flag gaps. If feeds return little relevant material, say so rather than padding the report.',
          'Apply the requested research depth: quick means a concise scan of the strongest available findings and gaps; deep means fuller evidence comparison, implications and counterarguments; investigative means careful cross-checking of primary sources, conflicting accounts, chronology and unresolved questions. Never imply exhaustive coverage when only the supplied feeds were queried.'
        );
      } else {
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
    }
    const trendSignals = job.capability === 'trend_research' ? await collectScienceSignals(env, headers, job.payload?.research_request || null) : null;
    if (trendSignals && trendSignals.items.length === 0) {
      const allFeedsQuotaBlocked = trendSignals.feeds.length > 0 && trendSignals.feeds.every(feed => feed.error === "quota_exhausted");
      if (allFeedsQuotaBlocked) {
        const resetAt = trendSignals.feeds.map(feed => feed.quota_reset_at).filter(Boolean).sort()[0] || nextUtcReset();
        throw new QuotaLimitError("all research feeds", resetAt, 0);
      }
      const noSourceOutput = "RESEARCH PAUSED FOR EVIDENCE\n\nNo source entries were returned by the available research feeds. The AI drafting and evidence-audit calls were deliberately skipped to avoid spending quota on an unsupported report.\n\nFeed status:\n" + trendSignals.feeds.map(feed => "- " + feed.source + ": " + (feed.error || (feed.ok ? "no entries returned" : "fetch unavailable"))).join("\n") + "\n\nThis job requires a fresh source collection before research can proceed. No claims have been generated and nothing is approved for production or publishing.";
      const noSourceSave = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
        method: "PATCH", headers,
        body: JSON.stringify({
          status: "needs_review",
          result: {
            output: noSourceOutput,
            agent_id: job.agent_id,
            model: null,
            usage: null,
            trend_signal_metadata: {
              collected_at: trendSignals.collected_at,
              feeds: trendSignals.feeds,
              item_count: 0,
              evidence_audit: { reference_check: "BLOCKED_NO_SOURCE_IDS", cited_source_ids: [], invalid_source_ids: [], source_urls_present: [], source_registry_count: 0 }
            }
          },
          error_message: "No research sources were returned. AI generation was skipped; review feed availability before retrying.",
          finished_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
      });
      if (!noSourceSave.ok) throw new Error("Could not save the no-source research hold: " + noSourceSave.status);
      return;
    }
    const enrichedPayload = { ...(job.payload || {}), ...(trendSignals ? { live_trend_signals: trendSignals } : {}), ...(pipeline ? { previous_stage_outputs: pipeline.outputs || [] } : {}) };
    if (pipelineStage?.capability === "story_development") {
      baseInstructions.push("Create a script from the prior research-stage output. Retain its source IDs exactly and label every unsupported statement. Do not convert an unsupported claim into a fact merely because it appeared in an earlier draft or QA feedback.");
      if ((pipeline.revision_count || 0) > 0) baseInstructions.push("This is automatic revision cycle " + pipeline.revision_count + " of at most 2. Read the most recent editorial QA feedback in previous_stage_outputs and revise the latest script to address every critical issue. Remove unsupported numerical comparisons and claims instead of guessing or adding new ones. Preserve only claims supported by the research output; if a claim lacks a supplied source, omit it or clearly qualify it as an unverified estimate and keep it out of the narration. Return the complete corrected script and publishing metadata.");
    }
    if (pipelineStage?.capability === "editorial_quality_review") baseInstructions.push("Review the research and the latest story-development output, not superseded drafts. Start with exactly QA_DECISION: PASS or QA_DECISION: REVISE. Never treat source traceability as proof of scientific truth. Do not demand that unsupported claims be added: require unsupported claims to be removed, narrowed, or explicitly qualified. Do not introduce new factual claims or recommend unsupported numerical comparisons.");
    if (pipelineStage?.capability === "visual_asset_production") baseInstructions.push("Generate 4-8 JSON scene objects based on the distinct visual beats in the script. Match each image prompt to its exact narration beat, avoid repetitive filler, and maintain a consistent visual direction. The image pipeline tries Cloudflare generation first, then the free AI Horde volunteer network using its Apache-2.0 FLUX.1-Schnell fp8 (Compact) model, and finally a clearly labelled openly licensed Wikimedia Commons image if generation is unavailable. Never claim audio or video rendering.");
    const mainInput = { messages: [{ role: 'system', content: baseInstructions.join(' ') }, { role: 'user', content: 'Agent: ' + job.agent_id + '\nCapability: ' + job.capability + '\nObjective:\n' + job.objective + '\nPayload and retrieved source signals:\n' + JSON.stringify(enrichedPayload) }], max_completion_tokens: 3000, chat_template_kwargs: { enable_thinking: false }, temperature: 0.3 };
    // A visual stage can pause after any scene reaches its service quota. Reuse
    // the exact scene pack saved before image generation instead of paying for
    // another text-model call or changing prompts when the job resumes.
    const savedScenePack = pipelineStage?.capability === "visual_asset_production" ? job.result?.scene_pack_raw : null;
    const result = savedScenePack ? null : await runMeteredTextAI(env, headers, mainInput, mainInput);
    let output = savedScenePack || extractModelText(result);
    if (!output) throw new Error('AI returned no usable text.');
    let evidenceAudit = null;
    if (job.capability === 'trend_research') {
      try {
        const auditInput = {
          messages: [
            { role: 'system', content: 'You are a strict evidence auditor. The source registry supplied by the system is the only allowed source of current evidence. For each candidate, check that cited source IDs exist and that claims are supported by the supplied title and abstract/context. Separate Google Trends search-interest signals from arXiv scientific submissions. Never treat an arXiv abstract as proof, peer review, or audience demand. Remove invented details, unsupported sample sizes, causal claims, statistics, and practical applications. Rewrite conservatively. Do not add sources from memory. Every paper citation must use the exact source ID in the form [[S001]] and exact supplied URL. End with an EVIDENCE AUDIT table listing each candidate, source IDs, unsupported claims removed or flagged, and SOURCE-TRACEABLE or NOT SOURCE-TRACEABLE. A traceable citation is not proof the claim is true.' },
            { role: 'user', content: 'SOURCE REGISTRY:\n' + JSON.stringify(trendSignals.items) + '\n\nDRAFT REPORT:\n' + output }
          ],
          max_completion_tokens: 3000,
          chat_template_kwargs: { enable_thinking: false },
          temperature: 0.1
        };
        const audit = await runMeteredTextAI(env, headers, auditInput, auditInput);
        const audited = extractModelText(audit);
        if (audited) output = audited;
      } catch (auditError) {
        if (auditError instanceof QuotaLimitError || auditError instanceof QuotaGuardUnavailableError) throw auditError;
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
        reference_check: invalidIds.length ? 'BLOCKED_INVALID_SOURCE_IDS' : citedIds.length ? 'SOURCE_IDS_MATCH_REGISTRY_NOT_FACT_VERIFIED' : 'BLOCKED_NO_SOURCE_IDS'
      };
      output += '\n\n---\n### Automated evidence gate\n- Reference check: ' + evidenceAudit.reference_check +
        '\n- Source IDs cited: ' + (citedIds.join(', ') || 'None') +
        '\n- Invalid source IDs: ' + (invalidIds.join(', ') || 'None') +
        '\n- Matching source URLs included: ' + (citedUrls.join(', ') || 'None') +
        '\n- This checks citation traceability only. It does not independently establish scientific truth, peer review, or publication readiness. Human editorial fact-check remains required.';
    }
    if (pipelineStage?.capability === "editorial_quality_review" && !/^QA_DECISION:\s*PASS\b/im.test(output)) {
      const revisionCount = Number(pipeline.revision_count || 0);
      if (/^QA_DECISION:\s*REVISE\b/im.test(output) && revisionCount < 2) {
        const revisionPipeline = {
          id: pipeline.id,
          stage_index: 1,
          revision_count: revisionCount + 1,
          outputs: [...(pipeline.outputs || []), { stage: 2, agent_id: job.agent_id, capability: "editorial_quality_review", output, completed_at: new Date().toISOString() }]
        };
        const revisionObjective = "Revise the latest science video script using the immediately preceding editorial QA feedback. Address every critical issue, remove unsupported claims and numerical comparisons, preserve source traceability, and return a complete corrected script plus accurate publishing metadata. Do not add claims merely to satisfy a reviewer.";
        const revise = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
          method: "PATCH", headers,
          body: JSON.stringify({
            status: "queued",
            agent_id: "media_studio",
            capability: "story_development",
            objective: revisionObjective,
            payload: { ...(job.payload || {}), pipeline: revisionPipeline },
            result: null,
            error_message: null,
            started_at: null,
            finished_at: null,
            updated_at: new Date().toISOString()
          })
        });
        if (!revise.ok) throw new Error("Could not queue the automatic script revision: " + revise.status);
        return;
      }
      const reviewOutput = "DAILY SCIENCE VIDEO PIPELINE\n\n" + (pipeline.outputs || []).map(stage => "STAGE " + (stage.stage + 1) + " · " + stage.agent_id + "\n" + stage.output).join("\n\n---\n\n") + "\n\n---\nEDITORIAL QA · " + job.agent_id + "\n" + output + "\n\nVisual production was held because QA did not explicitly pass. Automatic revision cycles used: " + revisionCount + " of 2.";
      const held = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, { method: "PATCH", headers, body: JSON.stringify({ status: "needs_review", result: { output: reviewOutput, pipeline: { id: pipeline.id, stages_completed: 3, revision_count: revisionCount, qa_gate: "REVISE_OR_UNCLEAR", visual_assets_generated: false } }, finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), error_message: null }) });
      if (!held.ok) throw new Error("Could not save QA hold: " + held.status);
      return;
    }
    if (pipelineStage?.capability === "visual_asset_production") {
      if (!job.result?.scene_pack_raw) {
        const scenePackCheckpoint = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
          method: "PATCH", headers,
          body: JSON.stringify({
            result: { ...(job.result || {}), scene_pack_raw: output, assets: Array.isArray(job.result?.assets) ? job.result.assets : [], pipeline: { id: pipeline.id, stage_index: 3, qa_gate: "PASS", visual_assets_generated: false, assets_completed: Array.isArray(job.result?.assets) ? job.result.assets.length : 0 } },
            updated_at: new Date().toISOString()
          })
        });
        if (!scenePackCheckpoint.ok) throw new Error("Could not checkpoint the approved scene prompts: " + scenePackCheckpoint.status);
        job.result = { ...(job.result || {}), scene_pack_raw: output };
      }
      const visualAssets = await generateVisualAssets(env, job, output, headers);
      const storyStage = (pipeline.outputs || []).find(stage => stage.capability === "story_development");
      const publishingPackage = parsePublishingMetadata(storyStage?.output || "");
      const combinedOutput = "DAILY SCIENCE VIDEO PRODUCTION PACKAGE\n\n" + (pipeline.outputs || []).map(stage => "STAGE " + (stage.stage + 1) + " · " + stage.agent_id + "\n" + stage.output).join("\n\n---\n\n") + "\n\n---\nVISUAL ASSETS\n" + visualAssets.assets.map((asset, index) => (index + 1) + ". " + asset.title + "\n" + asset.preview_url).join("\n\n");
      const saveAssets = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, { method: "PATCH", headers, body: JSON.stringify({ status: "needs_review", result: { output: combinedOutput, publishing_package: publishingPackage, assets: visualAssets.assets, pipeline: { id: pipeline.id, stages_completed: 4, qa_gate: "PASS", visual_assets_generated: true, scene_count: visualAssets.scene_count }, visual_asset_metadata: { model: visualAssets.model, storage: visualAssets.storage, signed_url_ttl_seconds: visualAssets.signed_url_ttl_seconds, scene_count: visualAssets.scene_count, generated_count: visualAssets.generated_count, fallback_count: visualAssets.fallback_count, primary_generated_count: visualAssets.primary_generated_count, horde_generated_count: visualAssets.horde_generated_count, commons_sourced_count: visualAssets.commons_sourced_count }, agent_id: job.agent_id, model: env.AI_MODEL }, finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), error_message: null }) });
      if (!saveAssets.ok) throw new Error("Could not save visual asset package: " + saveAssets.status);
      return;
    }
    if (pipelineStage && pipeline.stage_index < DAILY_SCIENCE_PIPELINE.length - 1) {
      const nextIndex = pipeline.stage_index + 1;
      const nextStage = DAILY_SCIENCE_PIPELINE[nextIndex];
      const nextPipeline = { id: pipeline.id, stage_index: nextIndex, revision_count: Number(pipeline.revision_count || 0), outputs: [...(pipeline.outputs || []), { stage: pipeline.stage_index, agent_id: job.agent_id, capability: job.capability, output, completed_at: new Date().toISOString() }] };
      const advance = await fetch(env.SUPABASE_URL + "/rest/v1/jobs?id=eq." + job.id, {
        method: "PATCH",
        headers,
        body: JSON.stringify({ status: "queued", agent_id: nextStage.agent_id, capability: nextStage.capability, objective: nextStage.objective, payload: { ...(job.payload || {}), pipeline: nextPipeline }, result: null, error_message: null, started_at: null, finished_at: null, updated_at: new Date().toISOString() })
      });
      if (!advance.ok) throw new Error("Could not advance pipeline: " + advance.status);
      return;
    }
    const finalOutput = pipelineStage ? "DAILY SCIENCE VIDEO PIPELINE\n\n" + (pipeline.outputs || []).map(stage => "STAGE " + (stage.stage + 1) + " · " + stage.agent_id + "\n" + stage.output).join("\n\n---\n\n") + "\n\n---\nFINAL QUALITY REVIEW · " + job.agent_id + "\n" + output : output;
    const save = await fetch(env.SUPABASE_URL + '/rest/v1/jobs?id=eq.' + job.id, { method: 'PATCH', headers, body: JSON.stringify({ status: 'needs_review', result: { output: finalOutput, agent_id: job.agent_id, model: env.AI_MODEL, usage: result?.usage || null, trend_signal_metadata: trendSignals ? { collected_at: trendSignals.collected_at, feeds: trendSignals.feeds, item_count: trendSignals.items.length, evidence_audit: evidenceAudit } : null, pipeline: pipeline ? { id: pipeline.id, stages_completed: DAILY_SCIENCE_PIPELINE.length } : null }, finished_at: new Date().toISOString(), updated_at: new Date().toISOString(), error_message: null }) });
    if (!save.ok) throw new Error('Could not save job result: ' + save.status);
  } catch (error) {
    console.error('Background job failed:', error?.message || String(error));
    if (job?.id) {
      try {
        if (error instanceof QuotaLimitError || error instanceof QuotaGuardUnavailableError || error instanceof ExternalImagePendingError) await pauseJobForQuota(env, headers, job, error);
        else await fetch(env.SUPABASE_URL + '/rest/v1/jobs?id=eq.' + job.id, { method: 'PATCH', headers, body: JSON.stringify({ status: 'failed', error_message: 'Background agent failed. Check Worker logs before retrying.', finished_at: new Date().toISOString(), updated_at: new Date().toISOString() }) });
      } catch (ignored) {}
    }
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
    ctx.waitUntil((async () => { try { await enqueueDailySciencePipeline(env); } catch (error) { console.error('Daily pipeline scheduling failed:', error?.message || String(error)); } await processQueuedJob(env); })());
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
      if (!env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: "Quota guard is unavailable. AI generation is paused safely." }, 503, cors);
      const quotaHeaders = { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY, "Content-Type": "application/json" };
      const generationInput = {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Agent: ${agentId}\n\nObjective:\n${objective}` },
        ],
        max_completion_tokens: 3000,
        chat_template_kwargs: { enable_thinking: false },
        temperature: 0.6,
      };
      const result = await runMeteredTextAI(env, quotaHeaders, generationInput, generationInput);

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
