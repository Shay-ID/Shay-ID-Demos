"use client";

import { useCallback, useEffect, useState } from "react";
import LocalVideoRenderer from "./local-video-renderer";

async function readResponse(response) {
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Request failed (HTTP ${response.status}).`);
  return result;
}

export default function JobQueue() {
  const [jobs, setJobs] = useState([]);
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");
  const [youtubeConfigured, setYoutubeConfigured] = useState(false);
  const [topic, setTopic] = useState("");
  const [researchDepth, setResearchDepth] = useState("deep");
  const [topicBusy, setTopicBusy] = useState(false);

  const loadJobs = useCallback(async () => {
    const response = await fetch("/api/jobs", { cache: "no-store", headers: { Accept: "application/json" } });
    const result = await readResponse(response);
    setJobs(result.jobs ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/youtube/status", { cache: "no-store" }).then(readResponse).then(result => { if (active) setYoutubeConfigured(result.configured === true); }).catch(() => { if (active) setYoutubeConfigured(false); });
    const refresh = async () => {
      try {
        const response = await fetch("/api/jobs", { cache: "no-store", headers: { Accept: "application/json" } });
        const result = await readResponse(response);
        if (active) { setJobs(result.jobs ?? []); setMessage(""); }
      } catch (error) {
        if (active) setMessage(`Production activity unavailable: ${error.message}`);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  async function submitTopic(event) {
    event.preventDefault();
    const cleanTopic = topic.trim();
    if (cleanTopic.length < 8) { setMessage("Please enter a specific topic (at least 8 characters)."); return; }
    setTopicBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          agent_id: "media_trend_intelligence",
          capability: "trend_research",
          objective: [
            "OWNER-REQUESTED TOPIC RESEARCH",
            "Research this exact topic: " + cleanTopic,
            "Research depth: " + researchDepth,
            "Produce a source-traceable research report, not a video script or publishing package.",
            "Prioritise the requested topic. Separate current reporting/search-interest signals from scientific papers and established background knowledge.",
            "Include an executive summary, key findings, known vs uncertain, dated evidence, source links, counterarguments, implications and follow-up questions.",
            "Never invent sources, statistics, quotes or URLs. Flag gaps and claims needing human verification."
          ].join("\n"),
          payload: { research_request: { topic: cleanTopic, depth: researchDepth, output_mode: "research_report", owner_requested: true } }
        })
      });
      const result = await readResponse(response);
      setTopic("");
      setMessage("Research request queued. It uses the existing Trend Intelligence agent and the same quota controls. The report will appear below for owner review.");
      await loadJobs();
    } catch (error) {
      setMessage(error.message || "The research request could not be queued.");
    } finally { setTopicBusy(false); }
  }

  async function uploadToYouTube(job) {
    setBusyId(job.id);
    setMessage("");
    try {
      const response = await fetch("/api/youtube/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ job_id: job.id })
      });
      const result = await readResponse(response);
      setMessage(`Uploaded privately to YouTube: ${result.url}`);
      await loadJobs();
    } catch (error) {
      setMessage(error.message || "YouTube upload failed.");
    } finally {
      setBusyId("");
    }
  }

  async function approve(job) {
    setBusyId(job.id);
    setMessage("");
    try {
      const response = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ job_id: job.id, action: "approve" })
      });
      await readResponse(response);
      setMessage("Owner approval recorded. Publishing is a separate action; no platform post has been made yet.");
      await loadJobs();
    } catch (error) {
      setMessage(error.message || "Approval could not be recorded.");
    } finally {
      setBusyId("");
    }
  }

  const review = jobs.filter(job => job.status === "needs_review");
  const active = jobs.filter(job => ["queued", "running"].includes(job.status));
  return (
    <>
    <section className="panel topic-studio" id="topic-studio">
      <div className="panel-heading">
        <div><span className="eyebrow">OWNER-LED RESEARCH</span><h2>Topic Studio</h2></div>
        <span className="count neutral">Research only</span>
      </div>
      <p className="workbench-intro">Give ExempliQ a topic and let Trend Intelligence build a source-traceable research report. This does not start video production or publish anything.</p>
      <form className="topic-form" onSubmit={submitTopic}>
        <label htmlFor="research-topic">What should the agent research?</label>
        <textarea id="research-topic" value={topic} onChange={event => setTopic(event.target.value)} maxLength={1200} rows={3} placeholder="Example: How artificial intelligence is changing education in Europe" required />
        <div className="topic-form-bottom">
          <label htmlFor="research-depth">Research depth</label>
          <select id="research-depth" value={researchDepth} onChange={event => setResearchDepth(event.target.value)}>
            <option value="quick">Quick scan</option>
            <option value="deep">Deep research</option>
            <option value="investigative">Investigative review</option>
          </select>
          <button type="submit" disabled={topicBusy || topic.trim().length < 8}>{topicBusy ? "Queuing research…" : "Research this topic"}</button>
        </div>
      </form>
      <p className="panel-note">Uses existing Trend Intelligence and the configured free-tier quota ledger. Source coverage depends on topic relevance and feed availability. Reports are evidence-traceable, not a substitute for expert fact-checking.</p>
    </section>
    <section className="panel queue-panel" id="approvals">
      <div className="panel-heading">
        <div><span className="eyebrow">OWNER CONTROL</span><h2>Approval centre</h2></div>
        <span className="count neutral">{review.length} awaiting review</span>
      </div>
      {message && <p className="queue-message" role="status">{message}</p>}
      {active.length > 0 && <p className="workbench-intro">{active.length} task(s) are queued or running. The dashboard refreshes automatically.</p>}
      <div className="queue-list">
        {jobs.length === 0
          ? <p className="empty-queue">No production items have arrived yet.</p>
          : jobs.slice(0, 20).map(job => (
            <article className="queue-item" key={job.id}>
              <div className="queue-item-copy">
                <strong>{String(job.capability || "Production task").replaceAll("_", " ")}</strong>
                {job.payload?.pipeline?.id === "daily_science_video" && <span className="pipeline-progress">Science media pipeline · {job.status === "needs_review" ? (job.result?.pipeline?.visual_assets_generated ? `QA passed · ${job.result?.assets?.length || 0} scene visuals · ${job.result?.video_render_status === "ready" ? "MP4 ready" : "video " + (job.result?.video_render_status || "queued")}` : job.result?.pipeline?.qa_gate === "REVISE_OR_UNCLEAR" ? "QA hold · owner review required" : "Ready for owner review") : `Stage ${(job.payload.pipeline.stage_index ?? 0) + 1} of 4`}</span>}
                <span>{job.objective}</span>
                {Array.isArray(job.result?.assets) && job.result.assets.length > 0 && <div className="visual-asset-grid">{job.result.assets.map((asset, index) => <figure className="visual-asset" key={asset.storage_path || index}><img src={asset.preview_url} alt={asset.title || `Generated scene ${index + 1}`} loading="lazy" /><figcaption><strong>{asset.title || `Scene ${index + 1}`}</strong>{asset.narration && <span>{asset.narration}</span>}{asset.visual_source?.type === "licensed_source" && <span className="visual-source-note">Openly licensed · {asset.visual_source.provider} · <a href={asset.visual_source.license_url} target="_blank" rel="noreferrer">{asset.visual_source.license}</a> · Artist: {asset.visual_source.artist || "Not listed"} · <a href={asset.visual_source.source_page} target="_blank" rel="noreferrer">Source and attribution</a></span>}{asset.visual_source?.type === "generated" && <span className="visual-source-note">AI-generated · {asset.visual_source.provider}{asset.visual_source.model && " · " + asset.visual_source.model}{asset.visual_source.model_license && <> · <a href={asset.visual_source.model_license_url} target="_blank" rel="noreferrer">{asset.visual_source.model_license}</a></>}</span>}</figcaption></figure>)}</div>}
                {job.result?.video_render_status && job.result.video_render_status !== "ready" && <span className="pipeline-progress">Cloud video render · {String(job.result.video_render_status).replaceAll("_", " ")}{job.result.video_render_error ? " · " + job.result.video_render_error : ""}</span>}
                {job.result?.video_url && <video controls preload="metadata" style={{ width: "min(100%, 320px)", marginTop: 10, borderRadius: 8 }} src={job.result.video_url}>Video preview</video>}
                {job.status === "approved" && job.payload?.pipeline?.id === "daily_science_video" && job.result?.publishing_package?.status === "ready" && <div className="approval-control">
                  {job.result?.youtube?.video_id
                    ? <span className="pipeline-progress">Uploaded privately · <a href={job.result.youtube.url} target="_blank" rel="noreferrer">Open YouTube video</a></span>
                    : job.result?.youtube?.upload_state === "uploading"
                      ? <span className="pipeline-progress">YouTube upload in progress. Do not retry.</span>
                      : job.result?.youtube?.upload_state === "upload_unknown"
                        ? <span className="job-error">Upload outcome needs checking. Open YouTube Studio before attempting another upload, to prevent duplicates.</span>
                        : <><button type="button" onClick={() => uploadToYouTube(job)} disabled={busyId === job.id || !youtubeConfigured}>{busyId === job.id ? "Uploading…" : "Upload privately to YouTube"}</button><span className="pipeline-progress">{youtubeConfigured ? "Uploads as Private. Public release is not enabled." : "YouTube OAuth credentials are not configured in the hosting environment."}</span></>}
                </div>}
                {job.result?.publishing_package && <details className="job-result" open={job.result.publishing_package.status === "ready"}>
                  <summary>YouTube publishing package · {job.result.publishing_package.status === "ready" ? "Ready for setup" : "Needs metadata repair"}</summary>
                  {job.result.publishing_package.status === "ready" ? <>
                    <p><strong>{job.result.publishing_package.title}</strong></p>
                    <p>{job.result.publishing_package.description}</p>
                    <p><strong>Tags:</strong> {job.result.publishing_package.tags.join(", ")}</p>
                    <p><strong>Hashtags:</strong> {job.result.publishing_package.hashtags.map(tag => "#" + tag).join(" ")}</p>
                    <p><strong>Thumbnail:</strong> {job.result.publishing_package.thumbnail_concept}</p>
                    <p><strong>Default privacy:</strong> Private · Owner approval required · upload action required</p>
                    <details><summary>Captions (SRT)</summary><pre>{job.result.publishing_package.captions_srt}</pre></details>
                  </> : <p>{job.result.publishing_package.reason || "The publishing metadata is incomplete."}</p>}
                </details>}
                {job.payload?.pipeline?.id === "daily_science_video" && job.result?.pipeline?.qa_gate === "PASS" && Array.isArray(job.result?.assets) && job.result.assets.length >= 4 && job.result.assets.length <= 8 && job.result?.video_render_status === "failed" && <LocalVideoRenderer jobId={job.id} assets={job.result.assets} />}
                {job.result?.output && <details className="job-result"><summary>View production report</summary><pre>{job.result.output}</pre></details>}
                {job.error_message && <span className="job-error">{job.error_message}</span>}
                {job.status === "queued" && job.scheduled_at && new Date(job.scheduled_at) > new Date() && <span className="pipeline-progress">{job.error_message?.includes("AI Horde") ? "Waiting for free AI Horde image generation" : "Paused by service quota"} · resumes {new Date(job.scheduled_at).toLocaleString()}</span>}
                {job.status === "needs_review" && (() => {
                  const isDailyVideo = job.payload?.pipeline?.id === "daily_science_video";
                  const qaPassed = job.result?.pipeline?.qa_gate === "PASS";
                  const expectedScenes = job.result?.pipeline?.scene_count || job.result?.visual_asset_metadata?.scene_count || 0;
                  const visualsReady = job.result?.pipeline?.visual_assets_generated === true && expectedScenes >= 4 && expectedScenes <= 8 && Array.isArray(job.result?.assets) && job.result.assets.length === expectedScenes && job.result?.video_render_status === "ready" && Boolean(job.result?.video_url);
                  const reviewBlocked = isDailyVideo && (!qaPassed || !visualsReady);
                  return (
                    <div className="approval-control">
                      {reviewBlocked && <span className="job-error">Approval locked: editorial QA must pass, every planned scene visual must be present, and the rendered MP4 must be ready.</span>}
                      <button type="button" onClick={() => approve(job)} disabled={busyId === job.id || reviewBlocked}>{busyId === job.id ? "Approving…" : "Approve"}</button>
                    </div>
                  );
                })()}
              </div>
              <em>{String(job.status).replaceAll("_", " ")}</em>
            </article>
          ))}
      </div>
      <p className="panel-note">ExempliQ's current automated production path is the science-media workflow. A video can be approved only after editorial QA passes, all planned scene visuals are present and the rendered MP4 is ready. Some visuals may be sourced from Wikimedia Commons under a displayed open licence. Approval is separate from publishing. The available YouTube action uploads approved videos as Private; Instagram and Facebook publishing are not connected in this build. Cloud rendering creates a private narrated MP4 draft for review.</p>
    </section>
    </>
  );
}
