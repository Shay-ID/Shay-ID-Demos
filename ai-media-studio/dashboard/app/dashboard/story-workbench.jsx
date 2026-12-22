"use client";

import { useMemo, useState } from "react";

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

  const prompt = useMemo(() => [
    "Act as a senior short-form story producer and instructional editor.",
    "Create one complete, original faceless-video production pack from this brief:",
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
        <div><span className="eyebrow">PRODUCTION PLANNING / MANUAL WORKFLOW</span><h2 id="story-workbench-heading">Story production workbench</h2></div>
        <span className="count neutral">No API required</span>
      </div>
      <p className="workbench-intro">Build a production-ready prompt here, use any writing process you choose outside this dashboard, then bring the result back for a structured editorial check. This dashboard has no AI provider connection and does not send your brief anywhere.</p>
      <div className="workbench-form">
        <label htmlFor="story-brief">Story brief</label>
        <textarea id="story-brief" value={brief} onChange={(event) => setBrief(event.target.value)} rows={4} />
        <label htmlFor="production-prompt">Production prompt</label>
        <textarea id="production-prompt" value={prompt} readOnly rows={12} />
        <div className="workbench-actions">
          <button type="button" onClick={copyPrompt}>{copied ? "Copied" : "Copy prompt"}</button>
        </div>
      </div>
      <div className="workbench-result">
        <div className="workbench-result-head"><strong>Bring the draft back here</strong><span>Stays in this page until you leave</span></div>
        <textarea aria-label="Paste generated story pack" className="draft-editor" placeholder="Paste your completed production pack here…" value={draft} onChange={(event) => setDraft(event.target.value)} rows={12} />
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
