import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

async function getAccessToken() {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.YOUTUBE_CLIENT_ID,
      client_secret: process.env.YOUTUBE_CLIENT_SECRET,
      refresh_token: process.env.YOUTUBE_REFRESH_TOKEN,
      grant_type: "refresh_token"
    }),
    cache: "no-store"
  });
  if (!response.ok) throw new Error("YouTube OAuth could not authorise this upload. Check the server-side OAuth credentials and upload scope.");
  const token = await response.json();
  if (!token.access_token) throw new Error("YouTube OAuth returned no access token.");
  return token.access_token;
}

export async function POST(request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Database connection is not configured." }, { status: 503 });
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = process.env.OWNER_USER_ID;
  if (authError || !claims?.claims?.sub || !ownerId || claims.claims.sub !== ownerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!process.env.YOUTUBE_CLIENT_ID || !process.env.YOUTUBE_CLIENT_SECRET || !process.env.YOUTUBE_REFRESH_TOKEN) {
    return NextResponse.json({ error: "YouTube upload is not configured. Add the three server-side OAuth secrets in the hosting environment." }, { status: 503 });
  }

  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (typeof body.job_id !== "string" || body.job_id.length > 100) return NextResponse.json({ error: "A valid job ID is required." }, { status: 400 });

  const { data: job, error: jobError } = await supabase.from("jobs")
    .select("id, owner_id, status, payload, result")
    .eq("id", body.job_id).eq("owner_id", ownerId).eq("status", "approved").maybeSingle();
  if (jobError) return NextResponse.json({ error: "Could not validate the approved video." }, { status: 500 });
  if (!job) return NextResponse.json({ error: "Only an owner-approved item can be uploaded." }, { status: 409 });

  const result = job.result || {};
  const pack = result.publishing_package || {};
  if (pack.status !== "ready" || pack.platform !== "youtube" || !result.video_url || !result.video_storage_path) {
    return NextResponse.json({ error: "The approved item is missing a complete YouTube package or rendered MP4." }, { status: 409 });
  }
  if (result.youtube?.video_id) return NextResponse.json({ error: "This item has already been uploaded to YouTube.", video_id: result.youtube.video_id }, { status: 409 });

  try {
    const accessToken = await getAccessToken();
    const mediaResponse = await fetch(result.video_url, { cache: "no-store" });
    if (!mediaResponse.ok) throw new Error("The private MP4 could not be downloaded from storage.");
    const contentLength = Number(mediaResponse.headers.get("content-length") || 0);
    if (contentLength > MAX_VIDEO_BYTES) throw new Error("The MP4 exceeds the 50 MiB upload safety limit.");
    const videoBytes = new Uint8Array(await mediaResponse.arrayBuffer());
    if (!videoBytes.byteLength || videoBytes.byteLength > MAX_VIDEO_BYTES) throw new Error("The MP4 is empty or exceeds the 50 MiB upload safety limit.");

    const metadata = {
      snippet: {
        title: pack.title.slice(0, 100),
        description: [pack.description, (pack.hashtags || []).map(tag => "#" + tag.replace(/^#/, "")).join(" ")].filter(Boolean).join("\n\n").slice(0, 5000),
        tags: (pack.tags || []).slice(0, 15),
        categoryId: "28"
      },
      status: { privacyStatus: "private", selfDeclaredMadeForKids: false }
    };
    const initiate = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4",
        "X-Upload-Content-Length": String(videoBytes.byteLength)
      },
      body: JSON.stringify(metadata),
      cache: "no-store"
    });
    if (!initiate.ok) throw new Error("YouTube did not create an upload session. Check channel access, API enablement and OAuth scope.");
    const uploadUrl = initiate.headers.get("location");
    if (!uploadUrl || !uploadUrl.startsWith("https://www.googleapis.com/")) throw new Error("YouTube returned an invalid upload session URL.");

    const uploaded = await fetch(uploadUrl, {
      method: "PUT",
      headers: { Authorization: "Bearer " + accessToken, "Content-Type": "video/mp4", "Content-Length": String(videoBytes.byteLength) },
      body: videoBytes,
      cache: "no-store"
    });
    if (!uploaded.ok) throw new Error("YouTube upload did not complete. The video remains approved in ExempliQ; check YouTube Studio before retrying.");
    const youtube = await uploaded.json();
    if (!youtube.id) throw new Error("YouTube did not return a video ID. Check YouTube Studio before retrying.");

    const { error: saveError } = await supabase.from("jobs").update({
      result: { ...result, youtube: { video_id: youtube.id, url: "https://www.youtube.com/watch?v=" + youtube.id, privacy_status: "private", uploaded_at: new Date().toISOString() } },
      updated_at: new Date().toISOString()
    }).eq("id", job.id).eq("owner_id", ownerId).eq("status", "approved");
    if (saveError) return NextResponse.json({ error: "Upload completed, but ExempliQ could not save the YouTube video ID. Check YouTube Studio before retrying.", video_id: youtube.id }, { status: 502 });
    return NextResponse.json({ uploaded: true, privacy_status: "private", video_id: youtube.id, url: "https://www.youtube.com/watch?v=" + youtube.id });
  } catch (error) {
    return NextResponse.json({ error: error.message || "YouTube upload failed." }, { status: 502 });
  }
}
