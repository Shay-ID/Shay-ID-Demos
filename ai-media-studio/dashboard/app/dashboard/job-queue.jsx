"use client";

import { useEffect, useState } from "react";

const choices = [
  { value: "media_trend_intelligence", label: "Trending media research", capability: "trend_research" },
  { value: "media_studio", label: "Media story production pack", capability: "media_story_pack" },
  { value: "media_quality", label: "Editorial quality review", capability: "media_editorial_qa" },
  { value: "product_opportunity_intelligence", label: "Digital product opportunity research", capability: "product_opportunity_research" },
  { value: "digital_product_studio", label: "Digital product draft", capability: "digital_product_draft" },
  { value: "product_quality", label: "Digital product quality review", capability: "digital_product_qa" },
  { value: "product_promo_creative", label: "Product promotion concept", capability: "product_promo_concept" }
];

export default function JobQueue() {
  const [agent, setAgent] = useState(choices[0].value);
  const [objective, setObjective] = useState("");
  const [jobs, setJobs] = useState([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadJobs() {
    const response = await fetch("/api/jobs", { cache: "no-store" });
    if (response.ok) {
      const result = await response.json();
      setJobs(result.jobs ?? []);
    }
  }

  useEffect(() => {
    loadJobs().catch(() => {});
    const refresh = setInterval(() => loadJobs().catch(() => {}), 10000);
    return () => clearInterval(refresh);
  }, []);

  async function enqueue(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const selected = choices.find((item) => item.value === agent);
    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agent_id: agent, capability: selected.capability, objective })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not queue this job.");
      setObjective("");
      setMessage("Job queued. The scheduled runner will check for it automatically. This test confirms AI job execution, not finished video production.");
      await loadJobs();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel queue-panel" id="job-queue">
      <div className="panel-heading"><div><span className="eyebrow">ORCHESTRATOR</span><h2>Job queue</h2></div><span className="count neutral">{jobs.length} recent</span></div>
      <form className="queue-form" onSubmit={enqueue}>
        <label>Workflow<select value={agent} onChange={(event) => setAgent(event.target.value)}>{choices.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
        <label>What should this agent investigate?<textarea value={objective} onChange={(event) => setObjective(event.target.value)} minLength={12} maxLength={35000} required placeholder="Describe the research or creative brief. Be specific about the audience, outcome and constraints." /></label>
        <button type="submit" disabled={busy || objective.trim().length < 12}>{busy ? "Adding…" : "Add to queue"}</button>
      </form>
      {message && <p className="queue-message" role="status">{message}</p>}
      <div className="queue-list">{jobs.length === 0 ? <p className="empty-queue">No jobs yet. Once Supabase is connected, queued briefs will appear here.</p> : jobs.slice(0,5).map((job) => <div className="queue-item" key={job.id}><div><strong>{job.capability.replaceAll("_"," ")}</strong><span>{job.objective}</span></div><em>{job.status}</em></div>)}</div>
      <p className="panel-note">Queue refreshes automatically. The scheduled runner executes one AI task at a time; media rendering is a separate stage still to be connected.</p>
    </section>
  );
}
