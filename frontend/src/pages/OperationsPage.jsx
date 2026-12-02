import StatePill from "../components/StatePill.jsx";
import { displayName, sentence } from "../format.js";

// The system report can be absent or partial (no backend, or a host that skips a reading).
const reading = (value) => (Number.isFinite(value) ? Math.round(value) : null);

function OperationsPage({ data, system, onRefresh }) {
  const services = data.services || [];
  const coreModels = (data.models || []).filter((model) => !model.synced);
  const syncedCount = (data.models || []).length - coreModels.length;
  const readyCount = services.filter((item) => item.state === "ready").length;
  const gauges = [
    ["CPU in use, %", reading(system?.cpu?.cpu_percent)],
    ["Memory in use, %", reading(system?.memory?.percent_used)],
    ["RAM free, GB", reading(system?.memory?.available_gb)],
    ["Disk free, GB", reading(system?.disk?.free_gb)],
  ];
  return (
    <>
      <header className="page-head">
        <div>
          <h1>Operations</h1>
          <p className="description">Every service says whether it is ready, blocked by policy, or needs setup. {data.approval_policy ? `Policy: ${data.approval_policy}.` : ""}</p>
        </div>
        <div className="page-head-actions">
          <StatePill tone={readyCount === services.length ? "ok" : "wait"} label={`${readyCount} of ${services.length} services ready`} />
          <button className="btn" onClick={() => void onRefresh()}>Run readiness scan</button>
        </div>
      </header>

      <section className="figures compact" aria-label="This machine">
        {gauges.map(([label, value]) => (
          <div className="figure" key={label}>
            <span className="figure-label">{label}</span>
            {value === null ? <span className="figure-missing">Not reported</span> : <strong className="kpi-value">{value}</strong>}
          </div>
        ))}
      </section>

      <section aria-labelledby="ops-services">
        <div className="section-head"><h2 id="ops-services">Services</h2></div>
        <div className="table-scroll">
          <table className="log">
            <thead><tr><th scope="col">Service</th><th scope="col">Detail</th><th scope="col">State</th><th scope="col"><span className="sr-only">Setup</span></th></tr></thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.name}>
                  <td><strong>{service.name.startsWith("model:") ? `${displayName(service.name.slice(6))} models` : displayName(service.name)}</strong></td>
                  <td>{displayName(service.detail)}</td>
                  <td><StatePill state={service.state} /></td>
                  <td className="row-actions">{service.setup_url && service.state !== "ready" && <a href={service.setup_url} target="_blank" rel="noreferrer">Open setup</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="ops-models">
        <div className="section-head">
          <h2 id="ops-models">Models</h2>
          {syncedCount > 0 && <span className="section-note">plus {syncedCount} catalog and gateway models in the chat model picker</span>}
        </div>
        <div className="table-scroll">
          <table className="log">
            <thead><tr><th scope="col">Model</th><th scope="col">Provider</th><th scope="col">Cost</th><th scope="col">Can do</th><th scope="col">State</th><th scope="col"><span className="sr-only">Setup</span></th></tr></thead>
            <tbody>
              {coreModels.map((model) => (
                <tr key={model.id}>
                  <td><strong>{model.label}</strong>{model.notes && <small>{model.notes}</small>}</td>
                  <td>{displayName(model.provider)}</td>
                  <td>{sentence(model.cost_tier)}</td>
                  <td>{model.capabilities.join(", ")}</td>
                  <td><StatePill state={model.state} /></td>
                  <td className="row-actions">{model.setup_url && model.state !== "ready" && <a href={model.setup_url} target="_blank" rel="noreferrer">Configure</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export default OperationsPage;
