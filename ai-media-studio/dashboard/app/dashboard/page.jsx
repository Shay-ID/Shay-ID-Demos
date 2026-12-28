import { redirect } from "next/navigation";
import { createClient, getVerifiedOwner } from "../../lib/supabase/server";
import { AGENTS, WORKFLOWS } from "../../lib/agents/registry";
import { signOut } from "./actions";
import JobQueue from "./job-queue";
import StoryWorkbench from "./story-workbench";
import ProductionWorkbench from "./production-workbench";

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
        <div className="brand"><div className="brand-mark">E</div><div><strong>ExempliQ</strong><span>MEDIA & COMMERCE</span></div></div>
        <div className="nav-label">WORKSPACE</div>
        <a className="nav-item" href="#overview">◫ &nbsp; Overview</a>
        <a className="nav-item" href="#pipelines">▤ &nbsp; Pipelines</a>
        <a className="nav-item" href="#approvals">✓ &nbsp; Approvals</a>
        <a className="nav-item" href="#operations">⌁ &nbsp; Operations</a>
        <div className="sidebar-bottom"><div className="owner-card"><div className="owner-avatar">O</div><div><strong>Owner workspace</strong><span>{user.email}</span></div></div><span className="version">BUILD 0.3 · PRIVATE</span></div>
      </aside>
      <section className="main-area" id="overview">
        <header className="topbar"><div><span className="eyebrow">OPERATIONS / OVERVIEW</span><h1>Your business, in one place.</h1></div><div className="top-actions"><span className="preview-pill"><b></b> Authenticated owner</span><form action={signOut}><button className="signout-button" type="submit">Sign out</button></form></div></header>
        <section className="welcome"><div><span className="eyebrow light">THE CONTROL ROOM</span><h2>Build once. Run three focused workflows.</h2><p>Two independent production pipelines, plus a dedicated promotional branch. Every public release stays behind your approval.</p></div><div className="welcome-orbit"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="orbit-core">{Object.keys(AGENTS).length}<span>AGENTS</span></div></div></section>
        <div className="section-heading" id="pipelines"><div><span className="eyebrow">PRODUCTION SYSTEM</span><h2>Workspaces</h2></div><span className="muted">{WORKFLOWS.length} workflows · {Object.keys(AGENTS).length} specialist agents</span></div>
        <div className="pipeline-grid">{WORKFLOWS.map((item, index) => <article className="pipeline-card" key={item.id}><div className="card-top"><span className="card-number">{String(index + 1).padStart(2, "0")}</span><span className="state-pill">Agent definitions</span></div><h3>{item.name}</h3><p>{item.description}</p><div className="agent-list">{item.agentIds.map((agentId) => <span key={agentId}>{AGENTS[agentId].name}</span>)}</div><a href="#operations" className="text-link">View system status <span>↗</span></a></article>)}</div>
        <StoryWorkbench />
        <ProductionWorkbench />
        <JobQueue />
        <div className="lower-grid">
          <section className="panel" id="approvals"><div className="panel-heading"><div><span className="eyebrow">HUMAN CONTROL</span><h2>Approval centre</h2></div><span className="count">0 pending</span></div><div className="approval-list"><div className="approval-row"><div className="check-icon">✓</div><div className="approval-copy"><strong>Owner review required</strong><span>Videos and products must be approved by you before release.</span></div><span className="tiny-status">Required</span></div><div className="approval-row"><div className="check-icon">✓</div><div className="approval-copy"><strong>Version-specific approval</strong><span>Approval applies only to the exact reviewed version.</span></div><span className="tiny-status">Required</span></div><div className="approval-row"><div className="check-icon">✓</div><div className="approval-copy"><strong>Rights and evidence</strong><span>Uncleared assets and unsupported claims block release.</span></div><span className="tiny-status">Required</span></div></div><p className="panel-note">No content can be published or listed automatically.</p></section>
          <section className="panel" id="operations"><div className="panel-heading"><div><span className="eyebrow">SYSTEM READINESS</span><h2>Connection status</h2></div><span className="count neutral">Foundation</span></div><div className="system-list">
            <div className="system-row"><span className="system-dot" data-ready="true"></span><strong>Owner authentication</strong><span>Verified server-side session</span></div>
            <div className="system-row"><span className="system-dot" data-ready={databaseReady}></span><strong>Database</strong><span>{databaseReady ? "Supabase connected · jobs table responding" : "Supabase connection unavailable"}</span></div>
            <div className="system-row"><span className="system-dot" data-ready="true"></span><strong>AI gateway</strong><span>Cloudflare Worker deployed · live generation available in the story workbench</span></div>
            <div className="system-row"><span className="system-dot" data-ready="true"></span><strong>Background runner</strong><span>Cloudflare scheduled runner deployed · first live queue execution still needs verification</span></div>
            <div className="system-row"><span className="system-dot"></span><strong>Publishing</strong><span>Manual owner action only</span></div>
            <div className="system-row"><span className="system-dot"></span><strong>Payments</strong><span>Not connected</span></div>
          </div></section>
        </div>
        <footer><span>EXEMPLIQ · MEDIA & COMMERCE</span><span>Private owner workspace · agent registry defined, execution not connected</span></footer>
      </section>
    </main>
  );
}
