"use client";

import { useCallback, useEffect, useState } from "react";

const choices = [
  { value: "media_trend_intelligence", label: "Trending media research", capability: "trend_research" },
  { value: "media_studio", label: "Story and media production", capability: "media_production" },
  { value: "media_quality", label: "Editorial quality review", capability: "media_quality_review" },
  { value: "product_opportunity_intelligence", label: "Digital product opportunity research", capability: "product_opportunity_research" },
  { value: "digital_product_studio", label: "Digital product development", capability: "digital_product_development" },
  { value: "product_quality", label: "Digital product quality review", capability: "product_quality_review" },
  { value: "product_promo_creative", label: "Product promotion concept", capability: "product_promo_concept" }
];

async function readApiResponse(response) {
  const raw = await response.text();
  let result;
  try {
    result = raw ? JSON.parse(raw) : {};
  } catch {
    const preview = raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
    throw new Error(
      `The dashboard API returned HTML instead of JSON (HTTP ${response.status}). This usually means the deployed /api/jobs route is missing or the request was redirected. ${preview}`
    );
  }
  if (!response.ok) throw new Error(result.error || `The dashboard API returned HTTP ${response.status}.`);
  return result;
}

export default function JobQueue() {
  const [agent, setAgent] = useState(choices[0].value);
  const [objective, setObjective] = useState("");
  const [jobs, setJobs] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadJobs = useCallback(async () => {
    const response = await fetch("/api/jobs", {
      cache: "no-store",
      headers: { Accept: "application/json" }
    });
    const result = await readApiResponse(response);
    setJobs(result.jobs ?? []);
    return result.jobs ?? [];
  }, []);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const response = await fetch("/api/jobs", {
          cache: "no-store",
          headers: { Accept: "application/json" }
        });
        const result = await readApiResponse(response);
        if (active) {
          setJobs(result.jobs ?? []);
          setMessage((current) => current.startsWith("Queue connection:") ? "" : current);
        }
      } catch (error) {
        if (active) setMessage(`Queue connection: ${error.message}`);
      }
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  async function enqueue(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const selected = choices.find((item) => item.value === agent);
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ agent_id: agent, capability: selected.capability, objective: objective.trim() })
      });
      const result = await readApiResponse(response);
      setObjective("");
      setMessage(result.message || "Job added. The scheduled runner will check it automatically.");
      await loadJobs();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not queue this job.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel queue-panel" id="job-queue">
      <div className="panel-heading">
        <div><span className="eyebrow">ORCHESTRATOR</span><h2>Job queue</h2></div>
        <span className="count neutral">{jobs.length} recent</span>
      </div>
      <form className="queue-form" onSubmit={enqueue}>
        <label>Workflow
          <select value={agent} onChange={(event) => setAgent(event.target.value)}>
            {choices.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}
          </select>
        </label>
        <label>What should this agent investigate?
          <textarea value={objective} onChange={(event) => setObjective(event.target.value)} minLength={12} maxLength={35000} required placeholder="Describe the research or creative brief. Be specific about the audience, outcome and constraints." />
        </label>
        <button type="submit" disabled={busy || objective.trim().length < 12}>{busy ? "Adding…" : "Add to queue"}</button>
      </form>
      {message && <p className="queue-message" role="status">{message}</p>}
      <div className="queue-list">
        {jobs.length === 0
          ? <p className="empty-queue">No jobs yet. Scheduled workflows will appear here when created.</p>
          : jobs.slice(0, 5).map((job) => (
            <div className="queue-item" key={job.id}>
              <div className="queue-item-copy"><strong>{job.capability.replaceAll("_", " ")}</strong><span>{job.objective}</span>
                {job.status === "needs_review" && job.result?.output && <details className="job-result"><summary>View generated work</summary>{job.result?.trend_signal_metadata && <div className="job-evidence-meta"><strong>Evidence collection</strong><span>{job.result.trend_signal_metadata.item_count ?? 0} source records collected</span><span>Reference check: {job.result.trend_signal_metadata.evidence_audit?.reference_check || "Not run"}</span><span>{(job.result.trend_signal_metadata.feeds || []).map((feed) => `${feed.source}: ${feed.ok ? `${feed.item_count} items` : `failed (${feed.status || feed.error || "unknown"})`}`).join(" · ")}</span></div>}<pre>{job.result.output}</pre></details>}
                {job.status === "failed" && job.error_message && <span className="job-error">{job.error_message}</span>}
              </div>
              <em>{job.status}</em>
            </div>
          ))}
      </div>
      <p className="panel-note">The scheduled runner checks queued work automatically. Generated work remains subject to owner review; nothing is published without approval.</p>
    </section>
  );
}
