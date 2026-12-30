import { redirect } from "next/navigation";
import { createClient, getVerifiedOwner } from "../../lib/supabase/server";
import { AGENTS, WORKFLOWS } from "../../lib/agents/registry";
import { signOut } from "./actions";
import JobQueue from "./job-queue";

export default async function DashboardPage() {
  const { configured, user } = await getVerifiedOwner();
  if (!configured) redirect("/login?setup=required");
  if (!user) redirect("/login");

  const supabase = await createClient();
  const { error: databaseError } = supabase
    ? await supabase.from("jobs").select("id", { head: true, count: "exact" })
    : { error: new Error("Supabase client is not configured") };
  const databaseReady = Boolean(supabase && !databaseError);

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">E</div><div><strong>ExempliQ</strong><span>AI-ENABLED LEARNING & MEDIA</span></div></div>
        <div className="nav-label">WORKSPACE</div>
        <a className="nav-item" href="#overview">◫ &nbsp; Overview</a>
        <a className="nav-item" href="#pipelines">▤ &nbsp; Content engine</a>
        <a className="nav-item" href="#topic-studio">⌕ &nbsp; Topic Studio</a>
        <a className="nav-item" href="#approvals">✓ &nbsp; Approvals</a>
        <a className="nav-item" href="#operations">⌁ &nbsp; Operations</a>
        <div className="sidebar-bottom"><div className="owner-card"><div className="owner-avatar">O</div><div><strong>Owner workspace</strong><span>{user.email}</span></div></div><span className="version">BUILD 0.3 · PRIVATE</span></div>
      </aside>
      <section className="main-area" id="overview">
        <header className="topbar"><div><span className="eyebrow">EXEMPLIQ / OVERVIEW</span><h1>We make content meaningful.</h1></div><div className="top-actions"><span className="preview-pill"><b></b> Authenticated owner</span><form action={signOut}><button className="signout-button" type="submit">Sign out</button></form></div></header>
        <section className="welcome"><div><span className="eyebrow light">CONTENT INTELLIGENCE ENGINE</span><h2>One intelligence layer. Multiple content outputs.</h2><p>Shared research, writing, quality and production capabilities support media today and create a foundation for learning content and digital products. The science-media pipeline replenishes daily, keeps one production run active at a time, and never publishes without your approval.</p></div><div className="welcome-orbit"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="orbit-core">{Object.keys(AGENTS).length}<span>AGENTS</span></div></div></section>
        <div className="section-heading" id="pipelines"><div><span className="eyebrow">CONTENT OPERATIONS</span><h2>Workflows</h2></div><span className="muted">{WORKFLOWS.length} workflow blueprints · {Object.keys(AGENTS).length} registered agents</span></div>
        <div className="pipeline-grid">{WORKFLOWS.map((item, index) => <article className="pipeline-card" key={item.id}><div className="card-top"><span className="card-number">{String(index + 1).padStart(2, "0")}</span><span className="state-pill">Workflow blueprint</span></div><h3>{item.name}</h3><p>{item.description}</p><div className="agent-list">{item.agentIds.map((agentId) => <span key={agentId}>{AGENTS[agentId].name}</span>)}</div><a href="#operations" className="text-link">View system status <span>↗</span></a></article>)}</div>
        <JobQueue />
        <div className="lower-grid">
          <section className="panel" id="operations"><div className="panel-heading"><div><span className="eyebrow">SYSTEM READINESS</span><h2>Connection status</h2></div><span className="count neutral">Owner view</span></div><div className="system-list">
            <div className="system-row"><span className="system-dot" data-ready="true"></span><strong>Owner authentication</strong><span>Verified server-side session</span></div>
            <div className="system-row"><span className="system-dot" data-ready={databaseReady}></span><strong>Database</strong><span>{databaseReady ? "Supabase connected · jobs table responding" : "Supabase connection unavailable"}</span></div>
            <div className="system-row"><span className="system-dot" data-ready="false"></span><strong>AI gateway</strong><span>Configured in project · live production status not verified here</span></div>
            <div className="system-row"><span className="system-dot" data-ready="false"></span><strong>Background runner</strong><span>Scheduled workflow configured · live queue execution requires verification</span></div>
            <div className="system-row"><span className="system-dot" data-ready="false"></span><strong>Social publishing</strong><span>Platform connections and live publishing tests remain to be completed</span></div>
            <div className="system-row"><span className="system-dot" data-ready="false"></span><strong>Payments</strong><span>Not connected · commerce setup is a separate launch task</span></div>
          </div></section>
        </div>
        <footer><span>EXEMPLIQ · AI-ENABLED LEARNING & MEDIA</span><span>We make content meaningful.</span></footer>
      </section>
    </main>
  );
}
