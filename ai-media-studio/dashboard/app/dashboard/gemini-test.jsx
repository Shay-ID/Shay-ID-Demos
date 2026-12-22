"use client";

import { useState } from "react";

const starterPrompt = "Write an original 45-second suspense story for a faceless video. Start with a strong hook, build tension, and end with a surprising but logical twist. Keep the narration natural and suitable for a global English-speaking audience.";

export default function GeminiTest() {
  const [prompt, setPrompt] = useState(starterPrompt);
  const [result, setResult] = useState("");
  const [model, setModel] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function runTest(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult("");
    setModel("");

    try {
      const response = await fetch("/api/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Gemini test failed.");
      setResult(data.text);
      setModel(data.model);
    } catch (err) {
      setError(err.message || "Unable to reach Gemini.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel gemini-panel" aria-labelledby="gemini-heading">
      <div className="panel-heading">
        <div><span className="eyebrow">AI ENGINE / CONNECTION TEST</span><h2 id="gemini-heading">Gemini test bench</h2></div>
        <span className="count neutral">Owner only</span>
      </div>
      <p className="gemini-intro">Once the server-side API key is configured, run a small test before enabling any production agent.</p>
      <form className="gemini-form" onSubmit={runTest}>
        <label htmlFor="gemini-prompt">Test prompt</label>
        <textarea id="gemini-prompt" value={prompt} onChange={(event) => setPrompt(event.target.value)} minLength={12} maxLength={2000} required />
        <button type="submit" disabled={loading || prompt.trim().length < 12}>{loading ? "Testing Gemini…" : "Run Gemini test"}</button>
      </form>
      {error && <p className="gemini-error" role="alert">{error}</p>}
      {result && <div className="gemini-result" aria-live="polite"><div className="gemini-result-head"><strong>Gemini response</strong><span>{model}</span></div><pre>{result}</pre></div>}
    </section>
  );
}
