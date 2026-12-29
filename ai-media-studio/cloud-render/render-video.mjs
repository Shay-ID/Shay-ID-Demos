import { KokoroTTS } from "kokoro-js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const exec = promisify(execFile);
const SUPABASE_URL = process.env.SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const OWNER_USER_ID = process.env.OWNER_USER_ID;
const SOURCE_BUCKET = "exempliq-media";
const BUCKET = "exempliq-renders";
const headers = { apikey: SERVICE_KEY, Authorization: "Bearer " + SERVICE_KEY, "Content-Type": "application/json" };
if (!SUPABASE_URL || !SERVICE_KEY || !OWNER_USER_ID) throw new Error("Cloud renderer is missing required Supabase configuration.");

class QuotaError extends Error {
  constructor(service, resetAt) { super(service + " quota reached"); this.service = service; this.resetAt = resetAt; }
}
async function reserve(service, units, limit, period = "day") {
  const response = await fetch(SUPABASE_URL + "/rest/v1/rpc/reserve_daily_service_quota", {
    method: "POST", headers,
    body: JSON.stringify({ p_service: service, p_units: Math.ceil(units), p_daily_limit: limit, p_period: period })
  });
  if (!response.ok) {\n    const now = new Date();\n    const resetAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1)).toISOString();\n    throw new QuotaError(service + " ledger unavailable (" + response.status + ")", resetAt);\n  }
  const payload = await response.json();
  const row = Array.isArray(payload) ? payload[0] : payload;
  if (!row || row.allowed !== true) throw new QuotaError(service, row?.resets_at || new Date(Date.now() + 86400000).toISOString());
}
async function patchJob(id, result) {
  const response = await fetch(SUPABASE_URL + "/rest/v1/jobs?id=eq." + encodeURIComponent(id) + "&owner_id=eq." + encodeURIComponent(OWNER_USER_ID), {
    method: "PATCH", headers: { ...headers, Prefer: "return=minimal" },
    body: JSON.stringify({ result, updated_at: new Date().toISOString() })
  });
  if (!response.ok) throw new Error("Could not update render job: " + response.status);
}
async function signedUrl(path) {
  const response = await fetch(SUPABASE_URL + "/storage/v1/object/sign/" + SOURCE_BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST", headers, body: JSON.stringify({ expiresIn: 3600 })
  });
  if (!response.ok) throw new Error("Could not sign scene image: " + response.status);
  const data = await response.json();
  const value = data.signedURL || data.signedUrl;
  return value.startsWith("http") ? value : SUPABASE_URL + "/storage/v1" + (value.startsWith("/") ? value : "/" + value);
}
async function downloadImage(asset, destination) {
  await reserve("cloud_render_media_download_bytes_daily", 12 * 1024 * 1024, 100 * 1024 * 1024);
  const response = await fetch(asset.preview_url || await signedUrl(asset.storage_path));
  if (!response.ok) throw new Error("Could not download scene artwork: " + response.status);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 12 * 1024 * 1024) throw new Error("Scene artwork exceeded the per-image download limit.");
  await writeFile(destination, bytes);
}
async function ensureRenderBucket() {
  const check = await fetch(SUPABASE_URL + "/storage/v1/bucket/" + BUCKET, { headers });
  if (check.ok) return;
  if (check.status !== 404) throw new Error("Could not inspect private video bucket: " + check.status);
  const create = await fetch(SUPABASE_URL + "/storage/v1/bucket", {
    method: "POST", headers,
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: 52428800, allowed_mime_types: ["video/mp4"] })
  });
  if (!create.ok && create.status !== 409) throw new Error("Could not create private video bucket: " + create.status);
}
function wrap(value, max = 42) {
  const words = String(value || "").split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (next.length > max && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}
function stamp(seconds) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const h = String(Math.floor(ms / 3600000)).padStart(2, "0");
  const m = String(Math.floor(ms / 60000) % 60).padStart(2, "0");
  const s = String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  return h + ":" + m + ":" + s + "," + String(ms % 1000).padStart(3, "0");
}
function xml(value) {
  return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
async function makeCreditsSvg(assets, path) {
  const rows = [];
  for (const asset of assets.filter(item => item.visual_source?.type === "licensed_source")) {
    const source = asset.visual_source;
    rows.push((source.title || asset.title) + " · " + (source.artist || "Artist not listed") + " · " + source.license);
    if (source.attribution) rows.push(source.attribution);
    if (source.source_page) rows.push("Source: " + source.source_page);
    if (source.license_url) rows.push("Licence: " + source.license_url);
  }
  let y = 235;
  const body = [];
  for (const row of rows) {
    for (const line of wrap(row, 55)) {
      body.push('<text x="48" y="' + y + '" class="credit">' + xml(line) + "</text>");
      y += 27;
    }
    y += 12;
  }
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280"><rect width="720" height="1280" fill="#070b16"/><text x="48" y="90" class="eyebrow">EXEMPLIQ / IMAGE CREDITS</text><text x="48" y="165" class="heading">Visual sources &amp; licences</text><style>.eyebrow{font:600 22px Arial;fill:#a7d8ff}.heading{font:700 38px Arial;fill:#fff}.credit{font:19px Arial;fill:#f4f6fb}</style>' + body.join("") + '<text x="48" y="1205" class="credit">Licence and attribution details are retained with this production record.</text></svg>';
  await writeFile(path, svg, "utf8");
}
async function run() {
  const query = new URLSearchParams({ select: "id,result,payload,created_at", owner_id: "eq." + OWNER_USER_ID, status: "eq.needs_review", order: "created_at.asc", limit: "20" });
  const response = await fetch(SUPABASE_URL + "/rest/v1/jobs?" + query, { headers });
  if (!response.ok) throw new Error("Could not read video render queue: " + response.status);
  const jobs = await response.json();
  const now = Date.now();
  const job = jobs.find(item => {
    const result = item.result || {};
    if (item.payload?.pipeline?.id !== "daily_science_video" || result.pipeline?.visual_assets_generated !== true) return false;
    const state = result.video_render_status;
    if (!state || state === "queued") return true;
    if (state === "quota_paused") return !result.video_render_resets_at || Date.parse(result.video_render_resets_at) <= now;
    if (state === "failed") return (result.video_render_attempts || 0) < 2 && (!result.video_render_retry_at || Date.parse(result.video_render_retry_at) <= now);
    if (state === "rendering") return (result.video_render_attempts || 0) < 2 && Date.parse(result.video_render_started_at || 0) < now - 45 * 60 * 1000;
    return false;
  });
  if (!job) { console.log("No completed visual package is waiting for cloud rendering."); return; }
  const current = job.result || {};
  const assets = Array.isArray(current.assets) ? current.assets : [];
  const expected = current.pipeline?.scene_count || assets.length;
  if (assets.length < 4 || assets.length > 8 || assets.length !== expected) throw new Error("Scene asset package is incomplete or outside the 4-8 scene limit.");
  const attempt = (current.video_render_attempts || 0) + 1;
  const claimed = { ...current, video_render_status: "rendering", video_render_attempts: attempt, video_render_started_at: new Date().toISOString(), video_render_error: null };
  await patchJob(job.id, claimed);
  let work;
  try {
    await reserve("cloud_video_renders_daily", 1, 1);
    work = await mkdtemp(join(tmpdir(), "exempliq-render-"));
    const model = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
    const segments = [];
    let totalDuration = 0;
    for (let index = 0; index < assets.length; index++) {
      const asset = assets[index];
      if (!String(asset.narration || "").trim()) throw new Error("Scene " + (index + 1) + " is missing narration.");
      const imagePath = join(work, "scene-" + index + ".jpg");
      const audioPath = join(work, "scene-" + index + ".wav");
      const subtitlePath = join(work, "scene-" + index + ".srt");
      const titlePath = join(work, "scene-" + index + "-title.txt");
      const segmentPath = join(work, "segment-" + index + ".mp4");
      await downloadImage(asset, imagePath);
      const audio = await model.generate(String(asset.narration).trim(), { voice: "af_heart" });
      if (!audio?.audio?.length || !audio.sampling_rate) throw new Error("Speech generation failed for scene " + (index + 1) + ".");
      await audio.save(audioPath);
      const duration = audio.audio.length / audio.sampling_rate;
      if (!Number.isFinite(duration) || duration <= 0 || duration > 90) throw new Error("Invalid narration duration for scene " + (index + 1) + ".");
      const caption = wrap(asset.narration, 42).join("\n").replace(/-->/g, "→");
      await writeFile(subtitlePath, "1\n" + stamp(0) + " --> " + stamp(duration) + "\n" + caption + "\n\n", "utf8");
      await writeFile(titlePath, String(asset.title || "The science behind the story").replace(/[\r\n]/g, " ").slice(0, 100), "utf8");
      const vf = "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,zoompan=z='min(zoom+0.00035,1.06)':d=1:s=720x1280:fps=24,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:text='EXEMPLIQ / SCIENCE':fontcolor=white:fontsize=21:x=48:y=54:box=1:boxcolor=black@0.45:boxborderw=10,drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:textfile='" + titlePath + "':fontcolor=white:fontsize=34:x=48:y=105:box=1:boxcolor=black@0.35:boxborderw=10,subtitles='" + subtitlePath + "':force_style='FontName=DejaVu Sans,FontSize=18,PrimaryColour=&H00FFFFFF,OutlineColour=&H80000000,BorderStyle=3,Outline=1,Shadow=0,MarginV=120'";
      await exec("ffmpeg", ["-y", "-loop", "1", "-framerate", "24", "-i", imagePath, "-i", audioPath, "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-tune", "stillimage", "-pix_fmt", "yuv420p", "-r", "24", "-c:a", "aac", "-b:a", "128k", "-shortest", "-t", String(duration), "-movflags", "+faststart", segmentPath], { maxBuffer: 8 * 1024 * 1024 });
      segments.push(segmentPath);
      totalDuration += duration;
      console.log("Rendered scene " + (index + 1) + " of " + assets.length + ".");
    }
    if (assets.some(asset => asset.visual_source?.type === "licensed_source")) {
      const creditsSvg = join(work, "credits.svg");
      const creditsVideo = join(work, "credits.mp4");
      await makeCreditsSvg(assets, creditsSvg);
      await exec("ffmpeg", ["-y", "-loop", "1", "-framerate", "24", "-i", creditsSvg, "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=24000", "-t", "7", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", "24", "-c:a", "aac", "-shortest", creditsVideo], { maxBuffer: 8 * 1024 * 1024 });
      segments.push(creditsVideo);
      totalDuration += 7;
    }
    const concatFile = join(work, "concat.txt");
    await writeFile(concatFile, segments.map(file => "file '" + file.replace(/'/g, "'\\''") + "'").join("\n") + "\n", "utf8");
    const outputPath = join(work, "exempliq-final.mp4");
    await exec("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", concatFile, "-c", "copy", "-movflags", "+faststart", outputPath], { maxBuffer: 8 * 1024 * 1024 });
    const video = new Uint8Array(await readFile(outputPath));
    if (!video.length || video.length > 50 * 1024 * 1024) throw new Error("Rendered MP4 exceeded the 50 MiB per-video safety limit.");
    await reserve("supabase_storage_bytes_daily", video.byteLength, 50 * 1024 * 1024);
    await reserve("supabase_storage_bytes_monthly", video.byteLength, 500 * 1024 * 1024, "month");
    const storagePath = OWNER_USER_ID + "/" + job.id + "/final-video.mp4";
    const upload = await fetch(SUPABASE_URL + "/storage/v1/object/" + BUCKET + "/" + storagePath.split("/").map(encodeURIComponent).join("/"), {
      method: "POST", headers: { ...headers, "Content-Type": "video/mp4", "x-upsert": "true" }, body: video
    });
    if (!upload.ok) throw new Error("Could not upload rendered MP4: " + upload.status);
    const sign = await fetch(SUPABASE_URL + "/storage/v1/object/sign/" + BUCKET + "/" + storagePath.split("/").map(encodeURIComponent).join("/"), {
      method: "POST", headers, body: JSON.stringify({ expiresIn: 604800 })
    });
    if (!sign.ok) throw new Error("Could not create MP4 preview link: " + sign.status);
    const signed = await sign.json();
    const signedPath = signed.signedURL || signed.signedUrl;
    const videoUrl = signedPath.startsWith("http") ? signedPath : SUPABASE_URL + "/storage/v1" + (signedPath.startsWith("/") ? signedPath : "/" + signedPath);
    const complete = { ...claimed, video_render_status: "ready", video_rendered_at: new Date().toISOString(), video_storage_path: storagePath, video_url: videoUrl, video_content_type: "video/mp4", video_duration_seconds: Math.round(totalDuration), video_render_engine: "GitHub-hosted Ubuntu runner + Kokoro ONNX + FFmpeg", video_render_error: null };
    await patchJob(job.id, complete);
    console.log("Cloud video render completed for job " + job.id + ".");
  } catch (error) {
    const isQuota = error instanceof QuotaError;
    const failed = { ...claimed, video_render_status: isQuota ? "quota_paused" : "failed", video_render_retry_at: isQuota ? null : new Date(Date.now() + 60 * 60 * 1000).toISOString(), video_render_resets_at: isQuota ? error.resetAt : null, video_render_error: String(error?.message || error).slice(0, 500) };
    await patchJob(job.id, failed);
    throw error;
  } finally {
    if (work) await rm(work, { recursive: true, force: true });
  }
}
await run();
