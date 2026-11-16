import { useState } from "react";
import StatePill from "../components/StatePill.jsx";

function OrchestrationPage({ agents, plan, events, models, selectedModel, setSelectedModel, onPreview, onRefresh, onExecute, onCancel, onOpenActivity, onError }) {
  const [objective, setObjective] = useState("Compare the repository architecture and propose a safe implementation plan with supporting evidence.");
  const [selected, setSelected] = useState(["research", "developer"]);
  const [working, setWorking] = useState("");
  const availableModels = models.filter((model) => model.configured && model.allowed && model.capabilities?.includes("text"));

  function toggle(slug) {
    setSelected((current) => current.includes(slug) ? current.filter((item) => item !== slug) : current.length < 4 ? [...current, slug] : current);
  }

  async function preview(event) {
    event.preventDefault();
    setWorking("Creating immutable preview...");
    try { await onPreview(objective, selected); }
    catch (error) { onError("Unable to create orchestration plan", error); }
    finally { setWorking(""); }
  }

  async function refresh() {
    setWorking("Refreshing approval state...");
    try { await onRefresh(); }
    catch (error) { onError("Unable to refresh orchestration plan", error); }
    finally { setWorking(""); }
  }

  async function execute() {
    setWorking("Running bounded specialists...");
    try { await onExecute(); }
    catch (error) { onError("Unable to execute orchestration plan", error); }
    finally { setWorking(""); }
  }

  async function cancel() {
    setWorking("Stopping bounded execution...");
    try { await onCancel(); }
    catch (error) { onError("Unable to stop orchestration plan", error); }
    finally { setWorking(""); }
  }

  const executable = plan && (plan.state === "previewed" || plan.state === "authorized") && plan.risk_level !== "DESTRUCTIVE";
  return <>
    <header className="header"><div><h1>Orchestration</h1><p className="description">Preview an immutable plan, verify its safety boundary, then explicitly run up to four read-only specialists with no tools or recursive delegation.</p></div></header>
    <form className="orchestration-form" onSubmit={preview}>
      <label className="field"><span>Objective</span><textarea value={objective} maxLength="4000" onChange={(event) => setObjective(event.target.value)} required /></label>
      <label className="field"><span>Model</span><select value={selectedModel} onChange={(event) => setSelectedModel(event.target.value)}>{availableModels.map((model) => <option key={model.id} value={model.id}>{model.label} · {model.cost_tier}</option>)}</select></label>
      <fieldset><legend>Specialists · choose up to four</legend>{agents.map((agent) => <label key={agent.slug}><input type="checkbox" checked={selected.includes(agent.slug)} onChange={() => toggle(agent.slug)} /> {agent.name}</label>)}</fieldset>
      <button disabled={Boolean(working)}>{working || "Preview plan"}</button>
    </form>
    {plan && <section className="orchestration-plan">
      <header><div><strong>Plan {plan.id.slice(0, 8)}</strong><StatePill state={plan.state} /></div><code>{plan.risk_level} · {plan.provider}:{plan.model}</code></header>
      <p>{plan.objective}</p>
      <div className="plan-limits"><span>{plan.steps.length} steps</span><span>{plan.limits.max_provider_calls} calls max</span><span>{plan.limits.timeout_seconds}s timeout</span><span>tools blocked</span><span>recursion blocked</span></div>
      <ol>{plan.steps.map((step) => <li key={step.specialist}><strong>{step.name}</strong><span>{step.risk_level} · analysis only</span><p>{step.instruction}</p></li>)}</ol>
      {plan.state === "blocked" && <p className="app-status error">Destructive orchestration objectives are blocked by policy.</p>}
      {plan.state === "approval_pending" && <div className="orchestration-actions"><button onClick={onOpenActivity}>Review approval</button><button onClick={() => void refresh()} disabled={Boolean(working)}>Refresh state</button></div>}
      {executable && <div className="orchestration-actions"><button onClick={() => void execute()} disabled={Boolean(working)}>{working || "Confirm & execute plan"}</button></div>}
      {["queued", "running", "cancellation_requested"].includes(plan.state) && <div className="orchestration-actions"><span className="live-indicator">{plan.state === "cancellation_requested" ? "Stop requested" : "Live execution connected"}</span><button onClick={() => void refresh()} disabled={Boolean(working)}>Refresh snapshot</button>{plan.cancellable && <button className="cancel-execution" onClick={() => void cancel()} disabled={working === "Stopping bounded execution..."}>Stop execution</button>}</div>}
      <h2>Live event timeline</h2>
      <div className="orchestration-events">{events.map((event) => <div key={event.id}><time>{new Date(event.timestamp).toLocaleTimeString()}</time><strong>{event.event_type.replaceAll("_", " ")}</strong><span>{event.specialist || event.state}</span><p>{event.detail}</p></div>)}</div>
      {plan.summary && <p className="orchestration-summary">{plan.summary}</p>}
      {(plan.results || []).map((result) => <article className="orchestration-result" key={`${result.position}-${result.specialist}`}><header><strong>{result.name}</strong><StatePill state={result.status} /></header>{result.response && <pre>{result.response}</pre>}{result.error && <code>{result.error}</code>}</article>)}
    </section>}
  </>;
}

export default OrchestrationPage;
