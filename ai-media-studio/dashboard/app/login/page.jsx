"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      window.location.assign("/dashboard");
    } catch (error) {
      setMessage(error.message || "Sign-in failed. Check your credentials and try again.");
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark auth-mark">M</div>
        <span className="eyebrow">PRIVATE OWNER ACCESS</span>
        <h1>Welcome back.</h1>
        <p className="auth-intro">Sign in to the Media & Commerce Studio control room.</p>
        {!configured ? (
          <div className="setup-notice">
            <strong>Connection setup required</strong>
            <p>The dashboard is not connected to Supabase yet. Add the project URL and publishable key to the hosting environment, then set OWNER_USER_ID to the owner account UUID. No credentials belong in GitHub or this page.</p>
          </div>
        ) : (
          <form onSubmit={signIn} className="auth-form">
            <label>Email address<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
            <button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in securely"}</button>
            {message && <p className="auth-message" role="alert">{message}</p>}
          </form>
        )}
        <p className="auth-foot">Access is restricted to the configured owner account. Public registration is disabled.</p>
      </section>
    </main>
  );
}
