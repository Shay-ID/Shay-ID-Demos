"use client";

import { useMemo, useState } from "react";
import { createClient } from "../../lib/supabase/client";

const GATEWAY_URL = "https://ai-media-studio-ai-gateway.shyam-suresh3.workers.dev/v1/generate";
const starterBrief = "Create an original suspense story for a faceless short video. Audience: global English-speaking adults. Duration: 45-60 seconds. Tone: atmospheric, intelligent, emotionally engaging. Avoid gore, copied plots, and unsupported factual claims.";

const rules = [
  "The hook creates curiosity in the first two seconds.",
  "The story is original and does not imitate a living creator.",
  "The narration fits 45-60 seconds when read aloud.",
  "The ending pays off the setup and makes logical sense.",
  "The shot list can be produced with free or self-created assets.",
  "No factual claim is presented without a source or verification note.",
  "Captions are concise, readable and do not rely on colour alone."
];

export default function StoryWorkbench() {
  const [brief, setBrief] = useState(starterBrief);
  const [draft, setDraft] = useState("");
  const [checked, setChecked] = useState([]);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generationInfo, setGenerationInfo] = useState("");

  const prompt = useMemo(() => [
    "Act as a senior short-form story producer and instructional editor.",
    "Create one complete, original, faceless-video production pack from this brief:",
    brief.trim(),
    "",
    "Return these sections in order:",
    "1. Three title options and one recommended title.",
    "2. A one-sentence premise and the intended audience.",
    "3. A 45-60 second voiceover script with a strong opening hook and satisfying ending.",
    "4. A timestamped visual shot list. Use original, generic visual directions that can be made with free tools or self-created assets. Do not request copyrighted footage.",
    "5. On-screen captions, broken into short readable beats.",
    "6. Sound and music mood suggestions, without naming copyrighted tracks.",
    "7. Thumbnail concept and a short image-generation prompt.",
    "8. A factual-claims and originality check. Mark anything that needs external verification; never invent sources.",
    "9. A production checklist and estimated spoken word count.",
    "Keep the story original. Do not copy or closely paraphrase an existing script, story, creator, or distinctive style. Do not claim that you browsed or verified anything."
  ].join("\n"), [brief]);

  async function generateWithAI() {
    setGenerationError("");
    setGenerationInfo("");
    if (prompt.length < 12 || prompt.length > 3000) {
      setGenerationError("The brief is too long for this first test. Shorten it so the complete production prompt is under 3,000 characters.");
      return;
    }

    setGenerating(true);
    try {
      const supabase = createClient();
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session?.access_token) {
        throw new Error("Your sign-in session could not be found. Sign out and sign in again, then retry.");
      }

      const response = await fetch(GATEWAY_URL, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${session.access_token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          agent_id: "media_studio",
          objective: prompt
        })
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.error || `The AI gateway returned an error (HTTP ${response.status}).`);
      }
      if (typeof result.output !== "string" || !result.output.trim()) {
        throw new Error("The AI gateway responded, but the generated result was empty.");
      }

      setDraft(result.output);
      setGenerationInfo(`Generated with ${result.model || "Cloudflare Workers AI"}. This is a draft and still needs your review.`);
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : "Generation failed. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  function downloadDraft() {
    const blob = new Blob([draft], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "media-studio-draft.md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel story-workbench" aria-labelledby="story-workbench-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">PRODUCTION / AI-ASSISTED WORKFLOW</span><h2 id="story-workbench-heading">Story production workbench</h2></div>
        <span className="count neutral">Gateway deployed</span>
      </div>
      <p className="workbench-intro">Your first live AI connection is ready to test. Submit a story brief to the private Cloudflare Worker. Your Supabase sign-in is checked before generation. Nothing is published automatically.</p>
      <div className="workbench-form">
        <label htmlFor="story-brief">Story brief</label>
        <textarea id="story-brief" value={brief} onChange={(event) => setBrief(event.target.value)} rows={4} />
        <label htmlFor="production-prompt">Production prompt sent to the AI</label>
        <textarea id="production-prompt" value={prompt} readOnly rows={12} />
        <div className="workbench-actions">
          <button type="button" onClick={generateWithAI} disabled={generating || !brief.trim()}>{generating ? "Generating…" : "Generate with AI"}</button>
          <button type="button" onClick={copyPrompt}>{copied ? "Copied" : "Copy prompt"}</button>
        </div>
        {generationError && <p className="workbench-error" role="alert">{generationError}</p>}
        {generationInfo && <p className="queue-message" role="status">{generationInfo}</p>}
      </div>
      <div className="workbench-result">
        <div className="workbench-result-head"><strong>AI-generated draft</strong><span>Editable · not approved for publishing</span></div>
        <textarea aria-label="AI-generated story pack" className="draft-editor" placeholder="Your AI-generated production pack will appear here…" value={draft} onChange={(event) => setDraft(event.target.value)} rows={12} />
        <div className="workbench-actions"><button type="button" onClick={downloadDraft} disabled={!draft.trim()}>Download draft (.md)</button></div>
      </div>
      <div className="editorial-check">
        <div className="workbench-result-head"><strong>Human editorial gate</strong><span>{checked.length} / {rules.length} checked</span></div>
        {rules.map((rule, index) => (
          <label className="editorial-rule" key={rule}>
            <input type="checkbox" checked={checked.includes(index)} onChange={(event) => setChecked(current => event.target.checked ? [...current, index] : current.filter(item => item !== index))} />
            <span>{rule}</span>
          </label>
        ))}
        <p className="workbench-intro">This checklist is a review aid, not an automated fact-check or approval. Verify claims and rights before publishing.</p>
      </div>
    </section>
  );
}
