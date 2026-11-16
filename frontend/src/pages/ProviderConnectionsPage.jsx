import StatePill from "../components/StatePill.jsx";
import { formatStamp } from "../format.js";

function ProviderConnectionsPage({ data, onConnect, onDisconnect }) {
  return (
    <>
      <header className="header"><div><h1>Connections</h1><p className="description">Paste a provider key, verify it through a real read-only API call, and make it immediately available to NEXUS.</p></div></header>
      <section className={`connection-notice ${data.persistent_available ? "ready" : "attention"}`}>
        <strong>{data.persistent_available ? "Encrypted persistence enabled" : "Session-only credential storage"}</strong>
        <p>{data.persistent_available ? "UI-managed keys are encrypted before database storage." : "Set NEXUS_PROVIDER_SECRET_ENCRYPTION_KEY to retain UI-managed keys across server restarts."}</p>
        {!data.write_enabled && <p>Set <code>NEXUS_ACCESS_TOKEN</code> before the Connect action is enabled.</p>}
      </section>
      <section className="provider-connection-grid">
        {(data.providers || []).map((provider) => (
          <article className={`provider-connection-card ${provider.configured ? "connected" : ""}`} key={provider.provider}>
            <header><div><strong>{provider.label}</strong><span>{provider.capabilities.join(" · ")}</span></div><StatePill tone={provider.configured ? "ok" : "off"} label={provider.configured ? `Connected · ${provider.mode}` : "Not connected"} /></header>
            <p>{provider.configured ? `Credential ${provider.secret}${provider.verified_at ? ` · verified ${formatStamp(provider.verified_at)}` : ""}` : "No provider secret is exposed to the browser."}</p>
            <code>{provider.base_url || "Custom allow-listed HTTPS endpoint"}</code>
            <form onSubmit={(event) => void onConnect(event, provider.provider)} autoComplete="off">
              <label className="field"><span>{provider.configured ? "Replacement key" : "API or secret key"}</span><input name="api_key" type="password" required minLength="8" maxLength="4096" autoComplete="new-password" /></label>
              {provider.models.length > 0 ? <label className="field"><span>Model</span><select name="model" defaultValue={provider.model || provider.models[0]}>{provider.models.map((model) => <option key={model} value={model}>{model}</option>)}</select></label> : provider.provider === "compatible" ? <label className="field"><span>Model ID</span><input name="model" required maxLength="200" defaultValue={provider.model || ""} /></label> : null}
              {provider.custom_endpoint && <label className="field"><span>Endpoint URL</span><input name="base_url" type="url" required placeholder="https://allow-listed.example/v1" defaultValue={provider.base_url || ""} /></label>}
              <button disabled={!data.write_enabled}>{provider.configured ? "Verify & rotate" : "Verify & connect"}</button>
            </form>
            <footer>
              {provider.setup_url && <a href={provider.setup_url} target="_blank" rel="noreferrer">Get provider key</a>}
              {provider.disconnectable && <button className="danger-link" onClick={() => void onDisconnect(provider.provider)}>Disconnect</button>}
            </footer>
          </article>
        ))}
      </section>
    </>
  );
}

export default ProviderConnectionsPage;
