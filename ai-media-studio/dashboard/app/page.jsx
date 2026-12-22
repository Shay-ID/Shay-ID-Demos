const pipelineCards = [
  {
    number: "01",
    title: "Trending Media",
    subtitle: "Discover trends, create original videos and run editorial QA.",
    agents: ["Trend Intelligence", "Media Studio", "Media Quality"],
    state: "Foundation"
  },
  {
    number: "02",
    title: "Digital Products",
    subtitle: "Research demand, build useful products and verify quality.",
    agents: ["Product Opportunity", "Product Studio", "Product Quality"],
    state: "Foundation"
  },
  {
    number: "03",
    title: "Product Promotion",
    subtitle: "Create evidence-aligned campaigns for approved products.",
    agents: ["Promo Creative", "Media Quality", "Product Quality"],
    state: "Foundation"
  }
];

const approvals = [
  { title: "Owner review queue", detail: "Videos and products wait here for explicit approval.", status: "Approval gate" },
  { title: "Version control", detail: "Approval applies only to the exact reviewed version.", status: "Required" },
  { title: "Rights and evidence", detail: "Uncleared assets and unsupported claims block release.", status: "Required" }
];

const systemChecks = [
  ["Agent registry", "7 specialist agents documented"],
  ["Orchestrator", "Core state and release rules tested"],
  ["Database", "Schema drafted, not connected"],
  ["AI providers", "Not connected"],
  ["Publishing", "Manual owner action only"],
  ["Payments", "Not connected"]
];

export default function Home() {
  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div><strong>Studio OS</strong><span>MEDIA & COMMERCE</span></div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <a className="nav-item active" href="#overview"><span>◫</span> Overview</a>
        <a className="nav-item" href="#pipelines"><span>▤</span> Pipelines</a>
        <a className="nav-item" href="#approvals"><span>✓</span> Approvals <i>0</i></a>
        <a className="nav-item" href="#operations"><span>⌁</span> Operations</a>
        <div className="sidebar-bottom">
          <div className="owner-card"><div className="owner-avatar">O</div><div><strong>Owner workspace</strong><span>Private operations</span></div></div>
          <span className="version">BUILD 0.1 · PREVIEW</span>
        </div>
      </aside>

      <section className="main-area" id="overview">
        <header className="topbar">
          <div><span className="eyebrow">OPERATIONS / OVERVIEW</span><h1>Your business, in one place.</h1></div>
          <div className="top-actions"><span className="preview-pill"><b></b> Prototype preview</span><div className="avatar">O</div></div>
        </header>

        <section className="welcome">
          <div>
            <span className="eyebrow light">THE CONTROL ROOM</span>
            <h2>Build once. Run three focused workflows.</h2>
            <p>Two independent production pipelines, plus a dedicated promotional branch. Every public release stays behind your approval.</p>
          </div>
          <div className="welcome-orbit"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="orbit-core">7<span>AGENTS</span></div></div>
        </section>

        <div className="section-heading" id="pipelines"><div><span className="eyebrow">PRODUCTION SYSTEM</span><h2>Workspaces</h2></div><span className="muted">3 workflows · 7 specialist agents</span></div>
        <div className="pipeline-grid">
          {pipelineCards.map((card) => (
            <article className="pipeline-card" key={card.number}>
              <div className="card-top"><span className="card-number">{card.number}</span><span className="state-pill">{card.state}</span></div>
              <h3>{card.title}</h3><p>{card.subtitle}</p>
              <div className="agent-list">{card.agents.map((agent) => <span key={agent}>{agent}</span>)}</div>
              <a href="#operations" className="text-link">View system status <span>↗</span></a>
            </article>
          ))}
        </div>

        <div className="lower-grid">
          <section className="panel" id="approvals">
            <div className="panel-heading"><div><span className="eyebrow">HUMAN CONTROL</span><h2>Approval centre</h2></div><span className="count">0 pending</span></div>
            <div className="approval-list">{approvals.map((item) => <div className="approval-row" key={item.title}><div className="check-icon">✓</div><div className="approval-copy"><strong>{item.title}</strong><span>{item.detail}</span></div><span className="tiny-status">{item.status}</span></div>)}</div>
            <p className="panel-note">No content can be published or listed automatically in this initial operating model.</p>
          </section>

          <section className="panel" id="operations">
            <div className="panel-heading"><div><span className="eyebrow">SYSTEM READINESS</span><h2>Connection status</h2></div><span className="count neutral">Scaffold</span></div>
            <div className="system-list">{systemChecks.map(([name, status], index) => <div className="system-row" key={name}><span className="system-dot" data-ready={index < 2}></span><strong>{name}</strong><span>{status}</span></div>)}</div>
          </section>
        </div>
        <footer><span>MEDIA & COMMERCE STUDIO</span><span>Prototype only · No live jobs, accounts or payments connected</span></footer>
      </section>
    </main>
  );
}
