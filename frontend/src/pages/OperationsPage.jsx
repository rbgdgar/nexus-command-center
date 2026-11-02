function OperationsPage({ data, onRefresh }) {
  const readyCount = (data.services || []).filter((item) => item.state === "ready").length;
  return (
    <>
      <header className="header operations-header">
        <div><p className="eyebrow">REAL-WORLD READINESS</p><h2>Operations Matrix</h2><p className="description">Every service reports whether it is ready, blocked by policy, or needs setup.</p></div>
        <div className={`runtime ${data.state === "operational" ? "matrix-ready" : "matrix-attention"}`}><span className={`status-dot ${data.state === "operational" ? "online" : "warning"}`} />{String(data.state || "attention").toUpperCase()}</div>
      </header>
      <section className="ops-summary"><strong>{readyCount}</strong><span>services ready</span><code>{data.approval_policy}</code><button className="page-action" onClick={() => void onRefresh()}>Run readiness scan</button></section>
      <section className="operations-grid">
        {(data.services || []).map((service) => <article key={service.name} className={`operation-card ${service.state}`}><div><span className="service-glyph" /><strong>{service.name.replaceAll("-", " ")}</strong><em>{service.state.replaceAll("_", " ")}</em></div><p>{service.detail}</p>{service.setup_url && service.state !== "ready" && <a href={service.setup_url} target="_blank" rel="noreferrer">Open provider setup</a>}</article>)}
      </section>
      <h3 className="section-title">Model matrix</h3>
      <section className="model-matrix">
        {(data.models || []).map((model) => <article key={model.id}><div><strong>{model.label}</strong><span className={model.state}>{model.state.replaceAll("_", " ")}</span></div><p>{model.provider} · {model.cost_tier} · {model.capabilities.join(" / ")}</p><small>{model.notes}</small>{model.setup_url && model.state !== "ready" && <a href={model.setup_url} target="_blank" rel="noreferrer">Configure</a>}</article>)}
      </section>
    </>
  );
}

export default OperationsPage;
