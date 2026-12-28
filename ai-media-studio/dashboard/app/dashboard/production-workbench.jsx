"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

const GATEWAY_URL = "https://ai-media-studio-ai-gateway.shyam-suresh3.workers.dev/v1/generate";
const starterStory = `The storm outside has severed the link to the mainland. Power's flickering, but the generator holds. I was testing the shortwave, trying to catch a weather report. Instead, I got a voice. It wasn't static. It sounded like it was underwater. I tried to reply. I asked for a location. It said it had been waiting for this frequency for a long time. It said it was coming up. Then the generator died. The lights went out. Something was right outside the reinforced glass.`;

export default function ProductionWorkbench() {
  const [story, setStory] = useState(starterStory);
  const [productionPack, setProductionPack] = useState("");
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function createProductionPack() {
    setError("");
    setMessage("");
    if (story.trim().length < 40) {
      setError("Add the approved voiceover script first.");
      return;
    }
    const objective = [
      "You are a practical short-form video production director and post-production supervisor.",
      "Create a production-ready asset and edit plan for the story below. This is a planning package, NOT a rendered video. Do not claim to create, upload, synthesize or render media files.",
      "Target: vertical 9:16 video, 1080x1920, 45-60 seconds, global English audience, suspenseful cinematic tone. Prefer original, self-created or openly licensed assets. Do not request copyrighted footage, named actors, branded characters or imitation of a living creator.",
      "Keep the complete response below 25,000 characters. Be concise and specific. Do not repeat the story in full.",
      "Return sections in this exact order:",
      "1. Production overview: title, target runtime, aspect ratio, frame size, frame rate recommendation and mood.",
      "2. Voiceover direction: delivery, pacing, pauses, pronunciation notes and recording checklist. Do not rewrite the approved script.",
      "3. Scene-by-scene timeline: continuous time ranges covering the full runtime; exact voiceover phrase for each scene; visual action; camera/framing/movement; transition; caption text; sound effect; music cue. Avoid gaps, overlaps and reveals before the spoken line.",
      "4. Visual asset manifest: one distinct image/video asset per scene, with a detailed original generation prompt, negative prompt, aspect ratio, and continuity notes to keep the radio, room, operator, window and ocean visually consistent. Include a note that image prompts are prompts only, not generated images.",
      "5. Audio manifest: voiceover segments, ambience, sound effects and music bed with start/end times and mix guidance. Do not name copyrighted tracks.",
      "6. Captions: provide an SRT subtitle draft with timestamps aligned to the voiceover. Use short readable lines. Mark any atmospheric text that is not spoken.",
      "7. Edit decision list: ordered clips, duration, crop/position, transitions, audio layers, captions and final fade. Ensure total duration matches the timeline.",
      "8. Rights/accessibility/quality checklist: asset provenance, contrast, caption readability, sound-only information duplicated visually, loudness consistency, factual and originality caveats.",
      "9. Manual assembly instructions using free tools where possible, plus a list of exact files the editor needs. Be honest about steps that still require external tools or human action.",
      "Story voiceover:",
      story.trim()
    ].join("\n");
    if (objective.length > 35000) {
      setError("The story and production instructions exceed 35,000 characters. Shorten the input before continuing.");
      return;
    }
    setWorking(true);
    try {
      const supabase = createClient();
      const { data: { session }, error: authError } = await supabase.auth.getSession();
      if (authError || !session?.access_token) throw new Error("Your sign-in session could not be found. Please sign in again.");
      const response = await fetch(GATEWAY_URL, {
        method: "POST",
        headers: { "Authorization": `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ agent_id: "media_studio", objective })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `The AI gateway returned HTTP ${response.status}.`);
      if (typeof result.output !== "string" || !result.output.trim()) throw new Error("The AI returned an empty production package.");
      setProductionPack(result.output);
      setMessage(`Production plan created with ${result.model || "Cloudflare Workers AI"}. No media files have been generated yet.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the production plan.");
    } finally {
      setWorking(false);
    }
  }

  function downloadPack() {
    const blob = new Blob([productionPack], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "the-silent-frequency-production-pack.md";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel production-workbench" id="video-production">
      <div className="panel-heading">
        <div><span className="eyebrow">VIDEO / PRODUCTION WORKFLOW</span><h2>Video production workbench</h2></div>
        <span className="count neutral">Phase 1 · Planning</span>
      </div>
      <p className="workbench-intro">Turn an approved voiceover into a timed production blueprint: scene prompts, visual continuity, audio cues, captions and an edit decision list. This stage creates the plan, not the finished MP4.</p>
      <div className="production-step-row">
        <span className="production-step active">01 Story</span><span className="production-step active">02 Production plan</span><span className="production-step">03 Media assets</span><span className="production-step">04 Assembly</span>
      </div>
      <label className="production-label" htmlFor="approved-voiceover">Approved voiceover script</label>
      <textarea id="approved-voiceover" className="draft-editor production-script" value={story} onChange={(event) => setStory(event.target.value)} rows={7} />
      <div className="workbench-actions">
        <button type="button" onClick={createProductionPack} disabled={working || !story.trim()}>{working ? "Building production plan…" : "Create production plan"}</button>
      </div>
      {error && <p className="workbench-error" role="alert">{error}</p>}
      {message && <p className="queue-message" role="status">{message}</p>}
      {productionPack && <div className="workbench-result">
        <div className="workbench-result-head"><strong>Production package</strong><span>Editable · not rendered media</span></div>
        <textarea className="draft-editor" aria-label="Production package" value={productionPack} onChange={(event) => setProductionPack(event.target.value)} rows={20} />
        <div className="workbench-actions"><button type="button" onClick={downloadPack}>Download production pack (.md)</button></div>
      </div>}
      <div className="production-next">
        <strong>What this stage prepares</strong>
        <ul>
          <li>Timed scene and shot plan</li>
          <li>Original visual prompts and continuity notes</li>
          <li>Voiceover, music and sound-effect cue sheet</li>
          <li>SRT captions and edit decision list</li>
        </ul>
        <p>Actual voice synthesis, image generation and MP4 rendering are separate integrations. They are not represented as complete until files are genuinely produced and tested.</p>
      </div>
    </section>
  );
}
