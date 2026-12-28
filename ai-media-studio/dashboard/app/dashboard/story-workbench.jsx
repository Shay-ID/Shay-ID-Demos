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
  const [qaDraft, setQaDraft] = useState("");
  const [checked, setChecked] = useState([]);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [generationInfo, setGenerationInfo] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [reviewInfo, setReviewInfo] = useState("");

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

  async function getAccessToken() {
    const supabase = createClient();
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error || !session?.access_token) {
      throw new Error("Your sign-in session could not be found. Sign out and sign in again, then retry.");
    }
    return session.access_token;
  }

  async function callGateway(agentId, objective) {
    if (objective.length < 12 || objective.length > 12000) {
      throw new Error("The request is outside the gateway's 12,000-character limit. Shorten the story draft and try again.");
    }
    const token = await getAccessToken();
    const response = await fetch(GATEWAY_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ agent_id: agentId, objective })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || `The AI gateway returned an error (HTTP ${response.status}).`);
    }
    if (typeof result.output !== "string" || !result.output.trim()) {
      throw new Error("The AI gateway responded, but the generated result was empty.");
    }
    return result;
  }

  async function generateWithAI() {
    setGenerationError("");
    setGenerationInfo("");
    if (prompt.length < 12 || prompt.length > 8000) {
      setGenerationError("The brief is too long. Shorten it so the complete production prompt is under 12,000 characters.");
      return;
    }
    setGenerating(true);
    try {
      const result = await callGateway("media_studio", prompt);
      setDraft(result.output);
      setQaDraft("");
      setReviewError("");
      setReviewInfo("");
      setGenerationInfo(`Generated with ${result.model || "Cloudflare Workers AI"}. This is a draft and still needs your review.`);
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : "Generation failed. Please try again.");
    } finally {
      setGenerating(false);
    }
  }

  async function runEditorialQA() {
    setReviewError("");
    setReviewInfo("");
    const objective = [
      "You are the editorial quality reviewer for a short-form story production studio.",
      "Review the complete production pack below. Do not claim external research or plagiarism checks were performed.",
      "Audit the story as a strict continuity editor, not a cheerleader. Build a private consistency map before writing: identify the exact setting, who the subject is, where they are, what the system controls, what each technical term refers to, and what causes each event. Every term introduced in the premise, script, visuals and captions must refer to the same world and same subject.",
      "Check narrative cause-and-effect; character, setting and terminology consistency; whether every reveal is prepared; whether the ending pays off the setup; whether the shot list and captions match the script; factual/scientific claims; originality risks; accessibility and realistic production feasibility. Flag contradictions between premise, script, shots, captions and production notes, not only contradictions inside the voiceover.",
      "Calculate the voiceover word count from spoken words only, excluding headings, timestamps and stage directions. Estimate duration at 130, 140 and 150 words per minute. Target 120-130 spoken words for a 45-60 second short. If the script does not fit, revise it and recalculate the final script. Never repeat the original estimated word count without recounting the revised script.",
      "For temperature, pressure, distance, power and other measurements, state units explicitly and keep them consistent. If using 98.6 as human body temperature, write 98.6°F (37°C) and establish whose body is being monitored and where that person is. Do not imply 98.6°C. Do not introduce unexplained terms such as pilot, subject, core, reactor, generator or analog core. Either establish each term clearly in the premise and visuals or remove it. Use technically plausible language; do not replace one vague technical phrase with another.",
      "After drafting the revision, run a second private continuity audit against your consistency map. Correct every contradiction you introduced or retained. If a detail cannot be made coherent without inventing facts, simplify or remove it and disclose the assumption. Ensure timestamps cover the full runtime without gaps or conflicting actions; captions must match the revised narration.",
      "Return these sections: 1) Overall verdict (Needs major revision / Ready for human review). 2) Critical continuity and logic issues found in the original. 3) Timing and word-count calculation for the original and revised scripts, including duration at 130/140/150 wpm. 4) Fact, originality, accessibility and production risks. 5) Complete revised production pack with all nine original sections retained. 6) Revision self-audit checklist confirming setting, subject, units, technical terms, cause-and-effect, timestamps, captions and runtime are consistent. Mark any remaining unresolved item explicitly. Do not invent sources or claim that originality is proven.",
      "",
      "PRODUCTION PACK TO REVIEW:",
      draft
    ].join("\n");
    setReviewing(true);
    try {
      const result = await callGateway("media_quality", objective);
      setQaDraft(result.output);
      setReviewInfo(`Editorial QA completed with ${result.model || "Cloudflare Workers AI"}. Review the findings before applying the revision.`);
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : "Editorial QA failed. Please try again.");
    } finally {
      setReviewing(false);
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

  function downloadText(text, filename) {
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel story-workbench" aria-labelledby="story-workbench-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">PRODUCTION / AI-ASSISTED WORKFLOW</span><h2 id="story-workbench-heading">Story production workbench</h2></div>
        <span className="count neutral">Gateway deployed</span>
      </div>
      <p className="workbench-intro">Generate an original story pack, then run a separate editorial QA pass for continuity, timing, factual-risk and production checks. Nothing is published automatically.</p>
      <div className="workbench-form">
        <label htmlFor="story-brief">Story brief</label>
        <textarea id="story-brief" value={brief} onChange={(event) => setBrief(event.target.value)} rows={4} />
        <label htmlFor="production-prompt">Production prompt sent to the AI</label>
        <textarea id="production-prompt" value={prompt} readOnly rows={12} />
        <div className="workbench-actions">
          <button type="button" onClick={generateWithAI} disabled={generating || reviewing || !brief.trim()}>{generating ? "Generating…" : "Generate with AI"}</button>
          <button type="button" onClick={copyPrompt}>{copied ? "Copied" : "Copy prompt"}</button>
        </div>
        {generationError && <p className="workbench-error" role="alert">{generationError}</p>}
        {generationInfo && <p className="queue-message" role="status">{generationInfo}</p>}
      </div>
      <div className="workbench-result">
        <div className="workbench-result-head"><strong>AI-generated draft</strong><span>Editable · not approved for publishing</span></div>
        <textarea aria-label="AI-generated story pack" className="draft-editor" placeholder="Your AI-generated production pack will appear here…" value={draft} onChange={(event) => setDraft(event.target.value)} rows={12} />
        <div className="workbench-actions">
          <button type="button" onClick={() => downloadText(draft, "media-studio-draft.md")} disabled={!draft.trim()}>Download draft (.md)</button>
          <button type="button" onClick={runEditorialQA} disabled={!draft.trim() || reviewing || generating}>{reviewing ? "Reviewing…" : "Run editorial QA"}</button>
        </div>
        {reviewError && <p className="workbench-error" role="alert">{reviewError}</p>}
        {reviewInfo && <p className="queue-message" role="status">{reviewInfo}</p>}
      </div>
      {qaDraft && (
        <div className="workbench-result">
          <div className="workbench-result-head"><strong>Editorial QA report and proposed revision</strong><span>Separate review · not applied yet</span></div>
          <textarea aria-label="Editorial QA report and proposed revised story pack" className="draft-editor" value={qaDraft} onChange={(event) => setQaDraft(event.target.value)} rows={16} />
          <div className="workbench-actions">
            <button type="button" onClick={() => { setDraft(qaDraft); setQaDraft(""); setReviewInfo("The proposed QA revision has replaced the working draft. Review it before approval."); }}>Apply revised draft</button>
            <button type="button" onClick={() => downloadText(qaDraft, "media-studio-editorial-qa.md")}>Download QA report (.md)</button>
          </div>
        </div>
      )}
      <div className="editorial-check">
        <div className="workbench-result-head"><strong>Human editorial gate</strong><span>{checked.length} / {rules.length} checked</span></div>
        {rules.map((rule, index) => (
          <label className="editorial-rule" key={rule}>
            <input type="checkbox" checked={checked.includes(index)} onChange={(event) => setChecked(current => event.target.checked ? [...current, index] : current.filter(item => item !== index))} />
            <span>{rule}</span>
          </label>
        ))}
        <p className="workbench-intro">AI QA is an editorial assistant, not a verified plagiarism scan or external fact-check. Check factual claims and rights before publishing.</p>
      </div>
    </section>
  );
}
