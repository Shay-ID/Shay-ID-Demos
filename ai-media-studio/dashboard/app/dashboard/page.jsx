import { redirect } from "next/navigation";
import { getVerifiedOwner } from "../../lib/supabase/server";
import { signOut } from "./actions";
import JobQueue from "./job-queue";
import StoryWorkbench from "./story-workbench";

const workspaces = [
  { number: "01", title: "Trending Media", description: "Discover trends, create original videos and run editorial QA.", agents: ["Trend Intelligence", "Media Studio", "Media Quality"] },
  { number: "02", title: "Digital Products", description: "Research demand, build useful products and verify quality.", agents: ["Product Opportunity", "Product Studio", "Product Quality"] },
  { number: "03", title: "Product Promotion", description: "Create evidence-aligned campaigns for approved products.", agents: ["Promo Creative", "Media Quality", "Product Quality"] }
];

export default async function DashboardPage() {
  const { configured, user } = await getVerifiedOwner();
  if (!configured) redirect("/login?setup=required");
  if (!user) redirect("/login");

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">M</div><div><strong>Studio OS</strong><span>MEDIA & COMMERCE</span></div></div>
        <div className="nav-label">WORKSPACE</div>
        <a className="nav-item active" href="#overview">◫ &nbsp; Overview</a>
        <a className="nav-item" href="#pipelines">▤ &nbsp; Pipelines</a>
        <a className="nav-item" href="#approvals">✓ &nbsp; Approvals</a>
        <a className="nav-item" href="#operations">⌁ &nbsp; Operations</a>
        <div className="sidebar-bottom"><div className="owner-card"><div className="owner-avatar">O</div><div><strong>Owner workspace</strong><span>{user.email}</span></div></div><span className="version">BUILD 0.2 · PRIVATE</span></div>
      </aside>
      <section className="main-area" id="overview">
        <header className="topbar"><div><span className="eyebrow">OPERATIONS / OVERVIEW</span><h1>Your business, in one place.</h1></div><div className="top-actions"><span className="preview-pill"><b></b> Authenticated owner</span><form action={signOut}><button className="signout-button" type="submit">Sign out</button></form></div></header>
        <section className="welcome"><div><span className="eyebrow light">THE CONTROL ROOM</span><h2>Build once. Run three focused workflows.</h2><p>Two independent production pipelines, plus a dedicated promotional branch. Every public release stays behind your approval.</p></div><div className="welcome-orbit"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="orbit-core">7<span>AGENTS</span></div></div></section>
        <div className="section-heading" id="pipelines"><div><span className="eyebrow">PRODUCTION SYSTEM</span><h2>Workspaces</h2></div><span className="muted">3 workflows · 7 specialist agents</span></div>
        <div className="pipeline-grid">{workspaces.map((item) => <article className="pipeline-card" key={item.number}><div className="card-top"><span className="card-number">{item.number}</span><span className="state-pill">Foundation</span></div><h3>{item.title}</h3><p>{item.description}</p><div className="agent-list">{item.agents.map((agent) => <span key={agent}>{agent}</span>)}</div><a href="#operations" className="text-link">View system status <span>↗</span></a></article>)}</div>
        <StoryWorkbench />
        <JobQueue />
        <div className="lower-grid">
          <section className="panel" id="approvals"><div className="panel-heading"><div><span className="eyebrow">HUMAN CONTROL</span><h2>Approval centre</h2></div><span className="count">0 pending</span></div><div className="approval-list"><div className="approval-row"><div className="check-icon">✓</div><div className="approval-copy"><strong>Owner review required</strong><span>Videos and products must be approved by you before release.</span></div><span className="tiny-status">Required</span></div><div className="approval-row"><div className="check-icon">✓</div><div className="approval-copy"><strong>Version-specific approval</strong><span>Approval applies only to the exact reviewed version.</span></div><span className="tiny-status">Required</span></div><div className="approval-row"><div className="check-icon">✓</div><div className="approval-copy"><strong>Rights and evidence</strong><span>Uncleared assets and unsupported claims block release.</span></div><span className="tiny-status">Required</span></div></div><p className="panel-note">No content can be published or listed automatically.</p></section>
          <section className="panel" id="operations"><div className="panel-heading"><div><span className="eyebrow">SYSTEM READINESS</span><h2>Connection status</h2></div><span className="count neutral">Scaffold</span></div><div className="system-list">{[["Owner authentication","Verified server-side session"],["Database","Awaiting Supabase project"],["AI providers","Not connected"],["Publishing","Manual owner action only"],["Payments","Not connected"]].map(([name,status],i)=><div className="system-row" key={name}><span className="system-dot" data-ready={i===0}></span><strong>{name}</strong><span>{status}</span></div>)}</div></section>
        </div>
        <footer><span>MEDIA & COMMERCE STUDIO</span><span>Private owner workspace · Integrations not yet connected</span></footer>
      </section>
    </main>
  );
}
