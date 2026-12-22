import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM_INSTRUCTION = [
  "You are the private AI assistant for an owner-controlled media and digital-products studio.",
  "For this connection test, produce original text only.",
  "Do not claim to have browsed the web, verified facts, checked trends, or taken external actions.",
  "Do not reproduce copyrighted scripts or imitate a living creator's distinctive style.",
  "Be concise, useful, and transparent about uncertainty."
].join(" ");

export async function POST(request) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Owner authentication is not configured yet." }, { status: 503 });
  }

  const { data: claims, error: authError } = await supabase.auth.getClaims();
  const ownerId = process.env.OWNER_USER_ID;
  if (authError || !claims?.claims?.sub || !ownerId || claims.claims.sub !== ownerId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Gemini is not configured. Add GEMINI_API_KEY to the hosting provider's server-side environment settings." }, { status: 503 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const prompt = String(body.prompt ?? "").trim();
  if (prompt.length < 12 || prompt.length > 2000) {
    return NextResponse.json({ error: "Enter a prompt between 12 and 2,000 characters." }, { status: 400 });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.55,
        maxOutputTokens: 700
      }
    });

    const text = response.text?.trim();
    if (!text) {
      return NextResponse.json({ error: "Gemini returned an empty response. Try a different prompt." }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      text
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      error: "Gemini could not complete the request. Check the API key, model access and API quota in Google AI Studio."
    }, { status: 502 });
  }
}
