import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ configured: false }, { status: 503 });
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = process.env.OWNER_USER_ID;
  if (error || !data?.claims?.sub || !ownerId || data.claims.sub !== ownerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const configured = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET && process.env.YOUTUBE_REFRESH_TOKEN);
  return NextResponse.json({ configured, platform: "youtube", defaultPrivacy: "private" }, { headers: { "Cache-Control": "no-store" } });
}
