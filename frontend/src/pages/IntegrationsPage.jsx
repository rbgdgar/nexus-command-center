import StatePill from "../components/StatePill.jsx";

function IntegrationsPage({ integrations, onRefreshMcp }) {
  return (
    <>
      <header className="header"><div><h1>Integrations</h1><p className="description">Read-only external context configured through environment variables.</p></div></header>
      <section className="integration-grid">
        <article className="integration-card"><strong>GitHub</strong><StatePill state={integrations.github?.configured ? "configured" : "not_configured"} /><p>{integrations.github?.repository || "Set NEXUS_GITHUB_REPOSITORY"}</p><code>{integrations.github?.authenticated ? "Authenticated read-only" : "Public read-only"}</code></article>
        {(integrations.mcp || []).map((server) => <article className="integration-card" key={server.name}><strong>{server.name}</strong><StatePill state={server.status} /><p>{server.transport} · {server.read_only ? "read-only" : "approval-gated writes"}</p><code>{server.endpoint}</code><p>{server.tool_count} allowed tools discovered{server.last_error ? ` · ${server.last_error}` : ""}</p><button className="page-action" onClick={() => onRefreshMcp(server.name)} disabled={!server.enabled || !server.auth_configured}>Discover tools</button></article>)}
        {(integrations.mcp || []).length === 0 && <article className="integration-card"><strong>MCP</strong><StatePill state="not_configured" /><p>Register servers with NEXUS_MCP_SERVERS.</p></article>}
      </section>
    </>
  );
}

export default IntegrationsPage;
